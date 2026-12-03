---
paths:
  - "src/**"
  - "e2e/**"
---

# Naming conventions

- File and folder names in lowercase kebab-case (`record-form.tsx`).
- A dot before the role in service-layer files: `<name>.service.ts`, `<name>.functions.ts` (`createServerFn`), `<name>.validator.ts`.
- Forms: `<name>-form.tsx`, no `.form` suffix (shadcn convention: `login-form.tsx`).
- `.server.ts` only for code never imported by the client: TanStack Start blocks `**/*.server.*` from the client bundle.

## How to check

`vp check`. In review: no uppercase in a folder name, no `.server.ts` imported by a route or component.
