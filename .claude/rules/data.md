---
paths:
  - "src/data/**"
---

# Data layer

- Repositories hold no business rules.
- Each repository has an in-memory fake for tests, kept in line with the real one by a contract test run against both.
- Fake data in `src/data/fakes/`, loaded into the dev database by `db:seed`.
- Migrations only generated (`vp run db:generate`), never edited by hand.
- Multi-query writes in a transaction.

## How to check

`vp check`, `vp test`. In review: transactions, no migration edited.
