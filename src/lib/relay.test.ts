import { afterEach, describe, expect, it, vi } from 'vitest';
import { discoverFeeds, fetchFeedText } from './relay';

/** Answer the next request with `respond`, and record the URL it was sent to. */
function network(respond: () => Promise<Response>) {
  const fetch = vi.fn<(url: string) => Promise<Response>>(respond);
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

const json = (status: number, body: unknown) => async () =>
  new Response(JSON.stringify(body), { status });

afterEach(() => vi.unstubAllGlobals());

describe('fetchFeedText', () => {
  it('returns the document the relay fetched', async () => {
    const fetch = network(async () => new Response('<rss/>'));
    expect(await fetchFeedText('https://x.example/feed?a=1&b=2')).toBe('<rss/>');
    expect(fetch).toHaveBeenCalledWith('/relay?url=https%3A%2F%2Fx.example%2Ffeed%3Fa%3D1%26b%3D2');
  });
});

describe('discoverFeeds', () => {
  it('returns the feeds the page advertises', async () => {
    const feeds = [{ url: 'https://x.example/feed', type: 'rss', title: 'X' }];
    const fetch = network(json(200, { feeds }));
    expect(await discoverFeeds('https://x.example')).toEqual(feeds);
    expect(fetch).toHaveBeenCalledWith('/relay?discover=https%3A%2F%2Fx.example');
  });

  it('returns none when the reply lists none', async () => {
    network(json(200, {}));
    expect(await discoverFeeds('https://x.example')).toEqual([]);
  });
});

describe.each([
  ['fetchFeedText', fetchFeedText],
  ['discoverFeeds', discoverFeeds],
])('%s address', (_name, request) => {
  it.each([
    ['http://x.example/feed', 'https://x.example/feed'],
    ['HTTP://x.example/feed', 'https://x.example/feed'],
    [' x.example/feed?to=http://y.example ', 'https://x.example/feed?to=http://y.example'],
    ['x.example:8443/feed', 'https://x.example:8443/feed'],
    ['https://x.example/feed', 'https://x.example/feed'],
    ['ftp://x.example/feed', 'ftp://x.example/feed'],
  ])('asks the relay for %s as %s', async (address, asked) => {
    const fetch = network(json(200, {}));
    await request(address);
    const sent = new URL(fetch.mock.calls[0]?.[0] ?? '', 'https://app.example');
    expect([...sent.searchParams.values()]).toEqual([asked]);
  });
});

describe.each([
  ['fetchFeedText', fetchFeedText],
  ['discoverFeeds', discoverFeeds],
])('%s failures', (_name, request) => {
  it('reports a relay that cannot be reached', async () => {
    network(async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(request('https://x.example')).rejects.toMatchObject({
      name: 'FeedFetchError',
      message: 'Could not reach the relay',
      kind: 'relay-error',
    });
  });

  it.each(['unreachable', 'upstream-error'])('passes on the reason "%s"', async (kind) => {
    network(json(502, { kind, error: 'why' }));
    await expect(request('https://x.example')).rejects.toMatchObject({ kind, message: 'why' });
  });

  it('treats any other reason as a relay error', async () => {
    network(json(429, { kind: 'rate-limited' }));
    await expect(request('https://x.example')).rejects.toMatchObject({
      kind: 'relay-error',
      message: 'Relay responded 429',
    });
  });

  it.each(['not json', 'null'])('copes with the error body %s', async (body) => {
    network(async () => new Response(body, { status: 500 }));
    await expect(request('https://x.example')).rejects.toMatchObject({
      name: 'FeedFetchError',
      kind: 'relay-error',
      message: 'Relay responded 500',
    });
  });
});
