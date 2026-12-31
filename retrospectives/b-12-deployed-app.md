# Retrospective: B-12 Deployed app

One PR of B-12. The review was one pass by the author against the specs, the rules and the `ponytail-review` list, without separate review agents.

## Caught by review

None.

## Surprises

- **Two test messages were probably sent to the real feedback form.** The first e2e run stubbed the form on the test's `page`, but `screenplay/serenity.ts` gives each actor a page of its own, so the stub never applied. The stub is now an interaction on the actor's page, and `playwright.config.ts` makes `docs.google.com` unreachable in every e2e run.
- **A new test did not run, without an error**: Vitest's default excludes skip `vite.config.*`, tests included. It is now `deploy.test.ts`.
- The About dialog repeated the brand text and broke a test that looks for it once. It is titled "About RSS Reader".

## Spec drift

None.

## Shortcuts taken

None.

## Lessons

- A test for code that posts to a real service needs the network closed off before its first run, not only a stub.
- After adding a test file, check that its name appears in the run.
