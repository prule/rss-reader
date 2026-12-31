// @vitest-environment node
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import config from './vite.config';

afterEach(() => vi.unstubAllEnvs());

const configure = (command: 'build' | 'serve', relayUrl: string) => {
  vi.stubEnv('VITE_RELAY_URL', relayUrl);
  return () => config({ command, mode: 'production' });
};

describe('the relay address', () => {
  it.each(['', '  '])('must be set for a production build (%j)', (missing) => {
    expect(configure('build', missing)).toThrow(/VITE_RELAY_URL/);
  });

  it('lets a build through once it is set', () => {
    expect(configure('build', 'https://relay.example')).not.toThrow();
  });

  it('is not needed by the development server', () => {
    expect(configure('serve', '')).not.toThrow();
  });
});

describe('caching of deployed files', () => {
  /** The Cache-Control value for each path in Cloudflare Pages' _headers file. */
  const cacheControl = new Map(
    [
      ...readFileSync('public/_headers', 'utf8').matchAll(/^(\/\S*)\n\s+Cache-Control: (.+)$/gm),
    ].map(([, path, value]) => [path, value]),
  );

  it('keeps fingerprinted files for good', () => {
    expect(cacheControl.get('/assets/*')).toBe('public, max-age=31536000, immutable');
  });

  it.each(['/', '/index.html', '/sw.js'])('checks %s for a newer version', (path) => {
    expect(cacheControl.get(path)).toBe('no-cache');
  });
});
