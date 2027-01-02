# Subsystems

Built once and shared. Use these instead of writing another; if you add one, add its line here.

## App (`src/`)

| What                        | Entry point                                     | Use                                                                                              |
| --------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Stored library              | `lib/db/repository.ts`                          | The only way to read or write IndexedDB. Nothing else imports Dexie outside `lib/db/` (ADR 0001) |
| Live reads in components    | `hooks/useLibrary.ts`                           | `useNodes`, `useCounts`, `useEntry` and others re-render when the data changes                   |
| Pages of entries            | `entriesFor` in the repository                  | Pass the returned `next` cursor back for the next page. In a component, use `useEntryPages`      |
| Failed writes               | `write` in `store/actions.ts`                   | Wrap a repository write. It tells the reader when a save fails, and returns `{ ok }`             |
| Short messages              | `say` in `store/store.ts`                       | Shows a message in the status bar for a few seconds                                              |
| Requests to the relay       | `lib/relay.ts`                                  | `fetchFeedText` and `discoverFeeds`. Every failure is a `FeedFetchError` with a `kind`           |
| Adding and refreshing feeds | `lib/feeds.ts`                                  | Fetches, parses, filters and stores. Pass `FeedDeps` in tests to replace the relay and the clock |
| Untrusted feed content      | `sanitizeHtml` and `httpUrl`, `lib/sanitize.ts` | All HTML from a feed goes through the first before display, and every link through the second    |
| Imported files              | `readImport` in `lib/importers.ts`              | Checks a whole JSON or CSV file. Returns its library, or the reason to show the reader           |
| Asking before a loss        | `components/ConfirmDialog.tsx`                  | For anything that can't be undone. Say what will go as its children                              |
| New IDs                     | `makeId` in `lib/id.ts`                         | Takes a prefix and the current time                                                              |
| Feedback to the developer   | `sendFeedback` in `lib/feedback.ts`             | The only request the app makes to anything but the relay                                         |

## Relay (`relay/worker.ts`)

| What                  | Entry point      | Use                                                                                         |
| --------------------- | ---------------- | ------------------------------------------------------------------------------------------- |
| Which URLs it fetches | `validateTarget` | Refuses anything but public `https`. Runs again on every redirect, through `followAndFetch` |
| Response size         | `readCapped`     | Stops reading at `MAX_BYTES`                                                                |

## Not built yet

Requests to and from the relay have no timeout: B-14 in [`BACKLOG.md`](../BACKLOG.md) adds it. There are no retries. There are no idempotency keys, sagas or outbox, because the relay stores nothing.
