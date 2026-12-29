# Project audit: RSS Reader

Audited 2026-12-29 at commit `2d7bf90`, against the rules in `docs/rules/rules/`: core, security, testing, docs, web, operations, subsystems, app and stack.

✅ meets the rule. ⚠️ deviates, and the deviation is recorded. ❌ deviates with no deliberate record, or is listed in `AGENTS.md` as a gap to close.

## Summary

The architecture is sound: strict TypeScript, one storage seam, sanitised article HTML, a hardened relay, and secret scanning with push protection. Type check, lint, formatting and all 229 unit tests pass.

The largest problems are a vulnerable HTML sanitiser, imports that replace the library with unvalidated data, and end-to-end tests that fail intermittently and that CI never runs. Most of the rest is missing tooling, which backlog item B-12 already covers.

## What to fix, most serious first

| #   | Gap                                                                                                                                                                                                                                                                                 | Evidence                                                                          | Fix                                                                                              |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 1   | **The HTML sanitiser has a known high vulnerability.** It is the main defence against hostile feed content. Whether this app's configuration is exploitable was not tested.                                                                                                         | `pnpm audit --prod`: `dompurify` 3.4.15; the high advisory is fixed in 3.5.0      | `pnpm add -E dompurify@latest`, then `pnpm test`                                                 |
| 2   | **An import replaces the library with unvalidated data.** Only the two arrays are checked, not what is in them.                                                                                                                                                                     | `src/lib/importers.ts:18`, `src/lib/db/repository.ts:504`                         | Validate nodes and entries before replacing, as part of B-2                                      |
| 3   | **Data from feeds and the relay is not validated.** A feed's link goes into `href` with no check that it is http(s).                                                                                                                                                                | `src/lib/parseFeed.ts`, `src/lib/relay.ts`, `src/components/ArticlePane.tsx:64`   | Allow only http(s) links in `parseFeed`, with a failing test first; validate relay JSON with Zod |
| 4   | **End-to-end tests fail intermittently, and CI does not run them.** The full run gave 11 passed, 2 failed; four repeats of the offline and rescue specs gave 8 passed, 8 failed. The likely cause is the seeding helper opening the database before the app has created its tables. | `e2e/screenplay/library.ts:62`, `.github/workflows/ci.yml`                        | Make `SeedLibrary` wait for the app to be ready, then run e2e in `verify`                        |
| 5   | **Nothing blocks vulnerable dependencies.** There are 4 critical and 26 high findings; all but the one above are in development tools.                                                                                                                                              | `pnpm audit --audit-level high`                                                   | Upgrade, then add the audit command to CI                                                        |
| 6   | **Feed requests can hang.** Neither the app's nor the relay's `fetch` has a timeout.                                                                                                                                                                                                | `src/lib/relay.ts:33,57`, `relay/worker.ts:254`                                   | Pass `AbortSignal.timeout(...)`                                                                  |
| 7   | **One rendering error blanks the app.** There is no error boundary.                                                                                                                                                                                                                 | `src/App.tsx`, `src/main.tsx`                                                     | Add one around each pane                                                                         |
| 8   | **Feeds and entries cannot be reached by keyboard alone.** Rows are clickable `div`s; J/K covers entries but not the sidebar. There is no axe check to catch it.                                                                                                                    | `src/components/Sidebar.tsx:46,55,64,114,144`, `src/components/EntryList.tsx:161` | Use native buttons; add `pnpm add -D -E @axe-core/playwright` to every journey                   |
| 9   | **Errors are swallowed.** `addFromInput` treats any failure as "not a feed", including a failed database write, and a refresh drops the reason a feed failed.                                                                                                                       | `src/lib/feeds.ts:127`, `src/lib/feeds.ts:196`                                    | Catch only fetch and parse errors; keep the reason (B-9)                                         |
| 10  | **There is no `./run`, and no pre-push check.**                                                                                                                                                                                                                                     | Repo root, `.githooks/`                                                           | Copy the shape of `docs/rules/run`; run the `vssw-setup-git-hooks` skill                         |

## `core.md`

|     | Rule                                                     | Finding                                                                                                                                                                                                                                                             |
| --- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ❌  | "`./run` at the root"                                    | Missing. Listed as a gap in `AGENTS.md`.                                                                                                                                                                                                                            |
| ❌  | "CI and the pre-push hook call `./run verify`"           | CI calls pnpm scripts directly; there is no pre-push hook.                                                                                                                                                                                                          |
| ❌  | "`.githooks/pre-commit` formats the staged files only"   | Scope is right, and it runs the secret scan. Nothing registers it on a new clone, though this one is registered. It also splits file names on spaces, so it breaks on files in `RSS reader design/`.                                                                |
| ✅  | "Commit an `.editorconfig`"                              | Present. There are no Dockerfiles.                                                                                                                                                                                                                                  |
| ❌  | "A root `sonar-project.properties`"                      | Missing, so Sonar also scans the reference design and reports 0% coverage.                                                                                                                                                                                          |
| ❌  | "`renovate.json` extends…", "No version ranges anywhere" | No config on `main`; most dependencies use `^`; Actions use tags, not digests. [The Renovate PR](https://github.com/prule/rss-reader/pull/3) is open and its CI run failed. Fix: `pnpm add -E` for each dependency, and extend `github>prule/renovate-config:node`. |
| ❌  | "**lint**: … each an error or off"                       | `react-refresh/only-export-components` is a warning in `eslint.config.js`. There are no silenced findings.                                                                                                                                                          |
| ✅  | "**format**", "**markdown**"                             | Prettier covers both, and CI checks them.                                                                                                                                                                                                                           |
| ❌  | "**coverage**"                                           | No coverage report. Fix: `pnpm add -D -E @vitest/coverage-v8`, matching the Vitest version, with an lcov reporter.                                                                                                                                                  |
| ✅  | "Prefer the simplest thing"                              | Few layers and few dependencies.                                                                                                                                                                                                                                    |
| ✅  | "Business rules live in the domain"                      | Parsing, merging and selectors are apart from the components.                                                                                                                                                                                                       |
| ❌  | "Pass dependencies in… Pass the clock… in"               | `Date.now()` is called inside `src/lib/feeds.ts` and `src/lib/id.ts`; the database is a module-level singleton, though repository functions accept another.                                                                                                         |
| ❌  | "Validate input at the boundary"                         | See fixes 2 and 3.                                                                                                                                                                                                                                                  |
| ❌  | "Never swallow an error"                                 | See fix 9. `src/lib/db/open.ts:38` and `src/lib/rescue.ts:63` also ignore errors, each with a comment saying why.                                                                                                                                                   |
| ❌  | "Validate configuration at startup"                      | A missing `VITE_RELAY_URL` silently becomes `/relay` in a production build.                                                                                                                                                                                         |
| ❌  | "Never commit `.env` files", "Commit a `.env.example`"   | `.env.production` is committed, with only a public URL in it. There is no `.env.example`.                                                                                                                                                                           |
| ❌  | "Never commit … build output"                            | Two `tsconfig.*.tsbuildinfo` files are tracked and change on every type check. Fix: `git rm --cached` them and ignore `*.tsbuildinfo`.                                                                                                                              |
| ✅  | "Data is immutable by default"                           | No breach found by reading.                                                                                                                                                                                                                                         |
| ✅  | "Comment only why", "A `TODO` cites an issue"            | No `TODO`s or commented-out code found.                                                                                                                                                                                                                             |
| ✅  | "Timestamps are UTC"                                     | Stored as epoch time, exported as UTC ISO-8601.                                                                                                                                                                                                                     |
| ✅  | "Commits are Conventional Commits"                       | Followed since 2026-12-19; earlier commits are not.                                                                                                                                                                                                                 |
| ✅  | "translate at an anti-corruption layer"                  | `parseFeed` turns RSS and Atom into the app's own type.                                                                                                                                                                                                             |

Not applicable: release-please (no releases), money, multiple languages, and the DDD, outbox and saga patterns.

## `security.md`

|     | Rule                                                                     | Finding                                                                                                                                      |
| --- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| ✅  | "GitHub secret scanning with push protection is on"                      | Both enabled.                                                                                                                                |
| ❌  | "CI fails on a dependency with a known high or critical vulnerability"   | No audit step. See fixes 1 and 5.                                                                                                            |
| ❌  | "Never build … HTML by joining strings"                                  | `fromCSV` wraps the snippet in `<p>` tags unescaped. It is sanitised before display, so the risk is low.                                     |
| ❌  | "Every request is authenticated unless its endpoint is listed as public" | The relay is public by design, with origin, rate, size and address limits, but no document lists it as public. Fix: say so in the relay ADR. |
| ✅  | "Only `VITE_` public values reach the bundle"                            | Only the relay address.                                                                                                                      |

Not applicable: Supabase, database users, scoped credentials.

## `testing.md`

|     | Rule                                                                                      | Finding                                                                                                                                    |
| --- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| ✅  | "Test behaviour through the public interface", "Cover the boundaries and the error paths" | 229 unit tests, including storage failures and paging edges.                                                                               |
| ❌  | "Deterministic: no real clock, network, sleeps"                                           | The failures in fix 4, plus `waitForTimeout(250)` at `e2e/screenplay/library.ts:118`.                                                      |
| ❌  | "Tests inject doubles … never by patching" (`core.md`)                                    | `src/lib/feeds.test.ts` and `src/components/AddFeedDialog.test.tsx` use `vi.mock` on the app's own modules.                                |
| ❌  | "no locators in test bodies"                                                              | `e2e/smoke.spec.ts:10` and `e2e/offline.spec.ts:60` locate elements in the test; `e2e/discover.spec.ts` calls `page.route` in three tests. |
| ✅  | "Vitest for units; Playwright e2e written as Screenplay"                                  | Serenity/JS.                                                                                                                               |

## `docs.md`

|     | Rule                                                 | Finding                                                                                                                          |
| --- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| ❌  | "A root `AGENTS.md` under 50 lines"                  | 79 lines. It does load every rules file that applies.                                                                            |
| ✅  | "`CLAUDE.md` is `@AGENTS.md`"                        | Exactly that.                                                                                                                    |
| ❌  | "`README.md` fits one screen", "Every command works" | 79 lines. It gives port 5173 (it is 5182), describes `localStorage` storage, and names two files that no longer exist. Fix: B-3. |
| ❌  | "Write an ADR … for any deviation"                   | One ADR exists. The deviations below have none.                                                                                  |
| ❌  | "Update docs in the commit that makes them wrong"    | The README was not updated with the move to IndexedDB.                                                                           |
| ❌  | "CI runs `openspec validate --strict`"               | It does not, and 4 of 9 items fail today, all because a requirement is over 500 characters.                                      |
| ❌  | "Archive a finished change"                          | `discover-feeds-from-site` is complete but not archived. Fix: `openspec archive discover-feeds-from-site` (B-3).                 |
| ✅  | "A behaviour change starts as an OpenSpec proposal"  | Followed for the main features.                                                                                                  |

## `web.md`

|     | Rule                                                           | Finding                                                                                                                                                                                                       |
| --- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ✅  | "**build**: pnpm, never `npm` or `yarn`"                       | Exact versions of pnpm and Node, and a frozen lockfile in CI. The `preinstall` script still calls `npx`.                                                                                                      |
| ❌  | "**format** … Husky + lint-staged"                             | Native hooks. Listed as a gap. Fix: `vssw-setup-git-hooks` skill.                                                                                                                                             |
| ❌  | "**lint**: oxlint. jscpd"                                      | ESLint, and no duplication check. Sonar measures 0.6% duplication. Fix: `pnpm add -D -E oxlint jscpd`.                                                                                                        |
| ❌  | "**null-safety**"                                              | `strict` is on and there is no `any`. `noUncheckedIndexedAccess` is off; turning it on gives 30 errors, 4 of them outside tests. `e2e/`, the relay's tests and `playwright.config.ts` are never type-checked. |
| ✅  | "No default exports unless a framework demands one"            | Only config files and the Worker.                                                                                                                                                                             |
| ❌  | "Validate external data … with Zod"                            | Zod is not a dependency of the app.                                                                                                                                                                           |
| ❌  | "React Router, Tailwind + shadcn/ui … every route lazy-loaded" | None are used, and no ADR says why. A single-screen app with its own design system is a fair reason: write the ADR.                                                                                           |
| ❌  | "Hashed assets are served `immutable`"                         | No `_headers` file sets this. Fix: add `public/_headers`.                                                                                                                                                     |
| ✅  | "Zustand for UI state, Dexie for local data"                   | As ADR 0001 describes.                                                                                                                                                                                        |
| ❌  | "Forms use react-hook-form with a Zod resolver"                | The add-feed form keeps its state in Zustand. Cover it in the same ADR.                                                                                                                                       |
| ✅  | "A PWA uses `vite-plugin-pwa`…"                                | Manifest, maskable icon, precached shell and a tested update prompt. Feed responses are not cached.                                                                                                           |
| ❌  | "Every async view handles loading, empty, error and success"   | A failed feed has no error state (B-9).                                                                                                                                                                       |
| ❌  | "Accessibility is WCAG 2.1 AA"                                 | See fix 8. Also no skip link and no `prefers-reduced-motion`; dialogs do not trap focus, and `Escape` does not close the old-library prompt.                                                                  |
| ❌  | "Every Playwright journey runs `@axe-core/playwright`"         | Not installed. Listed as a gap.                                                                                                                                                                               |
| ❌  | "Format dates … with `Intl`"                                   | `src/lib/timeAgo.ts` builds its own text.                                                                                                                                                                     |

## `operations.md`

|     | Rule                                                   | Finding                                                                                                              |
| --- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| ❌  | "Logs are structured JSON", "Pass the trace ID"        | The relay logs nothing.                                                                                              |
| ❌  | "Every outbound call has a connect and a read timeout" | See fix 6.                                                                                                           |
| ❌  | "Retry only idempotent operations", "circuit breaker"  | Failed fetches wait for the next refresh; there is no backoff or breaker. An ADR accepting this would be reasonable. |
| ❌  | "An error boundary around each major region"           | See fix 7.                                                                                                           |
| ❌  | "Show when the user is offline"                        | There is no offline indicator.                                                                                       |

## `subsystems.md`

|     | Rule                                        | Finding                                                                                               |
| --- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| ❌  | "`AGENTS.md` links to `docs/subsystems.md`" | The file does not exist.                                                                              |
| ❌  | "Build once what many features share"       | `discoverFeeds` and `fetchFeedText` in `src/lib/relay.ts` repeat the same request and error handling. |

Not applicable: sagas, idempotency keys, `ETag`s, sync.

## `app.md`

|     | Rule                               | Finding                                                            |
| --- | ---------------------------------- | ------------------------------------------------------------------ |
| ❌  | "The app's menu has an About item" | Missing. Listed as a gap.                                          |
| ❌  | "A 'Send Feedback…' item"          | Missing. Listed as a gap. Fix: `vssw-integrate-google-form` skill. |

## `stack.md`

"An existing project keeps its stack", so the repo layout, `wrangler.toml` and manual deploys are not counted as gaps. Hosting on Cloudflare Pages and Workers, and local reads and writes through Dexie, match the defaults. There is no sync, so the outbox, UUIDv7 and conflict rules do not apply.

## Vendored rules

|     | Check                   | Finding                                                                                                                                                                                   |
| --- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ✅  | Git subtree, unmodified | Identical to the last subtree import.                                                                                                                                                     |
| ❌  | Up to date              | One upstream change behind, in `electron.md` only, so nothing here is affected. Fix: `git subtree pull --prefix docs/rules https://github.com/prule/engineering-rules.git main --squash`. |
| ❌  | Excluded from tools     | Excluded from Prettier and ESLint. Renovate and duplication checks are not set up yet.                                                                                                    |

## Recorded deviations

Please confirm these still hold. Both need an ADR, because they are recorded only in `AGENTS.md` and `openspec/config.yaml`.

- ⚠️ **The relay is a server-side piece in an app with no backend.** Fix: write an ADR, and list the relay as a public endpoint in it.
- ⚠️ **End-to-end tests use Serenity/JS.** The audit skill expects this, so the note may no longer be needed.

## Not checked

- **`CI=true ./run verify`**: there is no `./run`.
- **Whether the known vulnerabilities can be exploited here.**
- **The live site and relay**: headers, deployed version and limits.
- **A full accessibility review**: findings come from the code and Sonar, not from axe or a screen reader.
- **The app itself**: it was built and driven by the e2e tests, but not inspected by eye.
- **The maskable icon's safe area.**
- **`sonar-check` to completion**: it was stopped by a time limit after uploading. The server then showed the quality gate passing with no new issues. 241 older issues remain, many of them in the reference design.
