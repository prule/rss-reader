import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Header } from './Header';
import { buildCSV, buildJSON } from '../lib/exporters';
import { readLibrary } from '../lib/db/repository';
import { useStore } from '../store/store';
import { entry, feed, sampleTree } from '../test/fixtures';
import { eventually, resetLibrary, seedLibrary, settle } from '../test/db';

const FILE = { nodes: [feed('n1', 'Fresh')], entries: [entry('x1', 'n1'), entry('x2', 'n1')] };

beforeEach(async () => {
  await resetLibrary();
  await seedLibrary({
    nodes: sampleTree(),
    entries: [
      entry('e1', 's_ars', { marked: true }),
      entry('e2', 's_ars', { filtered: true }),
      entry('e3', 's_lr'),
    ],
  });
});

afterEach(resetLibrary);

const choose = async (name: string, text: string) => {
  const { container } = render(<Header />);
  const input = container.querySelector('input[type="file"]')!;
  fireEvent.change(input, { target: { files: [new File([text], name)] } });
  return await screen.findByRole('dialog');
};

describe('importing a file', () => {
  it('asks first, says what will be replaced, and changes nothing yet', async () => {
    const before = await readLibrary();
    const dialog = await choose('backup.json', buildJSON(FILE));
    await settle();

    expect(dialog).toHaveAccessibleName('Replace your library?');
    expect(dialog).toHaveTextContent('backup.json');
    expect(dialog).toHaveTextContent('your 4 feeds and 3 entries, including 1 bookmarked entry');
    expect(dialog).toHaveTextContent('1 feed and 2 entries');
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    expect(await readLibrary()).toEqual(before);
  });

  it('leaves the library as it was when the reader cancels', async () => {
    const before = await readLibrary();
    await choose('backup.json', buildJSON(FILE));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await eventually(() => expect(screen.queryByRole('dialog')).toBeNull());
    await settle();
    expect(await readLibrary()).toEqual(before);
  });

  it.each([
    ['backup.json', buildJSON(FILE)],
    ['backup.csv', buildCSV(FILE.nodes, FILE.entries)],
  ])('replaces the library with %s when the reader agrees', async (name, text) => {
    useStore.getState().selectBookmarks();
    await choose(name, text);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: 'Replace library' }));

    await eventually(() => expect(useStore.getState().toast).toBe('Imported 2 entries'));
    const stored = await readLibrary();
    expect(stored.nodes.map((n) => n.name)).toEqual(['Fresh']);
    expect(stored.entries.map((e) => e.id)).toEqual(['x1', 'x2']);
    expect(useStore.getState().sel).toEqual({ kind: 'all' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('refuses a file that is not valid, says why, and changes nothing', async () => {
    const before = await readLibrary();
    const broken = { ...FILE, entries: [{ ...FILE.entries[0], title: 5 }] };
    const dialog = await choose('broken.json', JSON.stringify(broken));

    expect(dialog).toHaveAccessibleName('This file can’t be imported');
    expect(dialog).toHaveTextContent('broken.json');
    expect(dialog).toHaveTextContent('Entry 1 has no valid “title”');
    expect(screen.queryByRole('button', { name: 'Replace library' })).toBeNull();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    await eventually(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await readLibrary()).toEqual(before);
  });
});
