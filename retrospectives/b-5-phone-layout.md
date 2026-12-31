# Retrospective: B-5 The reader is usable on a phone

The review was one pass by the author against the spec, the rules and the screenshots, without separate review agents.

## Caught by review

- **An upright tablet had 232px left for the article**, with a button cut off. The one-pane layout now applies up to 899px, not 767px.
- **Wide code could not be scrolled by keyboard.** Code and tables in articles can now take focus.

## Surprises

- **Invisible is not gone.** Rename and Delete were hidden with `opacity`, so on a phone one tap on the right of a feed's row deleted the feed and its entries.
- **The header fitted only once its web font had loaded.** The fallback font is wider, so the buttons can now wrap.

## Spec drift

The width limit in the design changed from 767px to 899px. The requirements did not change.

## Shortcuts taken

- The phone's own back button leaves the app. Fixing it needs browser history.
- Delete still has no confirmation or undo (B-1). On a touch screen wide enough for three panes, the first tap on a row puts Delete under the finger, so a double tap there could delete.

## Lessons

- Check a layout at the widths between phone and desktop, not only at 375px.
