# Retrospective: B-2 Importing a file never wipes the library by accident

The review was one pass by the author against the spec, the rules and the screenshots, without separate review agents.

## Caught by review

- **Zod added 26.6 kB gzipped to a 116 kB download.** Its `zod/mini` build does the same checks for 7.6 kB.

## Surprises

- `sonar-check` failed on the two new journeys: it does not count `Ensure.that` as an assertion. Each now ends with an `expect`, as the other journeys do.

## Spec drift

None.

## Shortcuts taken

None marked in the code.

## Lessons

- Compare the download size before and after adding a dependency.
