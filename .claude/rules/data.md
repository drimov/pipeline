---
paths:
  - "src/data/**"
---

# Data layer

- Only layer that talks to the database, through Drizzle (`drizzle-orm/node-sqlite`).
- Schema in `src/data/schema.ts`, then `vp run db:generate`. Never write or edit a migration by hand.
- Repositories hold no business rules: interface, Drizzle implementation, `get<Name>Repository()` (wired to the shared database), and an in-memory fake implementing the interface for service tests.
- One test suite (contract) runs against both the fake and the Drizzle implementation on `openDatabase(":memory:")`, so the fake cannot drift from the real one.
- Multi-query writes in `db.transaction()`. Cascading deletes declared in the schema (`onDelete: "cascade"`).
- Raw SQL (``sql`…` ``) only when the query builder can't express it.

## How to check

`vp check` and `vp test`. `vp lint` enforces: no import from services, components or routes (`no-restricted-imports`). In review: a transaction around every multi-query write, no migration edited.
