---
name: lot
description: Process a lot from lots.md following the project process: approved plan, TDD, evidence, then a PR proposal. Use when the user types "/lot N" or asks to work on a lot.
---

# lot · how we build a lot

This skill defines the project process. It applies to every lot without being restated.
Argument: the lot number ($ARGUMENTS).

## 1. Prepare

- Work on a branch `lot-$ARGUMENTS`, created from `dev` up to date (`git checkout dev && git pull`), or from the previous lot's branch while that one is not merged yet; then `vp install`.
- Read lot $ARGUMENTS in lots.md, then INTENT.md and the rules in .claude/rules/.
- Find its GitHub issue: `gh issue list --label lot --search "Lot $ARGUMENTS"`.

## 2. Plan

- The lot's screens (from the mockups) and the entities it creates.
- Tasks, layer by layer: presentation, service, data.
- For each acceptance criterion: the test(s) that prove it, and the layer tested (unit/jsdom or e2e).
- Save the plan as `doc/plans/plan-lot-$ARGUMENTS.md`, then go on: the validated prototype stands for approval.
- STOP only when essential data is missing: a criterion unclear or impossible to test, a rule absent from INTENT.md. Ask, then go on.

## 3. Execute with TDD

- A new entity: its contract test first (fake and Drizzle), then the table, `vp run db:generate`, the repository and its fake, its seed in `src/data/fakes/` added to `db:seed` (the mockup fixtures are a starting point). Model: the most recent repository in `src/data/`.
- The screen's `loader` switches from its fixtures to the server function; the fixtures file is deleted.
- Write the tests first. They cover the three layers (service, presentation, data), plus `e2e/` for the browser → server function → browser path. The mockups' screen tests are the starting point: extend them.
- Count the tests before writing any: `vp test` and `vp run test:e2e` on the starting branch give the existing totals.
- Run `vp test` and `vp run test:e2e` with the new tests: every new test fails, every existing test still passes. Keep this red output.
  - Exception: a new contract test runs on the fake and on Drizzle; its fake side may already pass. Report both sides.
  - A new test file that cannot load (its module does not exist yet) hides its tests from the count: add an empty export or stub for the module first, so each new test is counted and seen failing.
- Write the code, layer by layer, until `vp test` and `vp run test:e2e` pass.
- A single commit for the lot: `feat(lot-$ARGUMENTS): <lot title>`.

## 4. Verify

- `vp check` passes (format, lint, types).
- `vp test --coverage` (100% on services) and `vp run test:e2e` pass in full.
- Every criterion has its test.
- The red output was seen before the code.
- The rules in .claude/rules/ are followed.

## 5. Open the PR

- Once everything is green, push the branch and open its PR into `dev` (`gh pr create --base dev`), or into the previous lot's branch while that one is not merged (GitHub moves the base to `dev` when it is merged and deleted). Enable auto-merge (`gh pr merge --auto --merge`) as soon as the base is `dev`, at opening or once GitHub moves it there. Give me the link. Once merged into `dev`, close the lot issue.
- In the body: `Closes #<issue>`, the checked criteria, the test for each criterion, then a « Tests » table for `vp test` and for `vp run test:e2e`:

  **Tests ajoutés : U unitaires, E end-to-end.**

  |                                               | Unitaires | End-to-end |
  | --------------------------------------------- | --------: | ---------: |
  | Au départ (avant l'implémentation) : en échec |     F / U |      F / E |
  | Après l'implémentation : passent              |     P / U |      P / E |

  Tests existants modifiés : M · supprimés : S. Tous les autres tests du projet restent verts.

  Then each added test with the criterion it proves (only tests for this lot's criteria), why a test did not fail at the start, each modified or removed test with why.

Next step: the `lot` skill on the next lot in `lots.md`.

## Commits

Conventional Commits; a lot is `feat(lot-N): <lot title>`, a later fix to it `fix(lot-N): <what>`.

## Rules

- Stay within the lot. An out-of-scope idea: flag it, don't code it.
- Never push to `dev` or `main`, never merge by hand: a PR into `dev` merges itself once `review-agent` passes; merging into `main` is mine.
- If CLAUDE.md names a compliance tracker, update its rows at each step (prepare, plan, execute, verify, PR).
