---
paths:
  - "src/**/__tests__/**"
  - "e2e/**"
---

# Tests

- Next to the code, in `__tests__/`; Playwright in `e2e/`, one spec per lot, only for the browser → server function → browser path.
- Screen tests run the real service on the fake repositories (`*.functions` mocked to call it), never a database.
- Time frozen with `TestClock` from `effect/testing` (v4 path).
- e2e helpers in shared `e2e/` modules, not copied into each spec.

## How to check

`vp test`, `vp run test:e2e`. In review: no database in screen tests, no copied e2e helper.
