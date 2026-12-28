# RSS Reader

A local-first RSS reader delivered as an installable PWA. Feeds, folders, entries
and bookmarks live on the device in IndexedDB (via Dexie) — no account, no user
data on a server. See `docs/adr/0001-store-the-library-in-indexeddb-via-dexie.md`
for why, and for the accepted cost of not migrating pre-Dexie libraries.

## Commands

```bash
pnpm dev          # Vite dev server
pnpm build        # tsc -b && vite build
pnpm typecheck    # tsc -b --noEmit
pnpm test         # Vitest, single run
pnpm test:watch   # Vitest, watch mode
pnpm test:e2e     # Playwright
pnpm relay:dev    # wrangler dev relay/worker.ts
pnpm format       # Prettier, write
pnpm format:check # Prettier, check only (what CI runs)
pnpm lint         # ESLint
pnpm lint:fix     # ESLint, autofix
```

pnpm is pinned in `package.json` (`packageManager`), Node in `.node-version`.
Always pnpm — never npm or yarn.

Formatting is automatic: a pre-commit hook formats staged files, and CI runs
`format:check`. Never hand-format. `core.hooksPath` is local git config and is
**not** carried by a clone — run this once per clone:

```bash
git config core.hooksPath .githooks
```

## Conventions

Follow the engineering rules, loaded here from `docs/rules/`. Say so before deviating.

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

`docs/rules/` is vendored from github.com/prule/engineering-rules. **Never edit it here.** Change it upstream, then pull with `git subtree pull --prefix docs/rules https://github.com/prule/engineering-rules.git main --squash`. A PR that pulls it gets a merge commit, not a squash, so the `git-subtree-split` line survives for the next pull.

## Specs

`openspec/` holds the specs and change proposals. Behaviour is specified before
it is implemented — see `docs.md` in the rules.

## Deviations from the rules

Deliberate, and recorded in `openspec/config.yaml`:

- The `relay/` Worker is a scoped exception to "no backend": stateless, fetches
  feed XML around CORS, stores nothing.
- E2E uses Serenity/JS for its Screenplay tests.

CI enforces formatting, lint, types and unit tests.

## Not yet aligned with the rules

These predate the switch to the engineering rules. They are gaps to close, not choices; do not copy them.

- No `./run` script; CI calls the pnpm scripts directly.
- No `renovate.json`, and `package.json` has version ranges (`^`), not exact pins.
- No `sonar-project.properties`, duplication check or `pnpm audit`.
- ESLint, not oxlint.
- `.githooks`, not Husky and lint-staged.
- `noUncheckedIndexedAccess` is off.
- No `axe` check in the e2e journeys.
- No About item or in-app feedback.
