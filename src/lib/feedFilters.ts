// Pure domain logic for analyzing a feed's recent items and evaluating
// per-feed ingestion filter rules. No framework, DOM, or database imports.
import type { FeedFilters } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

/** The subset of item fields inspected during analysis and filter matching. */
export interface FilterableItem {
  title: string;
  snippet: string;
  author: string;
  link: string | null;
  publishedAt: number | null;
  categories?: string[];
  mediaTypes?: string[];
}

export interface FacetCount {
  value: string;
  count: number;
}

export interface FeedCadence {
  /** Estimated items per week, or null when fewer than 2 items have publish dates. */
  itemsPerWeek: number | null;
  /** Human-readable posting rate label (e.g. "~4 / week"). */
  label: string;
}

export interface FeedAnalysis {
  itemCount: number;
  cadence: FeedCadence;
  categories: FacetCount[];
  authors: FacetCount[];
  urlSections: FacetCount[];
  mediaTypes: FacetCount[];
}

export function emptyFeedFilters(): FeedFilters {
  return {
    includeCategories: [],
    muteCategories: [],
    includeAuthors: [],
    muteAuthors: [],
    includeUrlSections: [],
    muteUrlSections: [],
    includeMediaTypes: [],
    muteMediaTypes: [],
    includeKeywords: [],
    muteKeywords: [],
  };
}

export function hasActiveFilters(filters: FeedFilters | undefined): boolean {
  if (!filters) return false;
  return (
    filters.includeCategories.length > 0 ||
    filters.muteCategories.length > 0 ||
    filters.includeAuthors.length > 0 ||
    filters.muteAuthors.length > 0 ||
    filters.includeUrlSections.length > 0 ||
    filters.muteUrlSections.length > 0 ||
    filters.includeMediaTypes.length > 0 ||
    filters.muteMediaTypes.length > 0 ||
    filters.includeKeywords.length > 0 ||
    filters.muteKeywords.length > 0
  );
}

/**
 * Parse a comma-separated keyword string into normalized, deduplicated terms.
 */
export function parseKeywordInput(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

/**
 * Extract the first meaningful URL path section from an item's link.
 * Requires at least two path segments so leaf article slugs (e.g. `/my-post`)
 * are not treated as sections, and skips purely numeric date segments (`/2026/`).
 */
export function urlSectionOf(link: string | null): string | null {
  if (!link) return null;
  try {
    const u = new URL(link);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    const segments = u.pathname.split('/').filter(Boolean);
    if (segments.length < 2) return null;
    // Inspect directory segments (all except the leaf).
    for (let i = 0; i < segments.length - 1; i++) {
      const seg = segments[i];
      if (/^\d+$/.test(seg)) continue;
      return `/${seg.toLowerCase()}`;
    }
    return null;
  } catch {
    return null;
  }
}

function estimateCadence(items: FilterableItem[]): FeedCadence {
  const dates = items
    .map((i) => i.publishedAt)
    .filter((t): t is number => typeof t === 'number' && Number.isFinite(t))
    .sort((a, b) => b - a);

  if (dates.length === 0) {
    return { itemsPerWeek: null, label: 'Unknown cadence' };
  }
  if (dates.length === 1) {
    return { itemsPerWeek: null, label: '1 dated item' };
  }

  const newest = dates[0];
  const oldest = dates.at(-1) ?? newest;
  const spanDays = Math.max((newest - oldest) / DAY_MS, 1);
  const perDay = dates.length / spanDays;
  const perWeek = perDay * 7;

  if (perDay >= 1.5) {
    return { itemsPerWeek: perWeek, label: `~${Math.round(perDay)} / day` };
  }
  if (perWeek >= 1) {
    const rounded = perWeek >= 10 ? Math.round(perWeek) : Number(perWeek.toFixed(1));
    return { itemsPerWeek: perWeek, label: `~${rounded} / week` };
  }
  const perMonth = Number((perDay * 30).toFixed(1));
  return { itemsPerWeek: perWeek, label: `~${perMonth} / month` };
}

function countFacets(values: string[]): FacetCount[] {
  const counts = new Map<string, { label: string; count: number }>();
  for (const raw of values) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    const existing = counts.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(key, { label: trimmed, count: 1 });
    }
  }
  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .map((entry) => ({ value: entry.label, count: entry.count }));
}

/**
 * Summarize a feed's recent items: posting cadence and the categories, authors,
 * URL sections, and media types discovered across those items.
 */
export function analyzeFeed(items: FilterableItem[]): FeedAnalysis {
  const categories: string[] = [];
  const authors: string[] = [];
  const urlSections: string[] = [];
  const mediaTypes: string[] = [];

  for (const item of items) {
    if (item.categories) categories.push(...item.categories);
    if (item.author.trim()) authors.push(item.author);
    const section = urlSectionOf(item.link);
    if (section) urlSections.push(section);
    if (item.mediaTypes) mediaTypes.push(...item.mediaTypes);
  }

  return {
    itemCount: items.length,
    cadence: estimateCadence(items),
    categories: countFacets(categories),
    authors: countFacets(authors),
    urlSections: countFacets(urlSections),
    mediaTypes: countFacets(mediaTypes),
  };
}

function toLowerSet(values: string[]): Set<string> {
  return new Set(values.map((v) => v.trim().toLowerCase()).filter(Boolean));
}

function anyInSet(itemValues: string[], target: Set<string>): boolean {
  if (target.size === 0) return false;
  return itemValues.some((v) => target.has(v.trim().toLowerCase()));
}

function containsAnyKeyword(haystack: string, keywords: string[]): boolean {
  if (keywords.length === 0) return false;
  return keywords.some((kw) => {
    const clean = kw.trim().toLowerCase();
    return clean.length > 0 && haystack.includes(clean);
  });
}

export type FacetState = 'off' | 'include' | 'mute';

export type FacetIncludeKey = keyof Pick<
  FeedFilters,
  'includeCategories' | 'includeAuthors' | 'includeUrlSections' | 'includeMediaTypes'
>;

export type FacetMuteKey = keyof Pick<
  FeedFilters,
  'muteCategories' | 'muteAuthors' | 'muteUrlSections' | 'muteMediaTypes'
>;

/** Current include/mute state of a facet value within a FeedFilters object. */
export function facetState(
  filters: FeedFilters,
  includeKey: FacetIncludeKey,
  muteKey: FacetMuteKey,
  value: string,
): FacetState {
  const lower = value.toLowerCase();
  if (filters[includeKey].some((v) => v.toLowerCase() === lower)) return 'include';
  if (filters[muteKey].some((v) => v.toLowerCase() === lower)) return 'mute';
  return 'off';
}

/** Cycle a facet value through off -> include -> mute -> off. */
export function cycleFacet(
  filters: FeedFilters,
  includeKey: FacetIncludeKey,
  muteKey: FacetMuteKey,
  value: string,
): FeedFilters {
  const lower = value.toLowerCase();
  const current = facetState(filters, includeKey, muteKey, value);
  const nextInclude = filters[includeKey].filter((v) => v.toLowerCase() !== lower);
  const nextMute = filters[muteKey].filter((v) => v.toLowerCase() !== lower);

  if (current === 'off') {
    nextInclude.push(value);
  } else if (current === 'include') {
    nextMute.push(value);
  }

  return { ...filters, [includeKey]: nextInclude, [muteKey]: nextMute };
}

interface NormalizedItem {
  categories: string[];
  mediaTypes: string[];
  author: string;
  section: string | null;
  haystack: string;
}

function normalizeItem(item: FilterableItem): NormalizedItem {
  const categories = item.categories ?? [];
  return {
    categories,
    mediaTypes: item.mediaTypes ?? [],
    author: item.author.trim().toLowerCase(),
    section: urlSectionOf(item.link),
    haystack: `${item.title} ${item.snippet} ${categories.join(' ')}`.toLowerCase(),
  };
}

function matchesAnyMute(item: NormalizedItem, filters: FeedFilters): boolean {
  if (anyInSet(item.categories, toLowerSet(filters.muteCategories))) return true;
  if (item.author && toLowerSet(filters.muteAuthors).has(item.author)) return true;
  if (item.section && toLowerSet(filters.muteUrlSections).has(item.section)) return true;
  if (anyInSet(item.mediaTypes, toLowerSet(filters.muteMediaTypes))) return true;
  return containsAnyKeyword(item.haystack, filters.muteKeywords);
}

function matchesSingleInclude(value: string | null, allowed: string[]): boolean {
  const set = toLowerSet(allowed);
  if (set.size === 0) return true;
  return Boolean(value && set.has(value));
}

function matchesMultiInclude(values: string[], allowed: string[]): boolean {
  const set = toLowerSet(allowed);
  if (set.size === 0) return true;
  return anyInSet(values, set);
}

function matchesAllIncludes(item: NormalizedItem, filters: FeedFilters): boolean {
  if (!matchesMultiInclude(item.categories, filters.includeCategories)) return false;
  if (!matchesSingleInclude(item.author || null, filters.includeAuthors)) return false;
  if (!matchesSingleInclude(item.section, filters.includeUrlSections)) return false;
  if (!matchesMultiInclude(item.mediaTypes, filters.includeMediaTypes)) return false;
  if (
    filters.includeKeywords.length > 0 &&
    !containsAnyKeyword(item.haystack, filters.includeKeywords)
  ) {
    return false;
  }
  return true;
}

/**
 * Evaluate whether an item passes a feed's ingestion filter rules.
 * Returns `true` when the item should appear normally, `false` when it should
 * be marked `filtered: true`.
 *
 * Mute rules always win over include rules. When an include list for a given
 * dimension is non-empty, the item must match at least one value in that list.
 */
export function matchesFeedFilters(
  item: FilterableItem,
  filters: FeedFilters | undefined,
): boolean {
  if (!hasActiveFilters(filters) || !filters) return true;
  const normalized = normalizeItem(item);
  if (matchesAnyMute(normalized, filters)) return false;
  return matchesAllIncludes(normalized, filters);
}
