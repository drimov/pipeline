---
name: wire-entity
description: Re-implement an entity's repository (in memory since the mockups skill) with real data - Drizzle table, contract test, migration, dev seed. Use from the lot skill when a lot needs real data for an entity, or when the user types "/wire-entity <name>".
---

# wire-entity · from in-memory to real data

Argument: the entity name in kebab-case ($ARGUMENTS), e.g. `deal`. `<name>` below, `<Name>` in PascalCase.
Starting point, made by the `mockups` skill: in `src/data/`, `<name>.repository.ts` (type, `<Name>Repository` interface, in-memory implementation over `fakes/<name>.seed.ts` behind `get<Name>Repository()`) and the test fake `<name>.repository.fake.ts`; the validator, the service and `<name>.functions.ts` calling `get<Name>Repository()`. If one is missing, the mockups step was skipped: ask the user.
Model: the former `record` entity (`git show 9a8c0fb:src/data/record.repository.ts`, and its contract test `src/data/__tests__/record.repository.test.ts` at the same commit). Read `.claude/rules/` first.

## 1. Contract test first (red)

- `src/data/__tests__/<name>.repository.test.ts`: `describe.each` over the test fake and Drizzle on `openDatabase(":memory:")`. Every method of the interface.
- `vp test`: the Drizzle side fails. Keep the red output.

## 2. Real data

- `src/data/schema.ts`: the table, with the fields of the entity type. `id` as `crypto.randomUUID()`, dates as `integer({ mode: "timestamp_ms" })`, enums as `text({ enum })`.
- `src/data/<name>.repository.ts`: re-implemented. The hand-written type becomes `typeof <table>.$inferSelect`; `create<Name>Repository(db)` and `get<Name>Repository()` on the shared database replace the in-memory implementation, which no longer imports the seed. No business rule.
- `vp run db:generate`: the migration is generated, never written by hand.
- `vp test`: the contract passes on both sides.

## 3. Dev data

- `src/data/fakes/<name>.seed.ts` stays: the `db:seed` script loads it into `pipeline.db` for development. The first lot that wires an entity creates that script; the next ones add their seed to it.
- The test fake stays: service and screen tests use it.
- `src/services/<name>.functions.ts`, the service and the screens do not change.
- `vp check`, `vp test` and `vp run test:e2e` pass.

No commit: the lot makes one commit.
