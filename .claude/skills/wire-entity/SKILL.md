---
name: wire-entity
description: Replace an entity's in-memory fake (made by the mockups skill) with real data - Drizzle table, repository, contract test, migration, then swap it in the server functions. Use from the lot skill when a lot needs real data for an entity, or when the user types "/wire-entity <name>".
---

# wire-entity · from fake to real data

Argument: the entity name in kebab-case ($ARGUMENTS), e.g. `deal`. `<name>` below, `<Name>` in PascalCase.
Starting point, made by the `mockups` skill: the entity type and `<Name>Repository` interface in `src/data/<name>.repository.ts`, the fake in `<name>.repository.fake.ts`, the validator, the service and `<name>.functions.ts` wired to the fake. If one is missing, the mockups step was skipped: ask the user.
Model: the `record` entity. Read `.claude/rules/` first.

## 1. Contract test first (red)

- `src/data/__tests__/<name>.repository.test.ts`: `describe.each` over the fake and Drizzle on `openDatabase(":memory:")`, like `record.repository.test.ts`. Every method of the interface.
- `vp test`: the Drizzle side fails. Keep the red output.

## 2. Real data

- `src/data/schema.ts`: the table, with the fields of the entity type. `id` as `crypto.randomUUID()`, dates as `integer({ mode: "timestamp_ms" })`, enums as `text({ enum })`.
- `src/data/<name>.repository.ts`: the hand-written type becomes `typeof <table>.$inferSelect`; add `create<Name>Repository(db)` and `get<Name>Repository()`. No business rule.
- `vp run db:generate`: the migration is generated, never written by hand.
- `vp test`: the contract passes on both sides.

## 3. Swap the fake

- `src/services/<name>.functions.ts`: the module-level fake becomes `get<Name>Repository()`. Nothing else changes: the screens and the service stay as they are.
- The fake and its seed stay: tests use them.
- `vp check`, `vp test` and `vp run test:e2e` pass.

No commit: the lot makes one commit.
