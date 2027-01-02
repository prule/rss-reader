# RSS Reader — Backlog

> Living document, outcome based. Each item is one PR. Work top to bottom.
> An item says **who** gets **what outcome** and **how we will know**. It does not say how to build it:
> the builder chooses the design, guided by the rules that [`AGENTS.md`](AGENTS.md) loads.
> When you start an item, set it to **In progress**; when it is finished, set it to **Done** and note the PR.
>
> Item ids (B-n) are never renumbered or reused. The order of this file, not the number, is the order
> of work.

## Status

| #    | Outcome                                                       | Status      | PR          |
| ---- | ------------------------------------------------------------- | ----------- | ----------- |
| B-1  | Deleting a feed never loses entries by accident               | Done        | #34         |
| B-2  | Importing a file never wipes the library by accident          | In progress |             |
| B-13 | Known vulnerabilities and broken journeys cannot reach `main` | Done        | #23         |
| B-14 | A slow or malformed reply never leaves the reader stuck       | To do       |             |
| B-15 | One failing part does not blank the app                       | To do       |             |
| B-3  | The README and specs describe the app as it is                | To do       |             |
| B-4  | Every feed that discovery offers can be read                  | To do       |             |
| B-25 | Every screen is readable and well structured                  | Done        | #24         |
| B-5  | The reader is usable on a phone                               | Done        | #26         |
| B-16 | The reader works by keyboard and with assistive technology    | To do       |             |
| B-6  | Feeds move to and from other readers with OPML                | To do       |             |
| B-7  | Search finds any stored entry                                 | To do       |             |
| B-8  | Unread can be viewed for one folder or feed                   | To do       |             |
| B-9  | A broken feed is visible, with the reason                     | To do       |             |
| B-17 | The reader knows when they are offline                        | To do       |             |
| B-10 | The library does not grow forever                             | To do       |             |
| B-20 | A reader can filter noisy feeds on the way in                 | Done        | #8          |
| B-21 | A reader can mute or highlight entries in one click           | To do       |             |
| B-22 | Duplicate stories across feeds appear once                    | To do       |             |
| B-23 | A reader can browse a topic across all feeds                  | To do       |             |
| B-24 | Noisy feeds can be skimmed without unread-count guilt         | To do       |             |
| B-11 | Deploying is one documented command                           | To do       |             |
| B-18 | A maintainer can see why the relay failed                     | To do       |             |
| B-19 | Deliberate deviations from the rules are recorded             | To do       |             |
| B-12 | The repo meets the engineering rules                          | Done        | #9–#15, #20 |

## How to write an item

- **Outcome**: the change in the world, from the point of view of who gets it, such as the reader.
- **Why now**: why it is at this point in the order.
- **We know it's done when**: observable checks. Each one needs a test at the layer that decides it.
- **Not in this item**: scope the builder must not pull in.
- **Depends on**: items that must be Done first.

## Items

### B-1 Deleting a feed never loses entries by accident

- **Outcome**: a reader who deletes a feed by mistake keeps its entries and bookmarks.
- **Why now**: delete is one click on a hover button, and removes the feed's entries, bookmarked ones included, with no confirmation or undo.
- **We know it's done when**: one mistaken click on Delete cannot permanently remove entries; the reader is told when bookmarks are affected; a deliberate delete still works.
- **Not in this item**: keeping bookmarks from a feed the reader meant to delete.

### B-2 Importing a file never wipes the library by accident

- **Outcome**: a reader knows an import replaces their library before it happens, and can back out.
- **Why now**: the same data loss as B-1; choosing a file replaces everything at once, and only checks that the file holds two lists.
- **We know it's done when**: choosing a file changes nothing until the reader agrees; backing out leaves the library as it was; agreeing imports as it does today; a file whose feeds or entries are not valid is refused, with the reason, and changes nothing.
- **Not in this item**: merging an import into the library (B-6 does this for OPML).

### B-13 Known vulnerabilities and broken journeys cannot reach `main`

- **Outcome**: a maintainer finds out about a vulnerable dependency or a broken journey before it is merged.
- **Why now**: `pnpm audit` reports 4 critical and 25 high findings, all in development tools, and CI runs neither the audit nor the e2e tests.
- **We know it's done when**: `pnpm audit --audit-level high` passes; CI fails on a new high or critical finding, and on a failing e2e test.

### B-14 A slow or malformed reply never leaves the reader stuck

- **Outcome**: a reader can always add and refresh feeds, whatever one site or the relay sends back.
- **Why now**: neither the app nor the relay limits how long a fetch may take, so one feed that never answers can leave a refresh running; replies from the relay are used without being checked.
- **We know it's done when**: a feed that never answers fails after a set time and the other feeds still refresh; a relay reply of the wrong shape is reported as an error and stores nothing.
- **Not in this item**: showing the failure in the sidebar (B-9).

### B-15 One failing part does not blank the app

- **Outcome**: a reader can keep using the rest of the app when one part fails to display.
- **Why now**: there is no error boundary, so one rendering error empties the whole screen.
- **We know it's done when**: an error in the sidebar, the entry list or the article leaves the other two working, and the failed part says so and can be retried.

### B-3 The README and specs describe the app as it is

- **Outcome**: anyone working on the app can trust its documents.
- **Why now**: B-4 changes discovery, which the main specs do not mention yet.
- **We know it's done when**: `discover-feeds-from-site` is archived and its requirements are in `openspec/specs/`; the README says the library is in IndexedDB, not `localStorage`, and matches ADR 0001.

### B-4 Every feed that discovery offers can be read

- **Outcome**: a reader who picks a discovered feed gets its entries.
- **Why now**: discovery offers JSON feeds, but the app only parses RSS and Atom, so choosing one adds an empty feed.
- **We know it's done when**: every type of feed that discovery offers gives entries when added. Either reading JSON feeds or no longer offering them meets this.
- **Depends on**: B-3.

### B-25 Every screen is readable and well structured

- **Outcome**: a reader with low vision can read all the text, and a screen reader can find its way around each screen.
- **Why now**: split from B-16, because it does not depend on the phone layout.
- **We know it's done when**: every e2e journey ends with an axe check that fails on any violation, and so does each dialog a journey opens.
- **Not in this item**: working the app by keyboard, dialog focus, a skip link and reduced motion, which are B-16.

### B-5 The reader is usable on a phone

- **Outcome**: a reader can browse feeds, pick an entry and read it on a phone.
- **Why now**: the app is installable, but the sidebar and entry list are a fixed 588px wide together, which leaves no room for the article.
- **We know it's done when**: at 375px wide, the reader can go from feeds to entries to an article and back with no sideways scrolling; actions that need hover, such as rename and delete, work by touch; the desktop layout is unchanged.
- **Not in this item**: swipe gestures; reorganising the tree by touch.

### B-16 The reader works by keyboard and with assistive technology

- **Outcome**: a reader who does not use a mouse can do everything the app offers.
- **Why now**: sidebar and entry rows cannot be reached with Tab; J/K covers entries but not feeds. It follows B-5 because both change the same rows.
- **We know it's done when**: every action except drag and drop works by keyboard alone, and moving a feed has a keyboard alternative; dialogs keep focus inside, close on `Escape` and return focus; there is a skip link; reduced motion is honoured.
- **Depends on**: B-5.

### B-6 Feeds move to and from other readers with OPML

- **Outcome**: a reader can bring their subscriptions from another reader, and take them to one.
- **Why now**: OPML is the standard format, and only this app's own JSON and CSV work today.
- **We know it's done when**: importing OPML adds its feeds and folders and keeps everything already stored; feeds already subscribed to are not duplicated; an exported file imports back with the same feeds and folders; a file that is not valid OPML changes nothing and says so.
- **Not in this item**: entries, read state or bookmarks, which stay with JSON and CSV.

### B-7 Search finds any stored entry

- **Outcome**: a reader can find something they remember reading, bookmarked or not.
- **Why now**: search only covers bookmarks, and only their titles, snippets and tags.
- **We know it's done when**: a word that appears only in an entry's body finds that entry, bookmarked or not; it works offline; results appear promptly in a library of thousands of entries.
- **Not in this item**: saved searches; ranking by relevance.

### B-8 Unread can be viewed for one folder or feed

- **Outcome**: a reader can catch up on one topic without seeing what they have read.
- **Why now**: Unread is a single list across every feed.
- **We know it's done when**: a selected folder or feed can show only its unread entries, with a matching count; J/K and "Mark all read" act on that list only.

### B-9 A broken feed is visible, with the reason

- **Outcome**: a reader can see which feed stopped updating, and why.
- **Why now**: a failed refresh only shows a count of failures in a brief message.
- **We know it's done when**: a failing feed is marked in the sidebar, still marked after a reload; the reader can see the reason and when it last worked, and retry that feed alone; the mark clears when a fetch succeeds; adding a feed whose entries cannot be saved reports a storage problem, not a missing feed.

### B-17 The reader knows when they are offline

- **Outcome**: a reader can tell "no connection" from "nothing new".
- **Why now**: only a failed refresh hints at it today. It follows B-9, which shows feed failures.
- **We know it's done when**: the app shows when it is offline and stops showing it when the connection returns; being offline does not mark every feed as broken.
- **Depends on**: B-9.

### B-10 The library does not grow forever

- **Outcome**: a long-time reader's library stays a sensible size without upkeep.
- **Why now**: every entry is kept forever.
- **We know it's done when**: old read entries are removed automatically; bookmarked and unread entries are never removed; a removed entry that is still in its feed does not come back as unread.
- **Not in this item**: a different limit for each feed.

### B-20 A reader can filter noisy feeds on the way in

- **Outcome**: when subscribing to a feed, a reader can see how active it is and filter it by its categories, authors, URL sections, media type or keywords before it floods their library.
- **Why now**: feeds often mix wanted topics with noise (podcasts, sponsored posts, other beats); stopping noise at subscribe time prevents unread-count bankruptcy.
- **We know it's done when**: feed parsing keeps categories/tags and media/enclosure types; previewing a feed in Add Feed shows its posting cadence and the categories, authors and URL sections found in recent items; choosing include/mute filters previews how many recent items match and applies those rules to incoming entries; filtered items are not deleted and can still be viewed in a filtered view for that feed.
- **Not in this item**: creating rules from an existing entry (B-21); cross-feed saved views (B-23).

### B-21 A reader can mute or highlight entries in one click

- **Outcome**: when an unwanted or especially relevant entry appears, a reader can refine a feed's filters right from that entry and undo if they over-filter.
- **Why now**: readers discover new noise patterns over time; hiding rules in a settings screen means they never get updated.
- **We know it's done when**: from any entry, the reader can create a per-feed rule on its category, author or title keyword in one action (mute, auto-mark read or highlight); the rule takes effect immediately with a count of affected entries and an undo option; existing rules for a feed can be viewed, edited and removed, and are included in library export/import.
- **Depends on**: B-20.

### B-22 Duplicate stories across feeds appear once

- **Outcome**: a reader following several feeds that cover the same story sees it once instead of reading or dismissing it several times.
- **Why now**: tech and news feeds frequently link to the same announcement within hours of each other.
- **We know it's done when**: entries sharing the same canonical link (or near-identical title within a short window) are grouped into one row showing which feeds covered it; marking the group read marks its grouped entries read; the reader can still open any individual feed's version.
- **Not in this item**: server-side clustering or semantic AI matching.

### B-23 A reader can browse a topic across all feeds

- **Outcome**: a reader can open a saved view that collects matching entries across every feed, regardless of folder.
- **Why now**: builds on the filter rules from B-20/B-21 and search from B-7 so readers can follow a topic without reorganising their folder tree.
- **We know it's done when**: a reader can save a filter (categories, keywords, authors or word-count range) as a named view in the sidebar; opening it shows matching entries across all feeds with an accurate unread count; it updates automatically as new entries arrive and is included in library export/import.
- **Depends on**: B-7, B-20.

### B-24 Noisy feeds can be skimmed without unread-count guilt

- **Outcome**: a reader can mark high-volume feeds as low-priority so older unread items fade out on their own while must-read feeds stay until read.
- **Why now**: extends B-10's automatic cleanup so readers can follow high-volume news or link feeds without accumulating hundreds of stale unreads.
- **We know it's done when**: each feed can be set to must-read (default) or skim with an expiry window; unread items in a skim feed older than its window are automatically marked read without touching bookmarks or must-read feeds.
- **Depends on**: B-10.

### B-11 Deploying is one documented command

- **Outcome**: a maintainer can deploy without remembering the steps.
- **Why now**: proposed in `openspec/changes/add-deploy-scripts` and not started.
- **We know it's done when**: every task in that change is ticked and it is archived.

### B-18 A maintainer can see why the relay failed

- **Outcome**: a maintainer can find out why the relay refused or failed a request.
- **Why now**: the relay logs nothing.
- **We know it's done when**: each refused or failed request writes one structured log line with the reason; no log line holds an IP address or a full feed URL, since those show what someone reads.

### B-19 Deliberate deviations from the rules are recorded

- **Outcome**: anyone working on the app can tell a decision from an oversight.
- **Why now**: only the move to IndexedDB has an ADR.
- **We know it's done when**: an ADR covers each of these, or the app follows the rule instead: the relay as a public, server-side endpoint; no React Router, Tailwind, shadcn/ui or react-hook-form; no retry, backoff or circuit breaker on feed fetches.

### B-12 The repo meets the engineering rules

- **Outcome**: a maintainer gets the same commands and checks here as in every other repo.
- **Why now**: last because readers do not see most of it.
- **We know it's done when**: nothing is left under "Not yet aligned with the rules" in [`AGENTS.md`](AGENTS.md), the [Renovate setup PR](https://github.com/prule/rss-reader/pull/3) is merged or closed, and these audit findings are closed:
  - **Checks**: `./run verify` runs before a push; the pre-commit hook handles file names with spaces; every lint rule is an error or off; `e2e/`, the relay's tests and `playwright.config.ts` are type-checked; CI runs `openspec validate --strict`, and it passes; Actions are pinned by digest.
  - **Files**: `*.tsbuildinfo` is not tracked; `.env.production` is replaced by a `.env.example`, and a production build fails without `VITE_RELAY_URL`; `public/_headers` sets caching.
  - **Docs**: `AGENTS.md` is under 50 lines; `docs/subsystems.md` exists and is linked; the vendored rules are up to date.
  - **Code**: the relay client's request handling is written once; the clock is passed in; times use `Intl`; an imported CSV snippet is escaped; tests do not patch the app's own modules, sleep, or hold locators.
- **Not in this item**: anything with its own item above.
- **PRs**, in order. Each closes its part of the list above, and its lines in `AGENTS.md`:
  - [x] **Rules**: the vendored rules are up to date, and `./run verify` runs only the light checks for a docs-only change.
  - [x] **Checks**: everything under Checks above, and `*.tsbuildinfo` is not tracked.
  - [x] **Dependencies**: exact pins, and `renovate.json` in place of the Renovate setup PR.
  - [x] **Toolchain**: oxlint, Husky with lint-staged, jscpd and `noUncheckedIndexedAccess`.
  - [x] **Code**: everything under Code above, and no duplication allowed (`threshold` 0 in `.jscpd.json`).
  - [x] **Deployed app**: `.env.example`, the `VITE_RELAY_URL` check and `public/_headers`; an About item and in-app feedback. Changes behaviour, so it gets an OpenSpec change.
  - [x] **Releases**: release-please sets the version the About item shows.
  - [x] **Docs**: `AGENTS.md` under 50 lines, and `docs/subsystems.md`.
  - The axe check closes with B-25.

## Not yet items

- **Full-article fetching**, for feeds that only publish summaries. It would loosen the relay's rule of never returning page content, so that needs deciding first.
- **Optional local / BYOK smart triage**, for natural-language filters and daily digests of noisy feeds using a local model or user-supplied API key. Needs a decision on keeping the core reader 100% offline and deterministic first.

## Not planned

- **Sync and accounts**: they work against the local-first design.
