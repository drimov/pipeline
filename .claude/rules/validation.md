---
paths:
  - "src/routes/**"
  - "src/components/**"
  - "src/services/**"
---

# Validation

- Effect Schema only, on the client (forms) and on the server (server function inputs).
- Schemas live in `src/services/<name>.validator.ts`, which also exports their Standard Schema for `.validator()`.

## How to check

`vp lint` forbids importing `Schema` outside `*.validator.ts`. In review: no validation without Effect Schema.
