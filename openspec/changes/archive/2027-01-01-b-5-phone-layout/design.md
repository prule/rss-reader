## Context

Three fixed-width panes sit side by side. The tree's Rename and Delete buttons are made invisible with `opacity`, which leaves them tappable.

## Goals / Non-Goals

**Goals:** at 375px, go from feeds to entries to an article and back, with nothing off the side; tree actions by touch; no change on a desktop.

**Non-Goals:** confirming a delete (B-1), keyboard access (B-16), browser history.

## Decisions

- **The store holds which pane is current; CSS decides whether that matters.** Selecting shows the entries, opening shows the article. On a wide screen the value is ignored, so no component asks how wide the screen is.
- **Hidden panes are stacked with `visibility: hidden`, not `display: none`**, so the entry list keeps its scroll position on the way back, and hidden controls leave the tab order.
- **A small screen is at most 899px wide or 500px high.** Below that width the article gets under 312px beside the other two panes, as on an upright tablet. The height covers a phone on its side.
- **Touch is a separate question (`hover: none`)**: a tablet on its side has room for three panes but no hover.
- **Tree actions on the selected row only.** Reaching Delete then takes a choice of row first. Showing them on every row would put a Delete with no undo under every thumb.
- **Header buttons drop their icons on a small screen, not their words**: JSON and CSV share an icon.
- **Text fields are 16px on touch screens**, because iOS zooms the page into anything smaller.

## Risks / Trade-offs

- [Rename and Delete are less obvious on touch] → they appear on the highlighted row, which is where a reader returns to from its entries.
- [The phone's back button leaves the app] → would need browser history; left out and recorded in the retro.
