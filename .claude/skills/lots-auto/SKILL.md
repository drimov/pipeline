---
name: lots-auto
description: Chain the remaining lots of lots.md one after the other with the lot skill, autonomously, stopping only on a major anomaly, then open one single PR for all of them; the user merges. Use when the user types "/lots-auto" or asks to chain (enchaîner) the remaining lots.
---

# lots-auto · several lots in a row, one PR

The user delegates: no plan approval per lot, one PR at the end. Everything else follows the `lot` skill.
Argument: an optional range ($ARGUMENTS), e.g. `8-12`.

## 1. Scope

- The lots of `lots.md` in $ARGUMENTS, else every lot whose `lot` issue is still open (`gh issue list --label lot --state open`).
- In the order and with the dependencies given at the top of `lots.md`.

## 2. Branch

- One branch `lots/<first>-<last>`, from `dev` up to date, or from the branch of the last lot not merged yet.
- Never commit on `dev` or `main`.

## 3. Each lot, one after the other

Apply the `lot` skill, with these differences:

- Plan: write it to `doc/plans/plan-lot-N.md` and go on, without waiting for approval.
- TDD, `wire-entity`, verification: unchanged. One commit per lot, `feat(lot-N): <lot title>`; `vp check`, `vp test` and `vp run test:e2e` green before the next lot.
- No PR per lot.
- Record, per lot, the numbers of its tests (see the PR format below) and every decision taken alone.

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
  - one section per lot: plan path, checked criteria, then its tests exactly in this form:

    **Tests ajoutés : U unitaires, E end-to-end.**

    |                                               | Unitaires | End-to-end |
    | --------------------------------------------- | --------: | ---------: |
    | Au départ (avant l'implémentation) : en échec |     F / U |      F / E |
    | Après l'implémentation : passent              |     P / U |      P / E |

    Tests existants modifiés : M · supprimés : S. Tous les autres tests du projet restent verts.

    Then each added test with the criterion it proves, why a test did not fail at the start, each modified or removed test with why.
- Give the link. Never merge.
- Close the lot issues only after the user merged (the PR targets `dev`, so `Closes` does not close them).
