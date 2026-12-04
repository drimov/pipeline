---
name: mockups
description: Code every screen of the validated prototype at once, as real routes wired to in-memory fake data, following INTENT.md and the design system, before any lot. Use after the intent skill, when the user types "/mockups", or asks for the mockups or the screens of the application.
---

# mockups · the prototype, coded, on fake data

Runs once, after the `intent` skill and before the lots. Each lot then replaces the fake data of its screens with real data.
Read `INTENT.md`, the validated prototype (link in the README "Visuals" table, sources in `doc/visuels/prototype/project/`) and `.claude/rules/` first. The prototype gives the screens, their layout on desktop, tablet and phone, and their interactions; `INTENT.md` gives the rules. Everything follows the rules: three layers, naming, validation, presentation.

## 1. Screens and data, validated first

- From the prototype and `INTENT.md`, list:
  - every screen and its route (file-based routing in `src/routes/`);
  - on each screen, what is shown and entered: the entities and their fields (name, type, required or optional, enum values), the actions.
- STOP: the user validates the list. These entities and fields are the input of every lot.

## 2. Data: fake only

For each entity, in `src/data/`:

- `fakes/<name>.seed.ts`: only the fake data, `<name>Seed`: realistic rows, in French, covering the states the screens show (empty, long text, every enum value), dates relative to today.
- `<name>.repository.ts`: the entity type, written by hand (the lot replaces it with `typeof <table>.$inferSelect`), the `<Name>Repository` interface, and the app's implementation: in memory over the seed, behind `get<Name>Repository()`. The lot re-implements this file with Drizzle; nothing else changes.
- `<name>.repository.fake.ts`: `createInMemory<Name>Repository(rows = [])`, implementing the interface, for tests only: never imported by app code.
- No table, no migration: the lot creates them.

## 3. Service and server functions

- `<name>.validator.ts`: the Effect schema, its Standard Schema, `decode<Name>Input`.
- `<name>.service.ts`: `create<Name>Service(repository, now)`, with what the screens need (lists, sorting, filtering), so the presentation holds no logic.
- `<name>.functions.ts`: `createServerFn`, on `get<Name>Repository()`.
- Tests first: validator and service, with the test fake.

## 4. Screens

- Port each screen element by element from the prototype source (`doc/visuels/prototype/project/`), never from a summary:
  - first write the screen's checklist: every block in order, with its classes' values (font, size, color token, spacing, border, height) and its behaviors (states, buttons, what each action does), for desktop, tablet and phone;
  - this checklist is the brief when a screen is delegated to an agent;
  - build, then tick each line against the rendered screen (screenshots at the three widths); a screen is done when every line is ticked.
- Every route, with its components in `-components/`, shadcn components only (`pnpm dlx shadcn@latest add <name>` when one is missing), theme tokens only.
- A screen that cannot match the prototype (component, rule): say so and ask, never diverge silently.
- Data through the route `loader`, forms validated on the client with the validator.
- Tests first: one jsdom test per screen, on the service with the test fake.

## 5. Verify

- `vp check` and `vp test` pass.
- `vp dev`: every screen opens and navigates, on desktop, tablet and phone widths, as on the prototype. The in-memory data resets on each server restart: expected.
- No commit unless the user asks.

Next step: the `plan-lots` skill.
