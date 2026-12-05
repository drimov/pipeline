---
name: mockups
description: Code every screen of the validated prototype at once, as real routes on static fixtures, matching the prototype screen for screen, before any lot. Use after the intent skill, when the user types "/mockups", or asks for the mockups or the screens of the application.
---

# mockups · the prototype's screens, coded

Runs once, after `intent` and before the lots. Presentation only: each screen matches the prototype one to one, without its interactions. No repository, service, validator or server function: each lot builds them test first, so its tests fail before the code.
Read `INTENT.md`, the validated prototype (README "Visuals" table, sources in `doc/visuels/prototype/project/`) and `.claude/rules/` first.

## 1. Screens, validated first

- List every screen and its route, and on each one what is shown and entered: entities, fields (type, required or optional, enum values), actions.
- STOP: the user validates the list. It is the input of the lots.

## 2. Screens

- Port each screen element by element from the prototype source, never from a summary:
  - first a checklist per screen: every block in order with its values (font, size, color token, spacing, border, height) and its states, on desktop, tablet and phone; it is the brief when a screen is delegated to an agent;
  - build, then tick each line against screenshots at the three widths.
- Components take their data as props. The route `loader` returns static fixtures from `-components/<screen>.fixtures.ts`: realistic French rows covering the states shown (empty, long text, every enum value), written in display order, no computation.
- Forms and action buttons are shown and do nothing.
- A screen that cannot match the prototype: say so and ask, never diverge silently.
- Tests first: one jsdom test per screen, on what it displays.

## 3. Verify

- `vp check`, `vp test`.
- `vp dev`: every screen opens and navigates at the three widths, as on the prototype.
- No commit unless the user asks.

Next step: the `plan-lots` skill.
