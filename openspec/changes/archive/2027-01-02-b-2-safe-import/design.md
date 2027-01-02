## Context

`Header` reads the chosen file, parses it and calls `replaceLibrary`, which swaps both tables in one transaction. `parseLibraryPayload` checks only that `nodes` and `entries` are lists.

## Goals / Non-Goals

**Goals:** no import without a deliberate second step; no invalid data in the library; every file this app has exported still imports.

**Non-Goals:** merging (B-6); undo; repairing a damaged file.

## Decisions

- **Ask with the same native dialog as B-1**: Cancel has the focus and is on the right, the destructive button is on the left, and the count of what will go is a live query.
- **Always ask, even when the library is empty.** One rule is easier to rely on, and the question still shows what the file holds.
- **Check the file before asking**, so the reader is never asked to agree to something that will be refused.
- **Show a refusal in a dialog, not the status message**, which disappears after 2.6 seconds: too short to read a reason.
- **Check with Zod, and name the first problem only.** Unknown fields are kept, as today, so a file from a newer build loses nothing.
- **Refuse what would break the library**: a wrong or missing field, a repeated id (the database rejects it), and folders that contain each other (the app would loop forever).
- **Accept an entry whose feed is missing, and a feed whose folder is missing.** The app can store both, when something is deleted during a refresh, so refusing them would make a real backup useless.
- **CSV**: refuse no `title` column, a row whose length differs from the header, an unreadable date, and a `read` or `bookmarked` value other than `yes`, `no` or empty. Each of these was silently replaced by a default. Other columns stay optional.

## Risks / Trade-offs

- [One bad entry refuses the whole file] → the backlog item asks for this, and the reason names the entry.
- [Zod adds to the download] → its `zod/mini` build adds 7.6 kB gzipped; the full one added 26.6 kB.
