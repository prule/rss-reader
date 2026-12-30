# Retrospective: B-20 Filter Noisy Feeds on Ingestion

## Caught by review

- **Stale auto-detected title after backing out of Preview** (Spec review): `showPreview` previously wrote `preview.title` into `form.name`, so backing out and previewing another feed could inherit the first feed's title. Fixed by keeping `form.name` as the user's explicit override and managing the preview's editable title inside `FeedPreviewStep`.
- **Toast filtered count ignored intra-feed duplicates** (Spec & Standards review): `commitSubscription` previously counted filtered items over the raw parsed array instead of the deduplicated additions. Fixed by introducing `mergeFeedItemsDetailed` returning `{ added, filtered }`.
- **Raw locators in E2E spec and missing include/unread assertions** (Standards & Spec review): Moved all preview/filter locators and tasks into `e2e/screenplay/feedFilters.ts` and added include-filter, Unread count, and All Entries exclusion checks to `e2e/feed-filters.spec.ts`.
- **Feature Envy & Divergent Change in `AddFeedDialog`** (Standards review & Sonar): Moved `facetState`/`cycleFacet` into `src/lib/feedFilters.ts`, extracted `FeedPreviewStep.tsx` and `FeedViewTabs`, and introduced `selectedNodeId(sel)` in `src/store/selectors.ts`.
- **Semantic HTML & Sonar rules** (Sonar): Replaced `<div role="status">` with `<output>`, `<div role="group">` with `<fieldset>`/`<legend>`, backdrop `onClick` div with a native `.backdrop-dismiss` `<button>`, index `for` loops in `parseFeed.ts` with `for-of`, and `row.filtered ??= 0` in `db.ts`.
- **Raw `px` spacing in `.preview-body`** (Standards review): Replaced `2px` with `var(--space-1)`.
- **Not fixed (deliberately kept)**:
  - `FeedFilters` keeps 10 flat arrays rather than nested `{ include, mute }` objects to stay simple and directly serializable in JSON exports.
  - `AddFeedDialog.test.tsx` continues extending the existing `vi.mock('../lib/feeds')` pattern in that file (cleaning up module mocks across the test suite is tracked under B-12).

## Surprises

- CSS `text-transform: uppercase` on `.preview-cadence` and `.preview-filtered-note` caused Serenity/JS `Text.of(...)` (`innerText`) to return uppercase strings in Playwright. Fixed by asserting with case-insensitive `matches(...)`.
- `tsconfig.app.tsbuildinfo` is tracked in git and modified on every `tsc -b` build (already tracked for removal in B-12); restored with `git checkout -- tsconfig.app.tsbuildinfo`.

## Spec drift

None — all requirements and scenarios in `feed-subscription`, `entry-reading`, and `library-persistence` match the implementation.

## Shortcuts taken

None — no `shortcut:` comments were added.

## Lessons

- Extract multi-phase dialog steps into dedicated subcomponents early to keep cognitive complexity under Sonar's 15-point limit and avoid manual local-state resets on phase transitions.
- Use semantic HTML (`<output>`, `<fieldset>`, `<legend>`, native `<button>` backdrop dismiss) from the first draft to avoid accessibility rework during `sonar-check`.
