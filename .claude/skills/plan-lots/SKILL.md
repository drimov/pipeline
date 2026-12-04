---
name: plan-lots
description: Derive the lots from INTENT.md, backed by the validated mockups, write them in lots.md, then send them to GitHub with the backlog skill. Use after the mockups skill, when the user types "/plan-lots", or asks to define or redo the lots.
---

# plan-lots · from the spec to the lots

Runs after the `mockups` skill. The lots come from `INTENT.md`; the mockups back them with screens and data.

## 1. Read

- `INTENT.md`: the source of the lots.
- The mockups: the routes in `src/routes/`, the entities and fields in `src/data/*.repository.ts`, and which repositories are still in memory (they import `./fakes/`).
- `lots.md` if it exists: its format is the model, done lots are kept as they are.

## 2. Propose

- One lot = one thing the user does end to end, small enough for one PR.
- Each lot, in the `lots.md` format:
  - `## Lot N · <title starting with a verb>`;
  - the user journey, in French;
  - the input rules if any;
  - its screens (routes) and the entities it wires to real data;
  - acceptance criteria as `- [ ]` checkboxes, "Étant donné …, quand …, alors …".
- The order at the top, with the dependencies (`9 après 6`).
- Nothing in `INTENT.md` without a lot, no lot outside `INTENT.md`: flag any gap.
- STOP: the user validates the split.

## 3. Write and send

- Write `lots.md`.
- Run the `backlog` skill: one issue per new lot, label `lot`, titled as in `lots.md`.

Next step: the `lot` skill on the first lot.
