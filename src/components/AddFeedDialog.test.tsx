import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AddFeedDialog } from './AddFeedDialog';
import type { FeedDeps } from '../lib/feeds';
import type { Relay } from '../lib/relay';
import { useStore } from '../store/store';
import { eventually, resetLibrary, seedLibrary, storedNodes } from '../test/db';

// Only the network is doubled: the dialog runs the app's real feed code.
const mockFetch = vi.fn<Relay['fetchFeedText']>();
const mockDiscover = vi.fn<Relay['discoverFeeds']>();
const deps: FeedDeps = {
  relay: { fetchFeedText: mockFetch, discoverFeeds: mockDiscover },
  now: () => Date.parse('2026-09-20T10:00:00Z'),
};

const rss = (title: string, items = '') =>
  `<rss><channel><title>${title}</title>${items}</channel></rss>`;

beforeEach(async () => {
  mockFetch.mockReset().mockRejectedValue(new Error('not a feed'));
  mockDiscover.mockReset();
  await resetLibrary();
  await seedLibrary({ nodes: [], entries: [] });
  useStore.getState().openAddFeed();
});

describe('AddFeedDialog — smart discovery', () => {
  it('moves to the selection step and adds the checked feeds', async () => {
    mockDiscover.mockResolvedValue([
      { url: 'https://tc/feed', type: 'rss', title: 'Main' },
      { url: 'https://tc/ai/feed', type: 'rss', title: 'AI' },
    ]);
    render(<AddFeedDialog deps={deps} />);
    fireEvent.change(screen.getByLabelText('Feed or site URL'), {
      target: { value: 'https://techcrunch.com' },
    });

    fireEvent.click(screen.getByText('Subscribe'));
    await waitFor(() => expect(screen.getByText('Feeds found')).toBeInTheDocument());

    // Both discovered, both selected by default; uncheck one.
    expect(screen.getByLabelText('Main')).toBeChecked();
    fireEvent.click(screen.getByLabelText('AI'));

    mockFetch.mockResolvedValue(rss('Main'));
    fireEvent.click(screen.getByText(/Add selected/));
    expect(useStore.getState().showAddFeed).toBe(false);
    await eventually(async () =>
      expect(await storedNodes()).toMatchObject([
        { name: 'Main', url: 'https://tc/feed', parentId: null },
      ]),
    );
    expect(mockFetch).not.toHaveBeenCalledWith('https://tc/ai/feed');
  });

  it('surfaces a toast and adds nothing when discovery fails', async () => {
    mockDiscover.mockRejectedValue(new Error('down'));
    render(<AddFeedDialog deps={deps} />);
    fireEvent.change(screen.getByLabelText('Feed or site URL'), {
      target: { value: 'https://down.example' },
    });

    fireEvent.click(screen.getByText('Subscribe'));
    await waitFor(() => expect(useStore.getState().toast).toMatch(/couldn't reach/i));
    // Dialog stays open on the input step; nothing was created.
    expect(useStore.getState().showAddFeed).toBe(true);
    expect(useStore.getState().addPhase).toBe('input');
    expect(await storedNodes()).toHaveLength(0);
  });

  it('offers add-as-is when no feeds are found', async () => {
    mockDiscover.mockResolvedValue([]);
    render(<AddFeedDialog deps={deps} />);
    fireEvent.change(screen.getByLabelText('Feed or site URL'), {
      target: { value: 'https://empty.example' },
    });

    fireEvent.click(screen.getByText('Subscribe'));
    await waitFor(() => expect(screen.getByText('No feeds found')).toBeInTheDocument());
    expect(screen.getByText('Add URL anyway')).toBeInTheDocument();
  });
});

describe('AddFeedDialog — preview and filter', () => {
  const DAILY_NEWS = rss(
    'Daily News',
    `<item><title>Rust 2.0 released</title><link>https://news.example/tech/rust</link>
       <guid>g1</guid><category>Tech</category>
       <pubDate>Wed, 10 Sep 2025 12:00:00 GMT</pubDate></item>
     <item><title>Sponsored Podcast Ep 1</title><link>https://news.example/podcast/ep1</link>
       <guid>g2</guid><category>Sponsored</category>
       <pubDate>Mon, 08 Sep 2025 12:00:00 GMT</pubDate></item>`,
  );

  it('shows cadence, facets, updates live match count, and subscribes with selected filters', async () => {
    mockFetch.mockResolvedValue(DAILY_NEWS);

    render(<AddFeedDialog deps={deps} />);
    fireEvent.change(screen.getByLabelText('Feed or site URL'), {
      target: { value: 'https://news.example/feed.xml' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Preview & filter' }));

    await waitFor(() => expect(screen.getByTestId('preview-cadence')).toBeInTheDocument());
    expect(screen.getByTestId('preview-cadence').textContent).toContain('/ week');
    expect(screen.getByTestId('preview-match-summary').textContent).toContain('Matching 2 of 2');

    // Click 'Sponsored' chip once -> include (+), click again -> mute (−).
    const sponsoredChip = screen.getByRole('button', { name: /Categories Sponsored/ });
    fireEvent.click(sponsoredChip);
    expect(screen.getByTestId('preview-match-summary').textContent).toContain('Matching 1 of 2');
    expect(screen.getByTestId('preview-match-summary').textContent).toContain('1 filtered');

    fireEvent.click(sponsoredChip);
    expect(screen.getByTestId('preview-match-summary').textContent).toContain('Matching 1 of 2');

    // Type a mute keyword that also matches the remaining item -> 0 of 2.
    fireEvent.change(screen.getByLabelText('Mute keywords'), { target: { value: 'rust' } });
    expect(screen.getByTestId('preview-match-summary').textContent).toContain('Matching 0 of 2');

    // Clear mute keyword so 1 item matches, then subscribe.
    fireEvent.change(screen.getByLabelText('Mute keywords'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe' }));

    await waitFor(() => expect(useStore.getState().showAddFeed).toBe(false));
    expect(await storedNodes()).toMatchObject([
      { name: 'Daily News', parentId: null, filters: { muteCategories: ['Sponsored'] } },
    ]);
  });
});
