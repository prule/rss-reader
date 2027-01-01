// Client-side access to the feed relay. In dev the Vite server proxies
// `/relay` to a locally-run worker; in production VITE_RELAY_URL points at the
// deployed Worker origin. Everything else in the app talks to feeds only
// through here.

const RELAY_BASE: string = import.meta.env.VITE_RELAY_URL || '/relay';

export class FeedFetchError extends Error {
  constructor(
    message: string,
    readonly kind: 'unreachable' | 'upstream-error' | 'relay-error',
  ) {
    super(message);
    this.name = 'FeedFetchError';
  }
}

/** A feed advertised by a page, as returned by the relay's discovery mode. */
export interface DiscoveredFeed {
  url: string;
  type: 'rss' | 'atom' | 'json';
  title: string;
}

/** What the app needs from the relay. Passed in, so tests need no network. */
export interface Relay {
  discoverFeeds: (pageUrl: string) => Promise<DiscoveredFeed[]>;
  fetchFeedText: (feedUrl: string) => Promise<string>;
}

/** The relay only fetches https, so upgrade an http address and complete one typed without a scheme. */
function toHttps(address: string): string {
  const url = address.trim().replace(/^http:\/\//i, 'https://');
  return /^[a-z][a-z\d+.-]*:\/\//i.test(url) ? url : `https://${url}`;
}

/** Send one request to the relay. Any failure is thrown as a FeedFetchError. */
async function request(mode: 'discover' | 'url', target: string): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${RELAY_BASE}?${mode}=${encodeURIComponent(toHttps(target))}`);
  } catch {
    throw new FeedFetchError('Could not reach the relay', 'relay-error');
  }
  if (res.ok) return res;

  const body = (await res.json().catch(() => null)) as { kind?: string; error?: string } | null;
  const kind =
    body?.kind === 'unreachable' || body?.kind === 'upstream-error' ? body.kind : 'relay-error';
  throw new FeedFetchError(body?.error ?? `Relay responded ${res.status}`, kind);
}

/**
 * Ask the relay which feeds a page advertises. Returns the discovered feeds
 * (possibly empty); throws FeedFetchError when the page can't be reached.
 */
export async function discoverFeeds(pageUrl: string): Promise<DiscoveredFeed[]> {
  const res = await request('discover', pageUrl);
  const body = (await res.json()) as { feeds?: DiscoveredFeed[] };
  return Array.isArray(body.feeds) ? body.feeds : [];
}

/** Fetch a feed document's raw text via the relay. Throws FeedFetchError. */
export async function fetchFeedText(feedUrl: string): Promise<string> {
  const res = await request('url', feedUrl);
  return res.text();
}
