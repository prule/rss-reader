import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { entry, sampleTree } from './test/fixtures';
import { resetLibrary, seedLibrary, settle } from './test/db';
import { LEGACY_KEY } from './lib/rescue';
import type { OpenOutcome } from './lib/db/open';

beforeEach(async () => {
  await resetLibrary();
  window.localStorage.clear();
});

afterEach(async () => {
  window.localStorage.clear();
  await resetLibrary();
});

/** One main region, and the app's name as the only top-level heading. */
function expectPageStructure(): void {
  expect(screen.getByRole('main')).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('RSS Reader');
}

describe('App shell', () => {
  it('renders the brand and the three panes once the library is read', async () => {
    await seedLibrary({ nodes: sampleTree(), entries: [entry('e1', 's_ars')] });

    render(<App />);
    await settle();

    expect(screen.getByText('RSS Reader')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Library' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Entries' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Article' })).toBeInTheDocument();
    expectPageStructure();
  });
});

describe('asynchronous startup', () => {
  it('shows a loading state instead of an empty library before the first read', async () => {
    // Hold the open pending so the shell is caught mid-startup.
    let release: () => void = () => {};
    const opening = new Promise<OpenOutcome>((resolve) => {
      release = () => resolve({ status: 'ready' });
    });

    render(<App open={() => opening} />);

    expect(screen.getByTestId('library-loading')).toBeInTheDocument();
    // No empty state is claimed for a library that has not been read.
    expect(screen.queryByText('Nothing here yet.')).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Library' })).not.toBeInTheDocument();
    expectPageStructure();

    release();
    await settle();
  });

  it('reports an unopenable database and suggests a backup', async () => {
    const outcome: OpenOutcome = {
      status: 'unavailable',
      reason: 'blocked',
      message: 'Local storage is unavailable — import a backup to restore your library',
    };

    render(<App open={async () => outcome} />);
    await settle();

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Storage unavailable')).toBeInTheDocument();
    expect(screen.getByText(/import a backup/i)).toBeInTheDocument();
    expectPageStructure();
    // Still responsive: it is not stuck on the loading state.
    expect(screen.queryByTestId('library-loading')).not.toBeInTheDocument();
  });

  it('reports a database written by a newer version without destroying it', async () => {
    const outcome: OpenOutcome = {
      status: 'unavailable',
      reason: 'newer-version',
      message: 'This library was saved by a newer version of RSS Reader — update to open it',
    };

    render(<App open={async () => outcome} />);
    await settle();

    expect(screen.getByText(/newer version/i)).toBeInTheDocument();
  });
});

describe('legacy rescue offer', () => {
  const LEGACY = JSON.stringify({
    version: 1,
    nodes: [{ id: 's1', type: 'feed', name: 'Old', parentId: null, collapsed: false, url: 'u' }],
    entries: [{ id: 'e1', feedId: 's1', title: 'Old entry', marked: true }],
  });

  it('offers the download and does not load the payload into the library', async () => {
    window.localStorage.setItem(LEGACY_KEY, LEGACY);
    await seedLibrary({ nodes: [], entries: [] });

    render(<App />);
    await settle();

    expect(screen.getByRole('dialog', { name: 'Old library found' })).toBeInTheDocument();
    // The library itself stays empty — this is a rescue, not a migration.
    expect(screen.queryByText('Old entry')).not.toBeInTheDocument();
  });

  it('does not offer anything when there is no legacy payload', async () => {
    await seedLibrary({ nodes: [], entries: [] });
    render(<App />);
    await settle();
    expect(screen.queryByRole('dialog', { name: 'Old library found' })).not.toBeInTheDocument();
  });
});
