# Retrospective: B-1 Deleting a feed never loses entries by accident

The review was one pass by the author against the spec, the rules and the screenshots, without separate review agents.

## Caught by review

- **Delete sat beside Cancel, not on the left as designed**, because a later style rule won. All tests passed; a screenshot showed it.
- **With 30 feeds, rows on a phone shrank to about 21px**, a fault from B-5, whose tests used two rows. They now stay at 44px and the tree scrolls.

## Surprises

- jsdom does not close a dialog when a `method="dialog"` form is submitted, so the buttons close it themselves.

## Spec drift

None.

## Shortcuts taken

- No test covers the two style faults above. The double-tap test passes with either button order at the height it uses.

## Lessons

- Check a list with more rows than fit on the screen.
