# Retrospective: B-25 Every screen is readable and well structured

The review was one pass by the author against the spec, the rules and the `ponytail-review` list, without separate review agents.

## Caught by review

- **Placeholder text was still too pale.** axe does not check placeholders; it showed in a screenshot. It now uses the same muted colour, but no test covers it.

## Surprises

- **B-16 was larger than its label.** It was offered as "the axe check", but it also covers keyboard use and depends on B-5. The axe part became this item.
- **Two specs did not use the shared harness**, because it gave actors a page of their own and stubs on `page` never applied. They would have missed the check. The harness now uses the default actor, which shares the test's page.

## Spec drift

None.

## Shortcuts taken

None.

## Lessons

- axe passing does not mean the app is accessible: it does not report the sidebar and entry rows that Tab cannot reach. Those stay in B-16.
- Read the whole backlog item, and what it depends on, before offering it as the next step.
