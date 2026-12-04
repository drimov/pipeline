---
paths:
  - "src/data/**"
---

# Data layer

- Only layer that talks to the database, through Drizzle (`drizzle-orm/node-sqlite`).
- Schema in `src/data/schema.ts`, then `vp run db:generate`. Never write or edit a migration by hand.
- Repositories hold no business rules: interface, Drizzle implementation, `get<Name>Repository()` (wired to the shared database), and an in-memory fake implementing the interface, `<name>.repository.fake.ts`, for tests only (never imported by app code).
- Fake data lives in `src/data/fakes/<name>.seed.ts`: served in memory by the repository until its lot wires it, then loaded into the development database by `db:seed`.
- One test suite (contract) runs against both the fake and the Drizzle implementation on `openDatabase(":memory:")`, so the fake cannot drift from the real one.
- Multi-query writes in `db.transaction()`. Cascading deletes declared in the schema (`onDelete: "cascade"`).
- Raw SQL (``sql`…` ``) only when the query builder can't express it.

## How to check

`vp check` (lint blocks importing a `*.repository.fake` outside tests, and `@/data/fakes/*` from services and routes) and `vp test`. In review: a transaction around every multi-query write, no migration edited.
