// Parse RSS 2.0 and Atom 1.0 documents into a common shape. Uses the browser's
// DOMParser (available in jsdom for tests). Throws on documents that are not
// recognizable feeds so callers can leave stored entries untouched.
import { httpUrl, sanitizeHtml, toSnippet } from './sanitize';
import { hashString } from './hash';

export interface ParsedItem {
  title: string;
  link: string | null;
  author: string;
  publishedAt: number | null;
  /** Stable identity from the source (guid/id or link); empty if neither. */
  sourceId: string;
  /** Sanitized HTML body. */
  body: string;
  snippet: string;
  /** Normalized, deduplicated category/tag labels from the item. */
  categories: string[];
  /** Normalized, deduplicated media/enclosure types (e.g. 'audio', 'video', 'image'). */
  mediaTypes: string[];
}

export interface ParsedFeed {
  title: string | null;
  items: ParsedItem[];
}

export class FeedParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FeedParseError';
  }
}

/**
 * Decode HTML entities in a plain-text field. Feeds routinely double-encode
 * entities in titles (e.g. `&amp;#8217;`), which XML parsing decodes just once,
 * leaving a literal `&#8217;`. Decoding again via the HTML parser yields the
 * character a reader expects. No-op for text with no entities.
 */
function decodeText(s: string): string {
  if (!s || !s.includes('&')) return s;
  const doc = new DOMParser().parseFromString(s, 'text/html');
  return doc.documentElement.textContent ?? s;
}

function firstText(parent: Element, ...localNames: string[]): string {
  for (const name of localNames) {
    const els = parent.getElementsByTagName(name);
    for (const el of els) {
      // Only direct-ish descendants matter; take the first non-empty text.
      const text = el.textContent?.trim();
      if (text) return text;
    }
  }
  return '';
}

function dedupeCaseInsensitive(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

/** Normalize a MIME type or media medium into a concise media type label. */
function normalizeMediaType(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const clean = (raw.split(';')[0] ?? '').trim().toLowerCase();
  if (!clean) return null;
  if (clean === 'audio' || clean.startsWith('audio/')) return 'audio';
  if (clean === 'video' || clean.startsWith('video/')) return 'video';
  if (clean === 'image' || clean.startsWith('image/')) return 'image';
  return clean;
}

function rssCategories(item: Element): string[] {
  const raw: string[] = [];
  for (const tag of ['category', 'dc:subject', 'subject']) {
    for (const el of Array.from(item.getElementsByTagName(tag))) {
      const text = el.textContent?.trim();
      if (text) raw.push(decodeText(text));
    }
  }
  return dedupeCaseInsensitive(raw);
}

function rssMediaTypes(item: Element): string[] {
  const raw: string[] = [];
  for (const enclosure of Array.from(item.getElementsByTagName('enclosure'))) {
    const t = normalizeMediaType(enclosure.getAttribute('type'));
    if (t) raw.push(t);
  }
  for (const tag of ['media:content', 'media:thumbnail']) {
    for (const el of Array.from(item.getElementsByTagName(tag))) {
      const t = normalizeMediaType(
        el.getAttribute('type') ||
          el.getAttribute('medium') ||
          (tag === 'media:thumbnail' ? 'image' : null),
      );
      if (t) raw.push(t);
    }
  }
  return dedupeCaseInsensitive(raw);
}

function atomCategories(entry: Element): string[] {
  const raw: string[] = [];
  for (const el of Array.from(entry.getElementsByTagName('category'))) {
    const label = el.getAttribute('label')?.trim();
    const term = el.getAttribute('term')?.trim();
    const text = el.textContent?.trim();
    const value = label || term || text;
    if (value) raw.push(decodeText(value));
  }
  return dedupeCaseInsensitive(raw);
}

function atomMediaTypes(entry: Element): string[] {
  const raw: string[] = [];
  for (const link of Array.from(entry.getElementsByTagName('link'))) {
    if (link.getAttribute('rel') !== 'enclosure') continue;
    const t = normalizeMediaType(link.getAttribute('type'));
    if (t) raw.push(t);
  }
  for (const el of Array.from(entry.getElementsByTagName('media:content'))) {
    const t = normalizeMediaType(el.getAttribute('type') || el.getAttribute('medium'));
    if (t) raw.push(t);
  }
  return dedupeCaseInsensitive(raw);
}

function parseDate(value: string): number | null {
  if (!value) return null;
  const t = Date.parse(value);
  return Number.isNaN(t) ? null : t;
}

// `link` is the feed's raw value, so rejecting it for display cannot change an item's identity.
function identityFor(
  sourceId: string,
  link: string | null,
  title: string,
  published: number | null,
): string {
  if (sourceId) return sourceId;
  if (link) return link;
  return hashString(`${title} ${published ?? ''}`);
}

function rssItem(item: Element): ParsedItem {
  const title = decodeText(firstText(item, 'title')) || 'Untitled';
  const link = firstText(item, 'link') || null;
  const guid = firstText(item, 'guid');
  const author = decodeText(firstText(item, 'creator', 'author', 'dc:creator'));
  const published = parseDate(firstText(item, 'pubDate', 'date', 'published'));
  const rawBody =
    firstText(item, 'encoded', 'content:encoded') ||
    firstText(item, 'description', 'summary') ||
    '';
  const body = sanitizeHtml(rawBody);
  return {
    title,
    link: httpUrl(link),
    author,
    publishedAt: published,
    sourceId: identityFor(guid, link, title, published),
    body,
    snippet: toSnippet(body),
    categories: rssCategories(item),
    mediaTypes: rssMediaTypes(item),
  };
}

function atomEntry(entry: Element): ParsedItem {
  const title = decodeText(firstText(entry, 'title')) || 'Untitled';
  // Prefer a rel="alternate" link, else the first link's href.
  let link: string | null = null;
  const links = entry.getElementsByTagName('link');
  for (const el of links) {
    const rel = el.getAttribute('rel');
    const href = el.getAttribute('href');
    if (!href) continue;
    if (rel === 'alternate' || rel === null) {
      link = href;
      if (rel === 'alternate') break;
    }
  }
  const id = firstText(entry, 'id');
  const author = decodeText(firstText(entry, 'name', 'author'));
  const published = parseDate(firstText(entry, 'published', 'updated'));
  const rawBody = firstText(entry, 'content', 'summary') || '';
  const body = sanitizeHtml(rawBody);
  return {
    title,
    link: httpUrl(link),
    author,
    publishedAt: published,
    sourceId: identityFor(id, link, title, published),
    body,
    snippet: toSnippet(body),
    categories: atomCategories(entry),
    mediaTypes: atomMediaTypes(entry),
  };
}

export function parseFeed(xml: string): ParsedFeed {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) {
    throw new FeedParseError('Document is not well-formed XML');
  }

  const rssItems = Array.from(doc.getElementsByTagName('item'));
  if (rssItems.length > 0 || doc.getElementsByTagName('rss').length > 0) {
    const channel = doc.getElementsByTagName('channel')[0];
    return {
      title: channel ? decodeText(firstText(channel, 'title')) || null : null,
      items: rssItems.map(rssItem),
    };
  }

  const atomEntries = Array.from(doc.getElementsByTagName('entry'));
  if (atomEntries.length > 0 || doc.getElementsByTagName('feed').length > 0) {
    const feed = doc.getElementsByTagName('feed')[0];
    return {
      title: feed ? decodeText(firstText(feed, 'title')) || null : null,
      items: atomEntries.map(atomEntry),
    };
  }

  throw new FeedParseError('Not an RSS or Atom feed');
}
