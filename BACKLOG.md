# RSS Reader — Backlog

> Living document, outcome based. Each item is one PR. Work top to bottom.
> An item says **who** gets **what outcome** and **how we will know**. It does not say how to build it:
> the builder chooses the design, guided by the rules that [`AGENTS.md`](AGENTS.md) loads.
> When you start an item, set it to **In progress**; when it is finished, set it to **Done** and note the PR.
>
> Item ids (B-n) are never renumbered or reused. The order of this file, not the number, is the order
> of work.

## Status

| #    | Outcome                                              | Status | PR  |
| ---- | ---------------------------------------------------- | ------ | --- |
| B-1  | Deleting a feed never loses entries by accident      | To do  |     |
| B-2  | Importing a file never wipes the library by accident | To do  |     |
| B-3  | The README and specs describe the app as it is       | To do  |     |
| B-4  | Every feed that discovery offers can be read         | To do  |     |
| B-5  | The reader is usable on a phone                      | To do  |     |
| B-6  | Feeds move to and from other readers with OPML       | To do  |     |
| B-7  | Search finds any stored entry                        | To do  |     |
| B-8  | Unread can be viewed for one folder or feed          | To do  |     |
| B-9  | A broken feed is visible, with the reason            | To do  |     |
| B-10 | The library does not grow forever                    | To do  |     |
| B-11 | Deploying is one documented command                  | To do  |     |
| B-12 | The repo meets the engineering rules                 | To do  |     |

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
- **Why now**: the same data loss as B-1; choosing a file replaces everything at once.
- **We know it's done when**: choosing a file changes nothing until the reader agrees; backing out leaves the library as it was; agreeing imports as it does today.
- **Not in this item**: merging an import into the library (B-6 does this for OPML).

### B-3 The README and specs describe the app as it is

- **Outcome**: anyone working on the app can trust its documents.
- **Why now**: B-4 changes discovery, which the main specs do not mention yet.
- **We know it's done when**: `discover-feeds-from-site` is archived and its requirements are in `openspec/specs/`; the README says the library is in IndexedDB, not `localStorage`, and matches ADR 0001.

### B-4 Every feed that discovery offers can be read

- **Outcome**: a reader who picks a discovered feed gets its entries.
- **Why now**: discovery offers JSON feeds, but the app only parses RSS and Atom, so choosing one adds an empty feed.
- **We know it's done when**: every type of feed that discovery offers gives entries when added. Either reading JSON feeds or no longer offering them meets this.
- **Depends on**: B-3.

### B-5 The reader is usable on a phone

- **Outcome**: a reader can browse feeds, pick an entry and read it on a phone.
- **Why now**: the app is installable, but the sidebar and entry list are a fixed 588px wide together, which leaves no room for the article.
- **We know it's done when**: at 375px wide, the reader can go from feeds to entries to an article and back with no sideways scrolling; actions that need hover, such as rename and delete, work by touch; the desktop layout is unchanged.
- **Not in this item**: swipe gestures; reorganising the tree by touch.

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
- **We know it's done when**: a failing feed is marked in the sidebar, still marked after a reload; the reader can see the reason and when it last worked, and retry that feed alone; the mark clears when a fetch succeeds.

### B-10 The library does not grow forever

- **Outcome**: a long-time reader's library stays a sensible size without upkeep.
- **Why now**: every entry is kept forever.
- **We know it's done when**: old read entries are removed automatically; bookmarked and unread entries are never removed; a removed entry that is still in its feed does not come back as unread.
- **Not in this item**: a different limit for each feed.

### B-11 Deploying is one documented command

- **Outcome**: a maintainer can deploy without remembering the steps.
- **Why now**: proposed in `openspec/changes/add-deploy-scripts` and not started.
- **We know it's done when**: every task in that change is ticked and it is archived.

### B-12 The repo meets the engineering rules

- **Outcome**: a maintainer gets the same commands and checks here as in every other repo.
- **Why now**: last because readers do not see most of it.
- **We know it's done when**: nothing is left under "Not yet aligned with the rules" in [`AGENTS.md`](AGENTS.md), and the [Renovate setup PR](https://github.com/prule/rss-reader/pull/3) is merged or closed. This is likely to need splitting into several PRs.

## Not yet items

- **Full-article fetching**, for feeds that only publish summaries. It would loosen the relay's rule of never returning page content, so that needs deciding first.

## Not planned

- **Sync and accounts**: they work against the local-first design.
