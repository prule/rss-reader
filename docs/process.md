# Process

How a [`BACKLOG.md`](../BACKLOG.md) item becomes a merged PR. One item at a time, on a branch `feat/b-<n>-<slug>` from an up-to-date `main`, with an OpenSpec change named `b-<n>-<slug>`. If the item already has an open change, such as B-11, use that change and its name.

A change that alters no behaviour (docs, dependencies, tooling, refactors) skips steps 1, 6 and 7, and uses a `<type>/<slug>` branch. If a request would change behaviour and is not a backlog item, ask whether to add it as one or do it as a small job without this process.

Run all eight steps in one go, without pausing between them. The `openspec-*` skills say to stop after planning and to ask before each edit; this process overrides both. When the user asks only for a proposal, stop after step 1. Otherwise stop and ask only when:

- the item's outcome is ambiguous, or needs a change of scope the item does not call for
- a review finding is a real trade-off with no clear answer in the docs (fix the clear ones first)
- a check fails and you cannot find the cause

## Verify

"Verify" means `./run verify`, then `sonar-check`, both passing. `sonar-check` goes last because it reads the coverage that `./run verify` writes.

When only Markdown or workflow files changed since `origin/main`, `./run verify` runs just the format check and strict OpenSpec validation, and `sonar-check` is not needed ("Light checks" in `docs/rules/README.md`).

## Steps

1. **Propose**: set the item to **In progress**. `/openspec-propose` writes `openspec/changes/<change>/`. Done when every "We know it's done when" check maps to a spec scenario and `openspec validate <change> --strict` passes.
2. **Apply**: `/openspec-apply-change` works the tasks, tests first. Done when every task you can do before the PR is ticked, every scenario has a passing test, and Verify passes.
3. **Review** the change since `main` with all three:
   - `/openspec-verify-change`: does the code match the specs, design and tasks?
   - `/ponytail:ponytail-review`: is it correct, safe, tested and minimal?
   - `/code-review`: does it follow the rules, and achieve the item's outcome?
4. **Fix** every finding, or give the reason in the retro. If a fix changes behaviour, update the change with `/openspec-update-change`. Rerun Verify.
5. **Draft PR**: commit, push and open a draft PR so CI runs on it. Tick any remaining tasks; archive needs them all ticked.
6. **Archive**: `/openspec-archive-change` merges the spec deltas into `openspec/specs/`.
7. **Retro**: run `/ponytail:ponytail-debt`, then write `retrospectives/b-<n>-<slug>.md` with five sections, "None" where there is nothing to report:
   - **Caught by review**: each finding and its fix, or why it was not fixed.
   - **Surprises**: each failed check or bug found while building, with its cause, or "cause unknown".
   - **Spec drift**: where the code had to differ from the proposal, and why.
   - **Shortcuts taken**: each `shortcut:` comment added, its limit and when to upgrade.
   - **Lessons**: what to do differently. A lesson that comes back means a rule is missing: fix `openspec/config.yaml` or this page in a `chore/` PR.
8. **PR**: set the item to **Done** with its PR, commit the archive and the retro, push, complete the PR body and mark it ready. Squash-merge once CI is green on the last commit. If CI could not run, say so in the PR and rely on Verify. Never merge on red.
