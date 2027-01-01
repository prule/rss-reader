## Why

The app installs on a phone but cannot be used on one. The sidebar and entry list take 588px between them, so at 375px the article is off the screen, and so are most header buttons. Renaming and deleting need a hover. Worse, those hidden buttons still take taps: touching the right side of a feed's row deletes the feed and its entries.

## What Changes

- On a small screen the app shows one pane at a time: feeds, then entries, then the article. Choosing something moves forward; a back button moves back, and the entry list keeps its place.
- The header, status bar and dialogs fit the screen. The keyboard hints, which a phone cannot use, are hidden there.
- On a touch screen of any size, the selected row in the tree shows its Rename and Delete buttons. On other rows they are gone, so a stray tap cannot reach them. Rows and buttons are larger.
- Opening an entry starts at its top. Before, the pane kept the last article's scroll position.

The desktop layout does not change.

**Offline**: no effect. **Stored data**: none. The current pane is not saved. No change to nodes, entries, the Dexie schema or exports.

## Capabilities

### New Capabilities

- `small-screens`: how the app fits and moves between its parts on a phone.

### Modified Capabilities

- `navigation-tree`: adds how a node's actions are reached without a mouse.

## Impact

- **Code**: `src/styles/app.css`, `src/store/`, `src/App.tsx`, the three panes.
- **Not covered**: a confirmation or undo for Delete (B-1), swipes, reordering the tree by touch, and the phone's own back button, which still leaves the app.
- **No new dependencies.**
