## Why

An axe scan finds violations on every screen. Small grey text and the primary button have too little contrast, there is no main landmark or top-level heading, and dialog headings skip levels. Nothing stops new ones.

## What Changes

- Secondary text gets darker, and one shared token replaces the many greys. Primary buttons, selected chips and accent text move to darker blues already in the palette.
- The page gets one main landmark and one top-level heading, and headings no longer skip levels.
- Every e2e journey ends with an axe check, and each dialog a journey opens gets one too. Any violation fails the run.

**Offline**: no effect. **Stored data**: none. No change to nodes, entries, the Dexie schema or exports.

## Capabilities

### New Capabilities

- `accessibility`: what the app guarantees to readers with low vision or a screen reader.

### Modified Capabilities

None.

## Impact

- **Code**: `src/styles/`, the headings in `src/components/`, `src/App.tsx`.
- **Tests**: `e2e/screenplay/serenity.ts` becomes the one harness every spec uses.
- **New dev dependency**: `@axe-core/playwright`, which the engineering rules name.
- **Not covered**: working the app by keyboard (B-16). axe does not report that sidebar and entry rows cannot be reached with Tab.
