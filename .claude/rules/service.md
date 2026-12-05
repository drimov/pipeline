---
paths:
  - "src/services/**"
---

# Service layer

- All business rules live here; `*.functions.ts` only call a service.
- Dependencies (repositories, clock) injected through Effect v4 [services](https://effect.website/docs/v4/requirements-management/services) and [layers](https://effect.website/docs/v4/requirements-management/layers).
- With authentication, a global function middleware guards server functions; `beforeLoad` only guards pages.
- Test first, on the fake repositories, without a database.

## How to check

`vp check`, `vp test --coverage` (100% on `*.service.ts`). In review: test written first.
