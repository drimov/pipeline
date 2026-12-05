---
name: lots-auto
description: Chain the remaining lots of lots.md one after the other with the lot skill, autonomously, stopping only on a major anomaly, then open one single PR for all of them, merged into `dev` once its review passes. Use when the user types "/lots-auto" or asks to chain (enchaîner) the remaining lots.
---

# lots-auto · several lots in a row, one PR

The user delegates: no stop per lot, one PR at the end. Everything else follows the `lot` skill.
Argument: an optional range ($ARGUMENTS), e.g. `8-12`.

## 1. Scope

- The lots of `lots.md` in $ARGUMENTS, else every lot whose `lot` issue is still open (`gh issue list --label lot --state open`).
- In the order and with the dependencies given at the top of `lots.md`.

## 2. Branch

- One branch `lots/<first>-<last>`, from `dev` up to date, or from the branch of the last lot not merged yet.
- Each lot on its own branch `lot-N`, merged into `lots/<first>-<last>` once green. Lots that do not depend on each other (per `lots.md`) run in parallel; the others in order, from the branch they depend on.
- Never commit on `dev` or `main`.

## 3. Each lot, one after the other

Apply the `lot` skill, with these differences:

- Plan: saved to `doc/plans/plan-lot-N.md`; missing essential data is a major anomaly (below), not a question.
- TDD, verification: unchanged. One commit per lot, `feat(lot-N): <lot title>`; `vp check`, `vp test` and `vp run test:e2e` green before the next lot.
- No PR per lot.
- Record, per lot, the numbers of its tests (format of the `lot` skill, §5) and every decision taken alone.

## 4. Major anomaly: stop and report

Stop only for one of these; anything else, decide and record it for the PR:

- a criterion contradicts `INTENT.md` or cannot be tested;
- a decision changes `INTENT.md`, a rule in `.claude/rules/` or the stack (a new library);
- an existing test breaks and cannot be fixed within the lot;
- `vp check`, `vp test` or e2e stays red after a reasonable fix;
- an action that is destructive or visible outside the branch (a migration that drops real data, a push to `dev` or `main`, a repository setting);
- a security issue.

On a stop: commit what is green, report the lot, the anomaly, the options and a recommendation; no PR until the user decides.

## 5. One PR at the end

- Push the branch; `gh pr create`, base `dev` (or the branch of the last lot not merged), title `feat(lots-<first>-<last>): <summary>`.
- Body, in French:
  - at the top, the decisions taken alone, to review;
  - one `Closes #<issue>` line per lot;
  - one section per lot: plan path, checked criteria, then its tests in the format of the `lot` skill (§5).
- Enable auto-merge (`gh pr merge --auto --merge`) as soon as the base is `dev`, at opening or once GitHub moves it there. Give the link. Never merge by hand.
- Close the lot issues once the PR is merged into `dev` (`Closes` does not close them there).
