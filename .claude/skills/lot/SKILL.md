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

## 2. Plan, then wait for my approval

- The lot's screens (from the mockups) and the entities it wires to real data.
- Tasks, layer by layer: presentation, service, data.
- For each acceptance criterion: the test(s) that prove it, and the layer tested (unit/jsdom or e2e).
- If a criterion is unclear or impossible to test, flag it.
- STOP: wait for my approval of the plan and criteria before writing code.
- Once approved, save the plan as `doc/plans/plan-lot-$ARGUMENTS.md`.

## 3. Execute with TDD

- Each entity the lot wires to real data: the `wire-entity` skill.
- Write the tests first. They cover the three layers (service, presentation, data), plus `e2e/` for the browser → server function → browser path. The mockups' screen tests are the starting point: extend them.
- Count the tests before writing any: `vp test` and `vp run test:e2e` on the starting branch give the existing totals.
- Run `vp test` and `vp run test:e2e` with the new tests: every new test fails, every existing test still passes. Keep this red output.
  - Exception: a new contract test runs on the fake and on Drizzle; its fake side may already pass. Report both sides.
  - A new test file that cannot load (its module does not exist yet) hides its tests from the count: add an empty export or stub for the module first, so each new test is counted and seen failing.
- Write the code, layer by layer, until `vp test` and `vp run test:e2e` pass.
- A single commit for the lot: `feat(lot-$ARGUMENTS): <lot title>`.

## 4. Verify

- `vp check` passes (format, lint, types).
- `vp test` and `vp run test:e2e` pass in full.
- Every criterion has its test.
- The red output was seen before the code.
- The rules in .claude/rules/ are followed.

## 5. Open the PR

- Once everything is green, push the branch and open its PR into `dev` (`gh pr create --base dev`), or into the previous lot's branch while that one is not merged (GitHub moves the base to `dev` when it is merged and deleted). Give me the link.
- In the body: `Closes #<issue>`, the checked criteria, the test for each criterion, then a « Tests » table for `vp test` and for `vp run test:e2e`:

  |                              | Existing     | Added  | Total |
  | ---------------------------- | ------------ | ------ | ----- |
  | Before (starting branch)     | E (all pass) | —      | E     |
  | Red (tests written, no code) | E pass       | A fail | E + A |
  | Green (code written)         | E pass       | A pass | E + A |
  - « Added » counts only the tests written for this lot's criteria, listed by file, each with the criterion it proves. No test unrelated to the lot. A test changed rather than added is listed apart, with why.
  - The red and green lines quote the summary line of the real output (`Tests  14 failed | 140 passed`).

Next step: the `lot` skill on the next lot in `lots.md`.

## Commit naming

- `feat(lot-N): <lot title>`: a lot.
- `fix(lot-N): <what is fixed>`: a fix.
- `chore: <what>`: setup, tooling.
- `docs: <what>`: documentation.

## Rules

- Stay within the lot. An out-of-scope idea: flag it, don't code it.
- Never merge: merging is mine.
