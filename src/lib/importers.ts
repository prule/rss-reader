// Read a library from a JSON or CSV export. Both throw an ImportError, whose
// message is the reason shown to the reader, before anything is stored.
import * as z from 'zod/mini'; // adds 8 kB to the download; 'zod' adds 27 kB
import type { Entry, LibraryData, LibraryNode } from '../types';
import { makeId } from './id';

/** A file that can't be imported. The message is the reason, for the reader. */
export class ImportError extends Error {}

const strings = z.array(z.string());

// Loose objects keep fields this build does not know, so a newer file loses nothing.
const filtersSchema = z.looseObject({
  includeCategories: strings,
  muteCategories: strings,
  includeAuthors: strings,
  muteAuthors: strings,
  includeUrlSections: strings,
  muteUrlSections: strings,
  includeMediaTypes: strings,
  muteMediaTypes: strings,
  includeKeywords: strings,
  muteKeywords: strings,
});

const nodeSchema = z
  .looseObject({
    id: z.string().check(z.minLength(1)),
    type: z.enum(['folder', 'feed']),
    name: z.string(),
    parentId: z.nullable(z.string()),
    collapsed: z.boolean(),
    url: z.optional(z.string()),
    fetchedAt: z.optional(z.number()),
    filters: z.optional(filtersSchema),
  })
  .check(z.refine((n) => n.type === 'folder' || n.url !== undefined, { path: ['url'] }));

const entrySchema = z.looseObject({
  id: z.string().check(z.minLength(1)),
  feedId: z.string(),
  title: z.string(),
  author: z.string(),
  link: z.nullable(z.string()),
  guid: z.string(),
  publishedAt: z.nullable(z.number()),
  snippet: z.string(),
  body: z.string(),
  read: z.boolean(),
  marked: z.boolean(),
  categories: z.optional(strings),
  mediaTypes: z.optional(strings),
  filtered: z.optional(z.boolean()),
});

const librarySchema = z.object({ nodes: z.array(nodeSchema), entries: z.array(entrySchema) });

/** Say which item is wrong, from the path of the first problem found. */
function reasonFor([list, index, field]: PropertyKey[]): string {
  if (typeof index !== 'number') return 'It is not an RSS Reader export.';
  const item = `${list === 'nodes' ? 'Feed or folder' : 'Entry'} ${index + 1}`;
  return field === undefined ? `${item} is not valid.` : `${item} has no valid “${String(field)}”.`;
}

function repeatedId(items: { id: string }[]): string | undefined {
  const seen = new Set<string>();
  return items.find(({ id }) => seen.size === seen.add(id).size)?.id;
}

/** Refuse what the database would reject, and a tree the app would walk forever. */
function checkStructure(data: LibraryData): LibraryData {
  const node = repeatedId(data.nodes);
  if (node !== undefined) throw new ImportError(`Two feeds or folders have the id “${node}”.`);
  const entry = repeatedId(data.entries);
  if (entry !== undefined) throw new ImportError(`Two entries have the id “${entry}”.`);

  const byId = new Map(data.nodes.map((n) => [n.id, n]));
  for (const n of data.nodes) {
    const path = new Set<LibraryNode>();
    for (let at: LibraryNode | undefined = n; at; at = byId.get(at.parentId ?? '')) {
      if (path.has(at)) throw new ImportError(`The folder “${at.name}” is inside itself.`);
      path.add(at);
    }
  }
  return data;
}

/** Files written by older builds have the same `{nodes, entries}` shape, so they still import. */
export function fromJSON(text: string): LibraryData {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (cause) {
    throw new ImportError('It is not valid JSON.', { cause });
  }
  const parsed = librarySchema.safeParse(raw);
  if (!parsed.success) throw new ImportError(reasonFor(parsed.error.issues[0]?.path ?? []));
  return checkStructure(parsed.data);
}

/** Minimal RFC-4180-ish CSV parser (handles quotes, escaped quotes, newlines). */
export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
      } else {
        cell += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (c !== '\r') {
      cell += c;
    }
  }
  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.length > 1 || (r[0] ?? '').trim() !== '');
}

/** A snippet is plain text, so markup in it is escaped rather than parsed. */
function paragraph(text: string): string {
  const p = document.createElement('p');
  p.textContent = text;
  return p.outerHTML;
}

export function fromCSV(text: string, now: number = Date.now()): LibraryData {
  const rows = parseCSV(text);
  const [header] = rows;
  if (!header || rows.length < 2) throw new ImportError('It has no entries.');

  const head = header.map((h) => h.trim().toLowerCase());
  const col = (name: string) => head.indexOf(name);
  if (col('title') < 0) throw new ImportError('It has no “title” column.');

  const nodes: LibraryNode[] = [];

  // Resolve (creating as needed) the folder chain for a "A / B / C" path.
  const folderIdFor = (path: string): string | null => {
    if (!path) return null;
    let parent: string | null = null;
    for (const name of path
      .split('/')
      .map((p) => p.trim())
      .filter(Boolean)) {
      let folder = nodes.find(
        (n) => n.type === 'folder' && n.name === name && n.parentId === parent,
      );
      if (!folder) {
        folder = {
          id: makeId('if', now),
          type: 'folder',
          name,
          parentId: parent,
          collapsed: false,
        };
        nodes.push(folder);
      }
      parent = folder.id;
    }
    return parent;
  };

  const entries: Entry[] = [];
  rows.slice(1).forEach((r, index) => {
    const row = `Row ${index + 2}`; // as a spreadsheet numbers it, after the header
    if (r.length !== head.length) {
      const values = `${r.length} ${r.length === 1 ? 'value' : 'values'}`;
      throw new ImportError(`${row} has ${values}, but the header has ${head.length}.`);
    }
    const get = (name: string) => {
      const i = col(name);
      return i >= 0 ? (r[i] ?? '') : '';
    };
    const isYes = (name: string) => {
      const value = get(name);
      if (!['yes', 'no', ''].includes(value)) {
        throw new ImportError(`${row} has no valid “${name}”: use yes or no.`);
      }
      return value === 'yes';
    };
    const feedName = get('feed') || 'Imported';
    const feedUrl = get('feed_url');
    const parent = folderIdFor(get('folder_path'));
    let feed = nodes.find((n) => n.type === 'feed' && n.name === feedName && n.parentId === parent);
    if (!feed) {
      feed = {
        id: makeId('is', now),
        type: 'feed',
        name: feedName,
        parentId: parent,
        collapsed: false,
        url: feedUrl,
      };
      nodes.push(feed);
    }
    const published = get('published');
    const publishedAt = published ? Date.parse(published) : null;
    if (Number.isNaN(publishedAt)) throw new ImportError(`${row} has no valid “published” date.`);
    const snippet = get('snippet');
    entries.push({
      id: get('entry_id') || makeId('ie', now),
      feedId: feed.id,
      title: get('title') || 'Untitled',
      author: get('author'),
      link: get('link') || null,
      guid: get('guid') || get('link') || get('entry_id') || makeId('g', now),
      publishedAt,
      snippet,
      body: snippet ? paragraph(snippet) : '',
      read: isYes('read'),
      marked: isYes('bookmarked'),
    });
  });

  return checkStructure({ nodes, entries });
}

/** A file the reader chose: what it holds, or why it can't be imported. */
export type ChosenFile = { name: string } & ({ data: LibraryData } | { reason: string });

export async function readImport(file: File): Promise<ChosenFile> {
  const { name } = file;
  try {
    const text = await file.text();
    return { name, data: /\.csv$/i.test(name) ? fromCSV(text) : fromJSON(text) };
  } catch (err) {
    return { name, reason: err instanceof ImportError ? err.message : 'It could not be read.' };
  }
}
