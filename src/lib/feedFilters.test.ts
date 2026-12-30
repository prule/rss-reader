import { describe, expect, it } from 'vitest';
import {
  analyzeFeed,
  emptyFeedFilters,
  hasActiveFilters,
  matchesFeedFilters,
  parseKeywordInput,
  urlSectionOf,
  type FilterableItem,
} from './feedFilters';

const DAY = 24 * 60 * 60 * 1000;

function makeItem(patch: Partial<FilterableItem> = {}): FilterableItem {
  return {
    title: 'Default title',
    snippet: 'Default snippet',
    author: 'Alice',
    link: 'https://news.example/tech/story-1',
    publishedAt: 1_700_000_000_000,
    categories: ['Tech'],
    mediaTypes: [],
    ...patch,
  };
}

describe('urlSectionOf', () => {
  it('extracts the first non-numeric directory segment when at least two segments exist', () => {
    expect(urlSectionOf('https://news.example/podcast/ep-1')).toBe('/podcast');
    expect(urlSectionOf('https://news.example/Tech/AI/story-1')).toBe('/tech');
    expect(urlSectionOf('https://news.example/2026/05/opinion/story-1')).toBe('/opinion');
  });

  it('returns null for leaf-only paths, date-only directories, or non-http links', () => {
    expect(urlSectionOf('https://news.example/single-slug')).toBeNull();
    expect(urlSectionOf('https://news.example/2026/05/story-1')).toBeNull();
    expect(urlSectionOf('https://news.example/')).toBeNull();
    expect(urlSectionOf('javascript:alert(1)')).toBeNull();
    expect(urlSectionOf(null)).toBeNull();
  });
});

describe('parseKeywordInput', () => {
  it('splits comma-separated keywords, trims whitespace, and deduplicates case-insensitively', () => {
    expect(parseKeywordInput('  rust, Security , RUST, , ai  ')).toEqual([
      'rust',
      'Security',
      'ai',
    ]);
    expect(parseKeywordInput('   ')).toEqual([]);
  });
});

describe('analyzeFeed', () => {
  it('summarizes posting cadence and facets sorted by frequency', () => {
    const t0 = 1_700_000_000_000;
    const items: FilterableItem[] = [
      makeItem({
        publishedAt: t0,
        author: 'Alice',
        link: 'https://site.example/tech/a',
        categories: ['Tech', 'AI'],
      }),
      makeItem({
        publishedAt: t0 - 2 * DAY,
        author: 'Bob',
        link: 'https://site.example/podcast/b',
        categories: ['Podcast', 'Tech'],
        mediaTypes: ['audio'],
      }),
      makeItem({
        publishedAt: t0 - 4 * DAY,
        author: 'Alice',
        link: 'https://site.example/tech/c',
        categories: ['Tech'],
      }),
      makeItem({
        publishedAt: t0 - 6 * DAY,
        author: 'Alice',
        link: 'https://site.example/sponsored/d',
        categories: ['Sponsored'],
      }),
    ];

    const analysis = analyzeFeed(items);
    expect(analysis.itemCount).toBe(4);
    expect(analysis.cadence.itemsPerWeek).toBeCloseTo((4 / 6) * 7, 2);
    expect(analysis.cadence.label).toBe('~4.7 / week');
    expect(analysis.categories).toEqual([
      { value: 'Tech', count: 3 },
      { value: 'AI', count: 1 },
      { value: 'Podcast', count: 1 },
      { value: 'Sponsored', count: 1 },
    ]);
    expect(analysis.authors).toEqual([
      { value: 'Alice', count: 3 },
      { value: 'Bob', count: 1 },
    ]);
    expect(analysis.urlSections).toEqual([
      { value: '/tech', count: 2 },
      { value: '/podcast', count: 1 },
      { value: '/sponsored', count: 1 },
    ]);
    expect(analysis.mediaTypes).toEqual([{ value: 'audio', count: 1 }]);
  });

  it('handles high daily cadence, slow monthly cadence, single item, and undated feeds', () => {
    const t0 = 1_700_000_000_000;
    expect(
      analyzeFeed([
        makeItem({ publishedAt: t0 }),
        makeItem({ publishedAt: t0 - 1000 }),
        makeItem({ publishedAt: t0 - 2000 }),
      ]).cadence.label,
    ).toBe('~3 / day');

    expect(
      analyzeFeed([makeItem({ publishedAt: t0 }), makeItem({ publishedAt: t0 - 60 * DAY })]).cadence
        .label,
    ).toBe('~1 / month');

    expect(analyzeFeed([makeItem({ publishedAt: t0 })]).cadence.label).toBe('1 dated item');
    expect(analyzeFeed([makeItem({ publishedAt: null })]).cadence.label).toBe('Unknown cadence');
  });
});

describe('matchesFeedFilters', () => {
  it('passes all items when filters are undefined or empty', () => {
    const item = makeItem();
    expect(hasActiveFilters(undefined)).toBe(false);
    expect(hasActiveFilters(emptyFeedFilters())).toBe(false);
    expect(matchesFeedFilters(item, undefined)).toBe(true);
    expect(matchesFeedFilters(item, emptyFeedFilters())).toBe(true);
  });

  it('mutes items matching any mute category, author, URL section, media type, or keyword', () => {
    const podcast = makeItem({
      title: 'Sponsored Episode 5',
      author: 'Bob',
      link: 'https://site.example/podcast/ep-5',
      categories: ['Podcast'],
      mediaTypes: ['audio'],
    });

    expect(
      matchesFeedFilters(podcast, { ...emptyFeedFilters(), muteCategories: ['podcast'] }),
    ).toBe(false);
    expect(matchesFeedFilters(podcast, { ...emptyFeedFilters(), muteAuthors: ['bob'] })).toBe(
      false,
    );
    expect(
      matchesFeedFilters(podcast, { ...emptyFeedFilters(), muteUrlSections: ['/podcast'] }),
    ).toBe(false);
    expect(matchesFeedFilters(podcast, { ...emptyFeedFilters(), muteMediaTypes: ['audio'] })).toBe(
      false,
    );
    expect(
      matchesFeedFilters(podcast, { ...emptyFeedFilters(), muteKeywords: ['sponsored'] }),
    ).toBe(false);
  });

  it('requires items to match each non-empty include dimension', () => {
    const filters = {
      ...emptyFeedFilters(),
      includeCategories: ['Tech'],
      includeAuthors: ['Alice'],
      includeUrlSections: ['/tech'],
      includeKeywords: ['rust'],
    };

    expect(
      matchesFeedFilters(
        makeItem({
          title: 'Rust in production',
          author: 'Alice',
          link: 'https://site.example/tech/rust',
          categories: ['Tech'],
        }),
        filters,
      ),
    ).toBe(true);

    // Wrong author fails.
    expect(
      matchesFeedFilters(
        makeItem({
          title: 'Rust in production',
          author: 'Bob',
          link: 'https://site.example/tech/rust',
          categories: ['Tech'],
        }),
        filters,
      ),
    ).toBe(false);

    // Missing keyword fails.
    expect(
      matchesFeedFilters(
        makeItem({
          title: 'Go in production',
          author: 'Alice',
          link: 'https://site.example/tech/go',
          categories: ['Tech'],
        }),
        filters,
      ),
    ).toBe(false);
  });

  it('lets mute rules take precedence over include rules', () => {
    const filters = {
      ...emptyFeedFilters(),
      includeCategories: ['Tech'],
      muteKeywords: ['sponsored'],
    };
    expect(
      matchesFeedFilters(
        makeItem({ title: 'Sponsored: Tech tool', categories: ['Tech'] }),
        filters,
      ),
    ).toBe(false);
  });
});
