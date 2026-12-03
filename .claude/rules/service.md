---
paths:
  - "src/services/**"
---

# Service layer

- Holds all business rules.
- Receives its repository and the current date as parameters.
- `*-server.ts` files inject `get<Name>Repository()`, with no business logic, and validate inputs: `.validator(Schema.toStandardSchemaV1(MySchema))`.
- Test written before the code, in isolation with the repository's fake (provided by `src/data/`), no database.

## How to check

`vp check` and `vp test --coverage`. In review: test written before the code.
