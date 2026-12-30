# Proposal: Filter Noisy Feeds on Ingestion (B-20)

## Why

Feeds frequently mix wanted topics with noise such as podcasts, sponsored posts, or unrelated beats. Subscribing without a way to inspect a feed's volume and filter out unwanted items floods the reader's library and causes unread-count bankruptcy. Letting readers preview a feed's activity and configure include/mute rules before subscribing keeps noisy feeds manageable from the first fetch.

## What Changes

- **Feed parsing**: Preserve item categories/tags (`<category>`, `<dc:subject>`, Atom `<category term/label>`) and media/enclosure types (`<enclosure type>`, `<media:content>`, Atom `<link rel="enclosure">`) in parsed items and stored entries.
- **Feed preview and filter configuration in Add Feed**: Add a preview step in the Add Feed dialog that fetches the feed, summarizes its posting cadence, and lists the categories, authors, URL sections, and media types found in recent items, alongside include/mute keyword inputs. Choosing include or mute rules updates a live count of how many recent items match vs. are filtered out.
- **Ingestion filtering**: Persist chosen filter rules on the feed node and apply them whenever items are merged (at initial subscribe and on subsequent refreshes). Filtered entries are stored with `filtered: true` rather than deleted, and are excluded from All Entries, Unread, folder views, normal feed views, and unread counts.
- **Per-feed filtered view**: When a feed has filtered entries, the entry list header offers a toggle between normal entries and that feed's filtered entries so readers can still inspect, read, or bookmark filtered items.

## Offline Behavior and Local Persistence

- **Offline behavior**: Once subscribed, filter rules and stored entries (both normal and filtered) live entirely in IndexedDB. Viewing normal or filtered entries, opening articles, toggling read/bookmark state, and exporting/importing work fully offline. Previewing a new feed requires fetching the feed via the relay (same as subscribing); if offline, the preview reports that the feed could not be reached without modifying the library.
- **Data shape changes**:
  - `LibraryNode` (feeds only): optional `filters?: FeedFilters` holding include/mute arrays for categories, authors, URL sections, media types, and keywords.
  - `Entry`: optional `categories?: string[]`, `mediaTypes?: string[]`, and `filtered?: boolean` (stored as `0 | 1` flag in `EntryRow` for IndexedDB indexing).
- **Dexie schema version and upgrade path**: Bump `SCHEMA_VERSION` from `1` to `2`. Add indexes `filtered`, `[filtered+read]`, `[filtered+publishedAt]`, `[filtered+read+publishedAt]`, `[feedId+filtered]`, and `[feedId+filtered+publishedAt]` on `entries`. Provide a forward-only `version(2).upgrade()` migration that sets `filtered = 0` on all existing entries in place without altering read/bookmark state or nodes.

## Out of Scope

- Creating or editing filter rules from an existing entry in the list or article pane (B-21).
- Cross-feed saved filter views (B-23).
