// High-level feed operations: subscribing and refreshing. Orchestrates the
// relay client, the parser, and the merge over the store.
import { useStore } from '../store/store';
import { fetchFeedText, discoverFeeds, type DiscoveredFeed, type Relay } from './relay';
import { parseFeed, type ParsedItem } from './parseFeed';
import { analyzeFeed, hasActiveFilters, type FeedAnalysis } from './feedFilters';
import type { FeedFilters } from '../types';
import * as repo from './db/repository';
import * as actions from '../store/actions';

/** The outside world, passed in so tests control the network and the clock. */
export interface FeedDeps {
  relay: Relay;
  now: () => number;
}

const live: FeedDeps = { relay: { fetchFeedText, discoverFeeds }, now: () => Date.now() };

/** A feed is refreshed automatically only once its last fetch is this old. */
export const STALE_MS = 24 * 60 * 60 * 1000;

export function hostFrom(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  }
}

/** Fetch + parse + merge a single feed. Returns the number of new entries. */
export async function refreshFeed(feedId: string, deps: FeedDeps = live): Promise<number> {
  const feed = await repo.nodeById(feedId);
  if (!feed || feed.type !== 'feed' || !feed.url) return 0;

  const xml = await deps.relay.fetchFeedText(feed.url);
  const parsed = parseFeed(xml); // throws on malformed — caller keeps entries
  // Merging happens inside the database: only genuinely new items are written, so
  // a refresh costs what it adds rather than rewriting the feed's entries.
  const added = await repo.mergeFeedItems(
    feedId,
    parsed.items,
    undefined,
    feed.filters,
    deps.now(),
  );
  // Stamp the last-successful-fetch time (reached only when fetch + parse succeed).
  await repo.markFetched(feedId, deps.now());
  return added;
}

export interface SubscribeInput {
  url: string;
  name: string;
  parent: string | null;
}

type ParsedItems = ReturnType<typeof parseFeed>['items'];

/**
 * Create the feed node and, when items were fetched, import them. Shared by the
 * plain subscribe path and the discovery/batch paths. Creating the node even on
 * a failed fetch lets the user retry via refresh without discarding data.
 */
async function commitSubscription(
  deps: FeedDeps,
  title: string,
  url: string,
  parent: string | null,
  items: ParsedItems | null,
  fetchFailed: boolean,
  filters?: FeedFilters,
): Promise<string | null> {
  const s = useStore.getState();
  const activeFilters = hasActiveFilters(filters) ? filters : undefined;
  const feedId = await actions.addFeedNode(title, url, parent, activeFilters, deps.now());
  if (!feedId) return null; // the write failed and has already been reported
  if (items) {
    const { added, filtered } = await repo.mergeFeedItemsDetailed(
      feedId,
      items,
      undefined,
      activeFilters,
      deps.now(),
    );
    await repo.markFetched(feedId, deps.now());
    const base = `Added ${title} — ${added} ${added === 1 ? 'entry' : 'entries'}`;
    s.say(filtered > 0 ? `${base} (${filtered} filtered)` : base);
  } else if (fetchFailed) {
    s.say(`Added ${title}, but couldn't fetch it yet — try Refresh`);
  } else {
    s.say(`Added ${title}`);
  }
  return feedId;
}

/**
 * Subscribe to a feed. Creates the feed node even when the first fetch fails,
 * so the user can retry via refresh; a failed fetch never discards data.
 */
export async function subscribeFeed(
  input: SubscribeInput,
  deps: FeedDeps = live,
): Promise<string | null> {
  const url = input.url.trim();
  const providedName = input.name.trim();
  if (!url && !providedName) return null;

  let title = providedName;
  let items: ParsedItems | null = null;
  let fetchFailed = false;

  if (url) {
    try {
      const parsed = parseFeed(await deps.relay.fetchFeedText(url));
      items = parsed.items;
      if (!title) title = parsed.title ?? '';
    } catch {
      fetchFailed = true;
    }
  }
  if (!title) title = url ? hostFrom(url) : 'Untitled feed';

  return await commitSubscription(deps, title, url, input.parent, items, fetchFailed);
}

/** Preview data fetched for a feed before subscribing. */
export interface FeedPreview {
  url: string;
  title: string;
  items: ParsedItem[];
  analysis: FeedAnalysis;
}

/** Outcome of previewing an input URL before subscribing. */
export type PreviewResult =
  | { kind: 'empty' }
  | { kind: 'preview'; preview: FeedPreview }
  | { kind: 'discovered'; candidates: DiscoveredFeed[] }
  | { kind: 'none-found' }
  | { kind: 'error' };

/**
 * Fetch and analyze a feed URL for previewing and configuring ingestion filters.
 * Falls back to discovery when the URL is a website rather than a direct feed.
 */
export async function previewFromInput(
  input: SubscribeInput,
  deps: FeedDeps = live,
): Promise<PreviewResult> {
  const url = input.url.trim();
  const name = input.name.trim();
  if (!url) return { kind: 'empty' };

  try {
    const parsed = parseFeed(await deps.relay.fetchFeedText(url));
    const title = name || parsed.title || hostFrom(url);
    return {
      kind: 'preview',
      preview: {
        url,
        title,
        items: parsed.items,
        analysis: analyzeFeed(parsed.items),
      },
    };
  } catch {
    // Not a direct feed; try site discovery.
  }

  try {
    const candidates = await deps.relay.discoverFeeds(url);
    return candidates.length > 0 ? { kind: 'discovered', candidates } : { kind: 'none-found' };
  } catch {
    return { kind: 'error' };
  }
}

export type PreviewUrlResult = { ok: true; preview: FeedPreview } | { ok: false; reason: string };

/** Fetch and analyze a specific feed URL (such as a discovered candidate). */
export async function previewFeedUrl(
  url: string,
  fallbackTitle?: string,
  deps: FeedDeps = live,
): Promise<PreviewUrlResult> {
  try {
    const parsed = parseFeed(await deps.relay.fetchFeedText(url));
    return {
      ok: true,
      preview: {
        url,
        title: parsed.title || fallbackTitle || hostFrom(url),
        items: parsed.items,
        analysis: analyzeFeed(parsed.items),
      },
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Could not fetch or parse feed';
    return { ok: false, reason };
  }
}

/** Subscribe to a feed that was already fetched in the preview step, applying filters. */
export async function subscribeFromPreview(
  preview: FeedPreview,
  name: string,
  parent: string | null,
  filters: FeedFilters,
  deps: FeedDeps = live,
): Promise<string | null> {
  const title = name.trim() || preview.title || hostFrom(preview.url);
  return await commitSubscription(deps, title, preview.url, parent, preview.items, false, filters);
}

/** Outcome of the smart add flow: subscribed directly, discovered feeds to choose from, or nothing. */
export type AddResult =
  | { kind: 'empty' }
  | { kind: 'subscribed'; feedId: string }
  | { kind: 'discovered'; candidates: DiscoveredFeed[] }
  | { kind: 'none-found' }
  | { kind: 'error' };

/**
 * Smart add. If the entered URL is itself a feed, subscribe directly. Otherwise
 * ask the relay to discover feeds published by that page and return them for the
 * user to choose from. Creates nothing in the discovery/none-found/error cases.
 */
export async function addFromInput(
  input: SubscribeInput,
  deps: FeedDeps = live,
): Promise<AddResult> {
  const url = input.url.trim();
  const name = input.name.trim();
  if (!url && !name) return { kind: 'empty' };

  // No URL: a manual title-only feed, as before.
  if (!url) {
    const feedId = await commitSubscription(deps, name, '', input.parent, null, false);
    return feedId ? { kind: 'subscribed', feedId } : { kind: 'error' };
  }

  // Try the URL as a feed first — a successful parse means subscribe directly.
  try {
    const parsed = parseFeed(await deps.relay.fetchFeedText(url));
    const title = name || parsed.title || hostFrom(url);
    const feedId = await commitSubscription(deps, title, url, input.parent, parsed.items, false);
    return feedId ? { kind: 'subscribed', feedId } : { kind: 'error' };
  } catch {
    // Not a feed (or the relay refused the page). Fall through to discovery.
  }

  try {
    const candidates = await deps.relay.discoverFeeds(url);
    return candidates.length > 0 ? { kind: 'discovered', candidates } : { kind: 'none-found' };
  } catch {
    // The site itself was unreachable (offline or genuinely broken).
    return { kind: 'error' };
  }
}

/**
 * Subscribe to one discovered feed. The feed document's own title wins; the
 * discovered title is the fallback used when the feed provides none or the
 * fetch fails, before finally falling back to the host.
 */
async function subscribeDiscovered(
  deps: FeedDeps,
  cand: DiscoveredFeed,
  parent: string | null,
): Promise<void> {
  try {
    const parsed = parseFeed(await deps.relay.fetchFeedText(cand.url));
    const title = parsed.title || cand.title || hostFrom(cand.url);
    await commitSubscription(deps, title, cand.url, parent, parsed.items, false);
  } catch {
    await commitSubscription(deps, cand.title || hostFrom(cand.url), cand.url, parent, null, true);
  }
}

/**
 * Add a batch of discovered feeds into one target folder. Each is fetched
 * through the ordinary subscribe path; per-feed failures don't block the rest.
 */
export async function addSelectedFeeds(
  candidates: DiscoveredFeed[],
  parent: string | null,
  deps: FeedDeps = live,
): Promise<void> {
  if (candidates.length === 0) return;
  await Promise.allSettled(candidates.map((c) => subscribeDiscovered(deps, c, parent)));
  const s = useStore.getState();
  s.say(`Added ${candidates.length} ${candidates.length === 1 ? 'feed' : 'feeds'}`);
}

export interface RefreshOptions {
  /** Manual refresh: fetch every feed regardless of age. Default false (auto). */
  force?: boolean;
}

/**
 * Refresh feeds, isolating per-feed failures so one never blocks others.
 * Automatic refresh (force:false) only fetches feeds never fetched or stale
 * beyond STALE_MS; manual refresh (force:true) fetches all.
 */
export async function refreshAll(
  { force = false }: RefreshOptions = {},
  deps: FeedDeps = live,
): Promise<void> {
  const s = useStore.getState();
  const feeds = (await repo.nodesAll()).filter((n) => n.type === 'feed');
  if (feeds.length === 0) return;

  const now = deps.now();
  const due = force
    ? feeds
    : feeds.filter((f) => f.fetchedAt == null || now - f.fetchedAt > STALE_MS);
  if (due.length === 0) {
    s.say('Up to date');
    return;
  }

  s.setRefreshing(true);
  const results = await Promise.allSettled(due.map((f) => refreshFeed(f.id, deps)));
  s.setRefreshing(false);

  const added = results.reduce((sum, r) => sum + (r.status === 'fulfilled' ? r.value : 0), 0);
  const failed = results.filter((r) => r.status === 'rejected').length;
  if (failed > 0) {
    s.say(`Refreshed with ${failed} feed${failed === 1 ? '' : 's'} failing · ${added} new`);
  } else {
    s.say(added > 0 ? `${added} new ${added === 1 ? 'entry' : 'entries'}` : 'Up to date');
  }
}
