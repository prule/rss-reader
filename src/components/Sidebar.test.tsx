import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Sidebar } from './Sidebar';
import { node } from '../store/selectors';
import { entry, sampleTree } from '../test/fixtures';
import {
  eventually,
  resetLibrary,
  seedLibrary,
  settle,
  storedEntry,
  storedNodes,
} from '../test/db';

function makeDataTransfer(id: string) {
  const store: Record<string, string> = { 'text/plain': id };
  return {
    effectAllowed: 'move',
    setData: (k: string, v: string) => {
      store[k] = v;
    },
    getData: (k: string) => store[k] ?? '',
  };
}

beforeEach(async () => {
  await resetLibrary();
  await seedLibrary({
    nodes: sampleTree(),
    entries: [entry('e1', 's_ars', { read: false })],
  });
});

afterEach(resetLibrary);

describe('Sidebar', () => {
  it('renders library shortcuts and tree nodes', async () => {
    render(<Sidebar />);
    await settle();
    expect(screen.getByText('All Entries')).toBeInTheDocument();
    expect(screen.getByText('Unread')).toBeInTheDocument();
    expect(screen.getByText('Technology')).toBeInTheDocument();
    expect(screen.getByText('Packet Loss Weekly')).toBeInTheDocument();
  });

  it('shows an unread badge on the ancestor folder', async () => {
    render(<Sidebar />);
    await settle();
    const row = screen.getByTestId('node-f_tech');
    expect(within(row).getByText('1')).toBeInTheDocument();
  });

  it('reparents a feed when dropped onto a folder (drag and drop)', async () => {
    render(<Sidebar />);
    await settle();
    const dt = makeDataTransfer('s_lr');
    const source = screen.getByTestId('node-s_lr');
    const target = screen.getByTestId('node-f_design');

    fireEvent.dragStart(source, { dataTransfer: dt });
    fireEvent.dragOver(target, { dataTransfer: dt });
    fireEvent.drop(target, { dataTransfer: dt });
    await settle();

    await eventually(async () =>
      expect(node(await storedNodes(), 's_lr')!.parentId).toBe('f_design'),
    );
  });

  it('collapsing a folder hides its descendants', async () => {
    render(<Sidebar />);
    await settle();
    expect(screen.getByTestId('node-s_pl')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('chev-f_infra'));
    // The collapse is a database write; wait on its visible outcome.
    await eventually(() => expect(screen.queryByTestId('node-s_pl')).not.toBeInTheDocument());
  });
});

describe('deleting', () => {
  const askToDelete = async (name: string) => {
    render(<Sidebar />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: `Delete ${name}`, hidden: true }));
    await settle();
  };

  it('asks before deleting a feed, and says what will go', async () => {
    await seedLibrary({
      nodes: sampleTree(),
      entries: [
        entry('e1', 's_ars', { marked: true }),
        entry('e2', 's_ars', { filtered: true }),
        entry('e3', 's_lr', { marked: true }),
      ],
    });
    await askToDelete('Ars Technica');

    const dialog = screen.getByRole('dialog', { name: 'Delete this feed?' });
    expect(dialog).toHaveTextContent('Ars Technica and its 2 entries');
    expect(dialog).toHaveTextContent('1 bookmarked entry');
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    expect(node(await storedNodes(), 's_ars')).toBeDefined();
  });

  it('does not mention bookmarks when there are none', async () => {
    await askToDelete('Ars Technica');
    expect(screen.getByRole('dialog')).not.toHaveTextContent(/bookmark/);
  });

  it('changes nothing when the reader cancels', async () => {
    await askToDelete('Ars Technica');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await eventually(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(node(await storedNodes(), 's_ars')).toBeDefined();
    expect(await storedEntry('e1')).toBeDefined();
  });

  it('deletes the feed and its entries when the reader confirms', async () => {
    await askToDelete('Ars Technica');
    fireEvent.click(screen.getByRole('button', { name: 'Delete feed' }));
    await eventually(async () => expect(node(await storedNodes(), 's_ars')).toBeUndefined());
    expect(await storedEntry('e1')).toBeUndefined();
    await eventually(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('deletes a folder without asking, since no entries are lost', async () => {
    await askToDelete('Infrastructure');
    expect(screen.queryByRole('dialog')).toBeNull();
    await eventually(async () => expect(node(await storedNodes(), 'f_infra')).toBeUndefined());
  });
});
