# Design: Filter Noisy Feeds on Ingestion (B-20)

## Context

The reader parses RSS 2.0 and Atom 1.0 in `src/lib/parseFeed.ts`, stores nodes and entries in IndexedDB via Dexie (`src/lib/db/`), and renders the add-feed modal in `src/components/AddFeedDialog.tsx` and the entry list in `src/components/EntryList.tsx`.

Currently, `parseFeed` drops `<category>` and enclosure/media metadata, `AddFeedDialog` subscribes immediately without showing what a feed publishes, and `EntryRow` has no concept of a filtered entry.

## Goals / Non-Goals

- **Goals**:
  - Extract and persist categories/tags and normalized media/enclosure types for RSS 2.0 and Atom 1.0.
  - Provide a pure domain module (`src/lib/feedFilters.ts`) for URL-section extraction, cadence estimation, facet summarization, and include/mute matching.
  - Add a "Preview & filter" flow to `AddFeedDialog` without breaking direct "Subscribe" or site discovery flows.
  - Store filtered entries (`filtered: 1` in IndexedDB) rather than deleting them, exclude them from normal views and unread counts via indexed Dexie queries, and expose a per-feed Filtered view in `EntryList`.
  - Preserve filter rules and entry metadata across JSON export/import and Dexie v1 -> v2 upgrades.
- **Non-Goals**:
  - Editing rules after subscription or one-click muting from entries (B-21).
  - Regex or boolean query syntax for keywords (case-insensitive substring matching is sufficient and predictable).

## Decisions

### 1. Media type normalization

Enclosures and `media:content` elements carry MIME types such as `audio/mpeg`, `video/mp4`, or `image/jpeg`. Normalize common top-level MIME types to `'audio'`, `'video'`, or `'image'`; keep other MIME types (e.g. `application/pdf`) as normalized lowercase strings without parameters. Deduplicate per item.

### 2. URL section extraction

Extract the first non-numeric directory segment from an HTTP(S) item link when the path has at least two segments (e.g. `https://site.example/podcast/ep-12` -> `'/podcast'`). Single-segment leaf paths (e.g. `/my-post-slug`) and pure-digit date prefixes (`/2026/05/post`) return `null` so the facet list stays meaningful instead of listing every article slug.

### 3. Filter matching semantics

- **Mute takes precedence**: if any mute rule (category, author, URL section, media type, keyword) matches, the item is filtered out (`matchesFeedFilters` returns `false`).
- **Include narrows per dimension**: for each dimension that has one or more include values, the item must match at least one of those values. Dimensions with no include values impose no restriction.
- Matching is case-insensitive. Keywords match substrings in `title`, `snippet`, or `categories`.

### 4. Dexie schema v2 and indexed queries

Store `filtered` as a `0 | 1` `Flag` on `EntryRow` (matching `read` and `marked`). Add compound indexes:

- `filtered`, `[filtered+read]` for `countAll()` and `countUnread()`
- `[filtered+publishedAt]`, `[filtered+read+publishedAt]` for All Entries and Unread paging
- `[feedId+filtered]`, `[feedId+filtered+publishedAt]` for per-feed normal (`filtered = 0`) and filtered (`filtered = 1`) counts and paging

The forward-only `version(2).upgrade()` stamps `filtered: 0` on existing rows. `Selection` gains `{ kind: 'filtered'; feedId: string }`.

### 5. Add Feed UX

Keep the primary **Subscribe** button for direct subscription (preserving existing journeys) and add a **Preview & filter** button beside it. Preview fetches and parses the feed (or falls back to discovery if a site URL was entered; discovered feeds also offer a Preview action) and opens the `preview` phase showing cadence, facet chips (clicking cycles `Off -> Include -> Mute`, with clear visual state and `aria-label`), keyword inputs, live match count, and **Subscribe**.
