## Context

`deleteNode` removes a feed and its entries in one transaction. The sidebar calls it straight from the button.

## Goals / Non-Goals

**Goals:** no single click or double tap deletes entries; the reader knows what will go.

**Non-Goals:** undo; keeping bookmarks.

## Decisions

- **Ask first, rather than offer an undo.** An undo has to hold the deleted entries somewhere, and is lost on a reload. A question tells the reader about bookmarks before they are gone.
- **A native modal `<dialog>`**, as About and Send feedback use: the browser handles focus, `Escape` and the backdrop.
- **Delete is on the left and Cancel on the right, with focus on Cancel.** On a phone the dialog can open under the finger that tapped the row's Delete button, on the right; a second tap must not confirm.
- **The count is a live query**, so a refresh that adds entries while the question is open is included.

## Risks / Trade-offs

- [A deliberate delete takes two clicks] → accepted: feeds are deleted rarely.
