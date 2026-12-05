---
paths:
  - "src/routes/**"
  - "src/components/**"
  - "src/services/**"
---

# Validation

- Effect Schema only. A form and its server function share one schema: checked on the client before sending, then on the server.
- Server functions take its [Standard Schema (v4)](https://effect.website/docs/v4/schema/standard-schema).

## How to check

`vp check`. In review: forms validate before sending.
