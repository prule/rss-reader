import { describe, expect, it } from 'vitest';
import { buildCSV, buildJSON } from './exporters';
import { fromCSV, fromJSON, parseCSV } from './importers';
import { ancestors, tagsFor } from '../store/selectors';
import { entry, feed, sampleTree } from '../test/fixtures';

const library = () => ({
  nodes: sampleTree(),
  entries: [
    entry('e1', 's_pl', {
      title: 'Anycast',
      read: true,
      marked: true,
      publishedAt: 1_700_000_000_000,
    }),
    entry('e2', 's_lr', { title: 'Map, maker "quote"', read: false, marked: false }),
  ],
});

describe('JSON export/import', () => {
  it('round-trips the full library', () => {
    const data = library();
    const restored = fromJSON(buildJSON(data));
    expect(restored.nodes).toEqual(data.nodes);
    expect(restored.entries).toEqual(data.entries);
  });
});

describe('a JSON file that is not valid is refused, with the reason', () => {
  const refusal = (change: (data: ReturnType<typeof library>) => unknown) => {
    const data = library();
    const changed = change(data);
    return () => fromJSON(JSON.stringify(changed));
  };
  /** The library with some fields of its second entry changed. */
  const withEntry = (patch: object) => (data: ReturnType<typeof library>) => ({
    ...data,
    entries: [data.entries[0], { ...data.entries[1], ...patch }],
  });
  /** The library with some fields of its second node, a feed, changed. */
  const withFeed = (patch: object) => (data: ReturnType<typeof library>) => ({
    ...data,
    nodes: data.nodes.map((n, i) => (i === 1 ? { ...n, ...patch } : n)),
  });

  it('refuses text that is not JSON', () => {
    expect(() => fromJSON('not json')).toThrow('not valid JSON');
  });

  it('refuses JSON that is not a library', () => {
    expect(() => fromJSON('{"foo":1}')).toThrow('not an RSS Reader export');
    expect(() => fromJSON('null')).toThrow('not an RSS Reader export');
  });

  it.each([
    ['title', undefined],
    ['feedId', 7],
    ['publishedAt', '2026-01-01'],
    ['read', 'yes'],
    ['categories', [1]],
  ])('refuses an entry with a bad %s', (field, value) => {
    expect(refusal(withEntry({ [field]: value }))).toThrow(`Entry 2 has no valid “${field}”`);
  });

  it.each([
    ['name', undefined],
    ['type', 'blog'],
    ['url', undefined],
    ['filters', { muteAuthors: 'x' }],
  ])('refuses a feed with a bad %s', (field, value) => {
    expect(refusal(withFeed({ [field]: value }))).toThrow(
      `Feed or folder 2 has no valid “${field}”`,
    );
  });

  it('refuses an entry that is not an object', () => {
    expect(refusal((data) => ({ ...data, entries: [null] }))).toThrow('Entry 1 is not valid');
  });

  it('refuses a repeated id', () => {
    expect(refusal(withEntry({ id: 'e1' }))).toThrow('Two entries have the id “e1”');
    expect(refusal(withFeed({ id: 'f_tech' }))).toThrow(
      'Two feeds or folders have the id “f_tech”',
    );
  });

  it('refuses folders that contain each other', () => {
    const loop = (data: ReturnType<typeof library>) => ({
      ...data,
      nodes: data.nodes.map((n) => (n.id === 'f_tech' ? { ...n, parentId: 'f_infra' } : n)),
    });
    expect(refusal(loop)).toThrow('is inside itself');
  });
});

describe('a JSON file the app could have written is accepted', () => {
  it('keeps fields this build does not know', () => {
    const data = { nodes: [{ ...sampleTree()[1], parentId: null, icon: 'x' }], entries: [] };
    expect(fromJSON(JSON.stringify(data)).nodes).toEqual(data.nodes);
  });

  it('accepts a feed added by title only, which has an empty address', () => {
    const data = { nodes: [feed('s1', 'Notes', null, '')], entries: [] };
    expect(fromJSON(JSON.stringify(data))).toEqual(data);
  });

  it('keeps an entry whose feed is gone, and a feed whose folder is gone', () => {
    const data = {
      nodes: [{ ...sampleTree()[1]!, parentId: 'gone' }],
      entries: [entry('e1', 'gone')],
    };
    expect(fromJSON(JSON.stringify(data))).toEqual(data);
  });
});

describe('a CSV file that is not valid is refused, with the reason', () => {
  it.each([
    ['has no rows', 'title', 'no entries'],
    ['has no title column', 'date,amount\n2026-01-01,12', 'no “title” column'],
    ['has a row that does not match the header', 'title,read\nA,no\nB', 'Row 3 has 1 value'],
    ['has an unreadable date', 'title,published\nA,someday', 'Row 2 has no valid “published”'],
    ['has an unreadable read state', 'title,read\nA,maybe', 'Row 2 has no valid “read”'],
    ['has an unreadable bookmark', 'title,bookmarked\nA,1', 'Row 2 has no valid “bookmarked”'],
    ['repeats an id', 'entry_id,title\nx,A\nx,B', 'Two entries have the id “x”'],
  ])('when it %s', (_, csv, reason) => {
    expect(() => fromCSV(csv)).toThrow(reason);
  });
});

describe('CSV export/import', () => {
  it('escapes commas and quotes so parsing round-trips', () => {
    const csv = buildCSV(library().nodes, library().entries);
    const rows = parseCSV(csv);
    const titles = rows.slice(1).map((r) => r[rows[0]!.indexOf('title')]);
    expect(titles).toContain('Map, maker "quote"');
  });

  it('rebuilds the folder hierarchy from folder_path', () => {
    const data = library();
    const csv = buildCSV(data.nodes, data.entries);
    const restored = fromCSV(csv);

    // The Anycast entry's feed should sit under Technology / Infrastructure.
    const anycast = restored.entries.find((e) => e.title === 'Anycast')!;
    expect(anycast.read).toBe(true);
    expect(anycast.marked).toBe(true);
    expect(tagsFor(restored.nodes, anycast.feedId)).toEqual([
      'Technology',
      'Infrastructure',
      'Packet Loss Weekly',
    ]);
    // Longreads sits at the top level.
    const map = restored.entries.find((e) => e.title.startsWith('Map'))!;
    expect(ancestors(restored.nodes, map.feedId)).toEqual([]);
  });

  it('treats an imported snippet as text, not markup', () => {
    const { entries } = fromCSV('title,snippet\nT,1 < 2 & <img src=x onerror=alert(1)>');
    expect(entries[0]!.body).toBe('<p>1 &lt; 2 &amp; &lt;img src=x onerror=alert(1)&gt;</p>');
  });

  it('throws on an empty CSV', () => {
    expect(() => fromCSV('')).toThrow();
    expect(() => fromCSV('only_header')).toThrow();
  });
});
