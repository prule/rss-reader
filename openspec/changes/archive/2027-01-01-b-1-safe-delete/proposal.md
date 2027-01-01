## Why

One click on a feed's Delete button removes the feed and all its entries, bookmarked ones included, with no confirmation or undo. Since 0.4.0 the button is also in easy reach of a thumb.

## What Changes

- Deleting a feed asks first. The question names the feed and says how many entries will go, and how many of them are bookmarked.
- Backing out, with Cancel or `Escape`, changes nothing.
- Deleting a folder still takes one click, because it loses no entries: its contents move up a level.

**Offline**: no effect. **Stored data**: no schema change; fewer accidental deletions.

## Capabilities

### Modified Capabilities

- `navigation-tree`: adds the question before a feed is deleted.

## Impact

- **Code**: the sidebar, a new dialog, and one count in the repository.
- **Not covered**: undo after a confirmed delete, and keeping bookmarks from a feed the reader meant to delete.
- **No new dependencies.**
