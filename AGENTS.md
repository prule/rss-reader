# RSS Reader

A local-first RSS reader, delivered as an installable PWA. The library lives on the device in IndexedDB: no account, and no user data on a server. [ADR 0001](docs/adr/0001-store-the-library-in-indexeddb-via-dexie.md) says why.

## Commands

`./run <task>`: `setup` (once per clone), `dev`, `build`, `test` and `verify`. Feeds in `dev` also need `pnpm relay:dev`. To run one test file: `pnpm exec vitest run <path>` or `pnpm exec playwright test <name>`.

## Conventions

Follow the engineering rules, loaded here from `docs/rules/`, and the steps in `docs/process.md` for every change. Say so before deviating. Before writing shared code, read [`docs/subsystems.md`](docs/subsystems.md).

If your tool does not expand the `@` lines below, open and read each of those files before you start.

@docs/rules/rules/core.md
@docs/rules/rules/security.md
@docs/rules/rules/operations.md
@docs/rules/rules/testing.md
@docs/rules/rules/docs.md
@docs/rules/rules/stack.md
@docs/rules/rules/subsystems.md
@docs/rules/rules/web.md
@docs/rules/rules/app.md
@docs/process.md

Deliberate deviations, recorded in `openspec/config.yaml`: the `relay/` Worker is a scoped exception to "no backend", and e2e tests use Serenity/JS.

## Gotchas

- `docs/rules/` is vendored: **never edit it here**. Change it in `prule/engineering-rules`, then run `git subtree pull --prefix docs/rules https://github.com/prule/engineering-rules.git main --squash`. Merge that PR with a merge commit, or the next pull fails.
- release-please sets the version: never bump it by hand. Each push to `main` opens or updates a release PR; merging that PR bumps `package.json`, writes `CHANGELOG.md` and tags the release.
- E2e tests use port 4173 and reuse a server already on it, even another project's. `CI=1` makes them start their own or fail.
- In e2e tests, an actor from `e2e/screenplay/serenity.ts` has its own page, so a stub on the test's `page` never applies. Stub through an interaction, as `e2e/screenplay/appInfo.ts` does.

## Not yet aligned with the rules

Gaps to close, not choices; do not copy them.

- No `pnpm audit` (B-13).
- No `axe` check in the e2e journeys (B-16).
