---
name: mockups
description: Build every screen of the application at once, as real coded routes wired to in-memory fake data, from INTENT.md and the chosen design system, before any lot. Use when the user types "/mockups", or asks for the mockups or the screens of the application.
---

# mockups · every screen, coded, on fake data

Runs once, after the `design-system` skill and before the lots. Each lot then replaces the fake data of its screens with real data.
Read `INTENT.md` and `.claude/rules/` first. Everything follows the rules: three layers, naming, validation, presentation.

## 1. Screens and data, validated first

- From `INTENT.md`, list:
  - every screen and its route (file-based routing in `src/routes/`);
  - on each screen, what is shown and entered: the entities and their fields (name, type, required or optional, enum values), the actions.
- STOP: the user validates the list. These entities and fields are the input of every lot.

## 2. Data: fake only

For each entity, in `src/data/`:

- `<name>.repository.ts`: the entity type, written by hand (the lot replaces it with `typeof <table>.$inferSelect`), and the `<Name>Repository` interface. No Drizzle yet.
- `<name>.repository.fake.ts`: `createInMemory<Name>Repository(seed = [])`, and `<name>Seed`: a few realistic rows, in French, covering the states the screens show (empty, long text, every enum value).
- No table, no migration: the lot creates them.

## 3. Service and server functions

- `<name>.validator.ts`: the Effect schema, its Standard Schema, `decode<Name>Input`.
- `<name>.service.ts`: `create<Name>Service(repository, now)`, with what the screens need (lists, sorting, filtering), so the presentation holds no logic.
- `<name>.functions.ts`: `createServerFn`, on one module-level fake: `createInMemory<Name>Repository(<name>Seed)`. The lot swaps it for `get<Name>Repository()`.
- Tests first: validator and service, with the fake.

## 4. Screens

- Every route, with its components in `-components/`, shadcn components only (`pnpm dlx shadcn@latest add <name>` when one is missing), theme tokens only.
- Data through the route `loader`, forms validated on the client with the validator.
- Tests first: one jsdom test per screen, on the service with the fake, like `kanban.test.tsx`.

## 5. Verify

- `vp check` and `vp test` pass.
- `vp dev`: every screen opens and navigates. The fake resets on each server restart: expected.
- Optional, if the user wants to compare layouts of a screen before coding it: a design canvas, made and iterated as in the `design-system` skill (artifacts `guide` with `intent: "design"`, comments), versioned if the user wants it, following `.claude/rules/visuals.md` (`doc/visuels/mockups/` or a screen name: the lots do not exist yet).
- No commit unless the user asks.

Next step: the `plan-lots` skill.
