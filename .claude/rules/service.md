---
paths:
  - "src/services/**"
---

# Service layer

- Holds all business rules.
- Receives its repository and the current date as parameters.
- `*.functions.ts` files inject `get<Name>Repository()`, with no business logic, and validate inputs with the Standard Schema exported by `*.validator.ts`: `.validator(<name>InputValidator)`.
- Test written before the code, in isolation with the repository's fake (provided by `src/data/`), no database.

## How to check

`vp check` and `vp test --coverage` (100% on `*.service.ts`). In review: test written before the code.
