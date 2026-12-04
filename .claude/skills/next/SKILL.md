---
name: next
description: Find where the project stands in its process (prototype, intent, design system, mockups, lots, backlog, lot by lot) and run the next skill, stopping at every validation point. Use when the user types "/next", or asks what to do next or to continue the project.
---

# next · the next step of the project

The chain, from the visual to the code:

0. `design-system`: three proposals on a canvas, one validated, then `src/styles.css` and `/design-system`.
1. `prototype`: the whole app on a design canvas in that design system, clickable, on desktop, tablet and phone, iterated until the user validates it. Everything below derives from it.
2. `intent`: what the prototype shows, plus the rules it cannot show, drafted in French, validated, then written in English in `INTENT.md`.
3. `mockups`: every screen of the prototype coded, on in-memory data.
4. `plan-lots`: the lots from `INTENT.md`, backed by the mockups, in `lots.md`; then `backlog` sends them to GitHub.
5. `lot N`, lot by lot: plan, `wire-entity` for each entity it wires, TDD, e2e, PR.

A product change follows the same chain from the top: `prototype` (update), `intent` (update), then `mockups` and `plan-lots` for what changed.

Alongside: `enforce-rules` when a file in `.claude/rules/` changed; `setup-oxc` when the `fmt` or `lint` block is missing.

Several lots in a row, autonomously, with one PR: the `lots-auto` skill.

## 1. Read the state

| Signal                                                                       | Means                                             |
| ---------------------------------------------------------------------------- | ------------------------------------------------- |
| No design system validated by the user (ask if unsure)                       | step 0: `design-system`                           |
| No prototype in the README "Visuals" table, or not validated (ask)           | step 1: `prototype`                               |
| The user wants to add or change what the product does                        | step 1: `prototype` (update), then `intent`       |
| Prototype newer than `INTENT.md`, or `INTENT.md` missing                     | step 2: `intent`                                  |
| `INTENT.md` changed after `lots.md` (`git log`)                              | `mockups` for new screens, `plan-lots`, `backlog` |
| Screens of the prototype without a route                                     | step 3                                            |
| No `lots.md`, or lots missing for screens or parts of `INTENT.md`            | step 4                                            |
| A lot in `lots.md` without its issue: `gh issue list --label lot`            | `backlog`                                         |
| Open lot issues                                                              | step 5 on the first one in the order of `lots.md` |
| A repository still in memory (`src/data/*.repository.ts` imports `./fakes/`) | its lot is not done yet                           |
| `.claude/rules/` changed since the last `enforce-rules` (`git log`)          | `enforce-rules` first                             |

## 2. Confirm, then run

- Tell the user in one line where the project stands and which skill comes next.
- STOP: the user confirms (or picks another step).
- Run that skill. It keeps its own validation points: never run two steps in a row without the user.
