## Why

Choosing a file to import replaces the whole library at once, with no question and no undo. The only check is that the file holds two lists, so a damaged file can also replace a good library with a broken one.

## What Changes

- Choosing a file asks first. The question names the file and says what the library holds now, how much of it is bookmarked, and what the file holds.
- Backing out, with Cancel or `Escape`, changes nothing.
- A file with a feed, folder or entry that is not valid is refused before the question. The reader sees which item is wrong and why, and nothing changes.
- A CSV needs a `title` column and rows as long as its header. Until now any text file of two lines was imported as "Untitled" entries.

**Offline**: works the same; nothing is fetched. **Stored data**: no change to the data shape or the Dexie schema version, so no upgrade.

## Capabilities

### Modified Capabilities

- `library-persistence`: adds the question before an import, and the checks on a file's contents.

## Impact

- **Code**: the importers, the header, a new dialog, and one count in the repository.
- **New dependency**: `zod`, which the engineering rules name for checking external data. B-14 needs it too.
- **Not covered**: merging an import into the library (B-6), and undo after a confirmed import.
