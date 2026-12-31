// Merge freshly-parsed items into the stored entries for a feed. New items are
// appended; items whose identity already exists are skipped, so existing read
// and bookmark state is preserved across refreshes.
import type { Entry, FeedFilters } from '../types';
import type { ParsedItem } from './parseFeed';
import { matchesFeedFilters } from './feedFilters';
import { makeId } from './id';

export interface MergeResult {
  entries: Entry[];
  added: number;
}

export function toEntry(
  item: ParsedItem,
  feedId: string,
  filtered = false,
  now: number = Date.now(),
): Entry {
  const entry: Entry = {
    id: makeId('e', now),
    feedId,
    title: item.title,
    author: item.author,
    link: item.link,
    guid: item.sourceId,
    publishedAt: item.publishedAt,
    snippet: item.snippet,
    body: item.body,
    read: false,
    marked: false,
  };
  if (item.categories.length > 0) entry.categories = item.categories;
  if (item.mediaTypes.length > 0) entry.mediaTypes = item.mediaTypes;
  if (filtered) entry.filtered = true;
  return entry;
}

export function mergeFeedEntries(
  existing: Entry[],
  items: ParsedItem[],
  feedId: string,
  filters?: FeedFilters,
): MergeResult {
  const seen = new Set(existing.filter((e) => e.feedId === feedId).map((e) => e.guid));
  const additions: Entry[] = [];
  for (const item of items) {
    if (seen.has(item.sourceId)) continue; // already stored, keep its state
    seen.add(item.sourceId); // also guards duplicates within one document
    const filtered = !matchesFeedFilters(item, filters);
    additions.push(toEntry(item, feedId, filtered));
  }
  return { entries: existing.concat(additions), added: additions.length };
}
