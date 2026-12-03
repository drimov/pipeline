---
paths:
  - "src/routes/**"
  - "src/components/**"
  - "src/services/**"
---

# Validation

- Effect Schema only, on the client (forms) and on the server (server function inputs).
- Forms validate on the client before sending, then the server validates again: both use the same schema.
- Schemas live in `src/services/<name>.validator.ts`, which also exports their Standard Schema for `.validator()`.

## How to check

`vp check`. In review: no validation without Effect Schema, forms validate before sending.
