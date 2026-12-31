import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock the smart-add & preview helpers; keep hostFrom/subscribeFeed real for display/fallback.
vi.mock('../lib/feeds', async () => {
  const actual = await vi.importActual<typeof import('../lib/feeds')>('../lib/feeds');
  return {
    ...actual,
    addFromInput: vi.fn(),
    addSelectedFeeds: vi.fn(),
    previewFromInput: vi.fn(),
    subscribeFromPreview: vi.fn(),
  };
});

import { AddFeedDialog } from './AddFeedDialog';
import {
  addFromInput,
  addSelectedFeeds,
  previewFromInput,
  subscribeFromPreview,
} from '../lib/feeds';
import { analyzeFeed } from '../lib/feedFilters';
import { useStore } from '../store/store';
import { resetLibrary, seedLibrary, storedNodes } from '../test/db';

const mockAdd = vi.mocked(addFromInput);
const mockAddSelected = vi.mocked(addSelectedFeeds);
const mockPreview = vi.mocked(previewFromInput);
const mockSubPreview = vi.mocked(subscribeFromPreview);

beforeEach(async () => {
  mockAdd.mockReset();
  mockAddSelected.mockReset();
  mockPreview.mockReset();
  mockSubPreview.mockReset();
  await resetLibrary();
  await seedLibrary({ nodes: [], entries: [] });
  useStore.getState().openAddFeed();
});

describe('AddFeedDialog — smart discovery', () => {
  it('moves to the selection step and adds the checked feeds', async () => {
    mockAdd.mockResolvedValueOnce({
      kind: 'discovered',
      candidates: [
        { url: 'https://tc/feed', type: 'rss', title: 'Main' },
        { url: 'https://tc/ai/feed', type: 'rss', title: 'AI' },
      ],
    });
    render(<AddFeedDialog />);
    fireEvent.change(screen.getByLabelText('Feed or site URL'), {
      target: { value: 'https://techcrunch.com' },
    });

    fireEvent.click(screen.getByText('Subscribe'));
    await waitFor(() => expect(screen.getByText('Feeds found')).toBeInTheDocument());

    // Both discovered, both selected by default; uncheck one.
    expect(screen.getByLabelText('Main')).toBeChecked();
    fireEvent.click(screen.getByLabelText('AI'));

    fireEvent.click(screen.getByText(/Add selected/));
    expect(mockAddSelected).toHaveBeenCalledWith(
      [{ url: 'https://tc/feed', type: 'rss', title: 'Main' }],
      null,
    );
    expect(useStore.getState().showAddFeed).toBe(false);
  });

  it('surfaces a toast and adds nothing when discovery fails', async () => {
    mockAdd.mockResolvedValueOnce({ kind: 'error' });
    render(<AddFeedDialog />);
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
    mockAdd.mockResolvedValueOnce({ kind: 'none-found' });
    render(<AddFeedDialog />);
    fireEvent.change(screen.getByLabelText('Feed or site URL'), {
      target: { value: 'https://empty.example' },
    });

    fireEvent.click(screen.getByText('Subscribe'));
    await waitFor(() => expect(screen.getByText('No feeds found')).toBeInTheDocument());
    expect(screen.getByText('Add URL anyway')).toBeInTheDocument();
  });
});

describe('AddFeedDialog — preview and filter', () => {
  const sampleItems = [
    {
      title: 'Rust 2.0 released',
      link: 'https://news.example/tech/rust',
      author: 'Alice',
      publishedAt: Date.parse('2025-09-10T12:00:00Z'),
      sourceId: 'g1',
      body: '<p>Rust</p>',
      snippet: 'Rust release',
      categories: ['Tech'],
      mediaTypes: [],
    },
    {
      title: 'Sponsored Podcast Ep 1',
      link: 'https://news.example/podcast/ep1',
      author: 'Bob',
      publishedAt: Date.parse('2025-09-08T12:00:00Z'),
      sourceId: 'g2',
      body: '<p>Audio</p>',
      snippet: 'Sponsor message',
      categories: ['Sponsored'],
      mediaTypes: ['audio'],
    },
  ];

  it('shows cadence, facets, updates live match count, and subscribes with selected filters', async () => {
    mockPreview.mockResolvedValueOnce({
      kind: 'preview',
      preview: {
        url: 'https://news.example/feed.xml',
        title: 'Daily News',
        items: sampleItems,
        analysis: analyzeFeed(sampleItems),
      },
    });
    mockSubPreview.mockResolvedValueOnce('s_new');

    render(<AddFeedDialog />);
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

    await waitFor(() => expect(mockSubPreview).toHaveBeenCalledTimes(1));
    const [, title, parent, filters] = mockSubPreview.mock.calls[0]!;
    expect(title).toBe('Daily News');
    expect(parent).toBeNull();
    expect(filters.muteCategories).toEqual(['Sponsored']);
  });
});
