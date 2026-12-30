# Tasks: Filter Noisy Feeds on Ingestion (B-20)

## 1. Feed Parsing & Domain Logic

- [x] 1.1 Extend `ParsedItem` and `parseFeed` (`src/lib/parseFeed.ts`) to extract deduplicated `categories` and normalized `mediaTypes` from RSS 2.0 and Atom 1.0 feeds; add unit tests in `src/lib/parseFeed.test.ts`.
- [x] 1.2 Add `FeedFilters` and `Entry` / `LibraryNode` / `Selection` types in `src/types.ts`.
- [x] 1.3 Create pure domain module `src/lib/feedFilters.ts` with `urlSectionOf`, `analyzeFeed`, `matchesFeedFilters`, `hasActiveFilters`, and `emptyFeedFilters`; add thorough unit tests in `src/lib/feedFilters.test.ts`.

## 2. Persistence, Schema Upgrade & Export/Import

- [x] 2.1 Bump `SCHEMA_VERSION` to `2` in `src/lib/db/db.ts` with filtered compound indexes and a forward-only `version(2).upgrade()` setting `filtered = 0` on existing rows; update `src/lib/db/rows.ts` to map `filtered` as a `0 | 1` flag.
- [x] 2.2 Update `src/lib/db/repository.ts`, `src/lib/dedupe.ts`, and `src/hooks/useLibrary.ts` so `mergeFeedItems` stores `categories`, `mediaTypes`, and `filtered`, normal views/counts exclude filtered entries, and `{ kind: 'filtered', feedId }` queries and counts filtered entries for a feed.
- [x] 2.3 Add repository and Dexie v1 -> v2 upgrade tests, and verify JSON export/import round-trip preserves feed `filters` and entry `categories`, `mediaTypes`, and `filtered` state in `src/lib/roundtrip.test.ts` and `src/lib/db/db.test.ts`.

## 3. Add Feed Preview & Filtered Entry View

- [x] 3.1 Add preview/filter orchestration in `src/lib/feeds.ts` (`previewFeed`, `subscribePreviewedFeed`, passing `feed.filters` in `refreshFeed`) and transient preview state in `src/store/store.ts` and `src/store/actions.ts`.
- [x] 3.2 Update `src/components/AddFeedDialog.tsx` and `src/styles/app.css` (using Industry tokens) to support "Preview & filter" with posting cadence, category/author/URL-section/media-type include/mute toggles, keyword inputs, and live match preview count.
- [x] 3.3 Update `src/components/EntryList.tsx` to show a feed-level Entries / Filtered toggle when a feed has filtered entries (or is in filtered view), keeping normal views and unread counts free of filtered items.

## 4. Tests & Verification

- [x] 4.1 Add component tests in `src/components/AddFeedDialog.test.tsx` and `src/components/EntryList.test.tsx` covering preview cadence/facets, live filter counts, subscribing with filters, and switching to the feed's Filtered view.
- [x] 4.2 Add Playwright Screenplay acceptance tests (`e2e/feed-filters.spec.ts`) covering previewing a noisy feed, applying include/mute filters, verifying filtered items are excluded from normal views/unread counts, and inspecting them in the feed's Filtered view across reload.
- [x] 4.3 Run `./run verify` and `sonar-check` and confirm all checks pass.
