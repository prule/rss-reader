# RSS Reader

A local-first RSS reader delivered as an installable PWA. Feeds, folders, entries
and bookmarks live on the device in IndexedDB (via Dexie) — no account, no user
data on a server. See `docs/adr/0001-store-the-library-in-indexeddb-via-dexie.md`
for why, and for the accepted cost of not migrating pre-Dexie libraries.

## Commands

Use `./run <task>`: `setup` (once per clone), `dev`, `build`, `test` and `verify`. Before reporting work as done, run `./run verify`, then `sonar-check`. The scripts behind them, for a single step:

```bash
pnpm dev          # Vite dev server
pnpm build        # tsc -b && vite build
pnpm typecheck    # tsc -b --noEmit
pnpm test         # Vitest, single run, writes coverage/lcov.info
pnpm test:watch   # Vitest, watch mode
pnpm test:e2e     # Playwright
pnpm relay:dev    # wrangler dev relay/worker.ts
pnpm format       # Prettier, write
pnpm format:check # Prettier, check only
pnpm lint         # ESLint
pnpm lint:fix     # ESLint, autofix
```

pnpm is pinned in `package.json` (`packageManager`), Node in `.node-version`.
Always pnpm — never npm or yarn.

Formatting is automatic: a pre-commit hook formats staged files, and CI
checks them. Never hand-format. `core.hooksPath` is local git config and is
**not** carried by a clone — `./run setup` sets it.

## Conventions

Follow the engineering rules, loaded here from `docs/rules/`, and the steps in `docs/process.md` for every change. Say so before deviating.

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

`docs/rules/` is vendored from github.com/prule/engineering-rules. **Never edit it here.** Change it upstream, then pull with `git subtree pull --prefix docs/rules https://github.com/prule/engineering-rules.git main --squash`. A PR that pulls it gets a merge commit, not a squash, so the `git-subtree-split` line survives for the next pull.

## Specs

`openspec/` holds the specs and change proposals. Behaviour is specified before
it is implemented — see `docs.md` in the rules.

## Deviations from the rules

Deliberate, and recorded in `openspec/config.yaml`:

- The `relay/` Worker is a scoped exception to "no backend": stateless, fetches
  feed XML around CORS, stores nothing.
- E2E uses Serenity/JS for its Screenplay tests.

The pre-push hook and CI both run `./run verify`: formatting, OpenSpec validation, lint, types, build, unit and e2e tests. CI skips Markdown-only changes, except under `openspec/`.

## Not yet aligned with the rules

These predate the switch to the engineering rules. They are gaps to close, not choices; do not copy them.

- No `renovate.json`, and `package.json` has version ranges (`^`), not exact pins.
- No duplication check or `pnpm audit`.
- ESLint, not oxlint.
- `.githooks`, not Husky and lint-staged.
- `noUncheckedIndexedAccess` is off.
- No `axe` check in the e2e journeys.
- No About item or in-app feedback.
