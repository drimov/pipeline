---
name: next
description: Find where the project stands in its process (intent, design system, mockups, lots, backlog, lot by lot) and run the next skill, stopping at every validation point. Use when the user types "/next", or asks what to do next or to continue the project.
---

# next · the next step of the project

The chain, from the spec to the code:

0. `intent`: the spec drafted in French with the user, validated, then written in English in `INTENT.md`. Everything below derives from it.
1. `design-system`: three proposals on a canvas, one validated, then `src/styles.css` and `/design-system`.
2. `mockups`: every screen coded, on in-memory fakes.
3. `plan-lots`: the lots from `INTENT.md`, backed by the mockups, in `lots.md`; then `backlog` sends them to GitHub.
4. `lot N`, lot by lot: plan, `wire-entity` for each fake it replaces, TDD, e2e, PR.

Alongside: `enforce-rules` when a file in `.claude/rules/` changed; `setup-oxc` when the `fmt` or `lint` block is missing.

## 1. Read the state

| Signal                                                                 | Means                                             |
| ---------------------------------------------------------------------- | ------------------------------------------------- |
| No `INTENT.md`, or empty                                               | step 0: `intent`                                  |
| The user wants to add or change what the product does                  | step 0: `intent` (update)                         |
| `INTENT.md` changed after `lots.md` (`git log`)                        | `mockups` for new screens, `plan-lots`, `backlog` |
| No design system validated by the user (ask if unsure)                 | step 1                                            |
| Screens of `INTENT.md` without a route                                 | step 2                                            |
| No `lots.md`, or lots missing for screens or parts of `INTENT.md`      | step 3                                            |
| A lot in `lots.md` without its issue: `gh issue list --label lot`      | `backlog`                                         |
| Open lot issues                                                        | step 4 on the first one in the order of `lots.md` |
| A fake still wired in `src/services/*.functions.ts` (`createInMemory`) | its lot is not done yet                           |
| `.claude/rules/` changed since the last `enforce-rules` (`git log`)    | `enforce-rules` first                             |

## 2. Confirm, then run

- Tell the user in one line where the project stands and which skill comes next.
- STOP: the user confirms (or picks another step).
- Run that skill. It keeps its own validation points: never run two steps in a row without the user.
