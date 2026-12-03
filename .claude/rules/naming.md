---
paths:
  - "src/**"
  - "e2e/**"
---

# Naming conventions

- File and folder names in lowercase kebab-case (`record-form.tsx`).
- A dot before the role in service-layer files: `<name>.service.ts`, `<name>.functions.ts` (`createServerFn`), `<name>.validator.ts`.
- `.server.ts` only for code never imported by the client: TanStack Start blocks `**/*.server.*` from the client bundle.

## How to check

`vp lint` enforces kebab-case file names (`unicorn/filename-case`) and keeps `createServerFn` in `*.functions.ts`, `Schema` in `*.validator.ts` (`no-restricted-imports`). In review: no uppercase in a folder name, no `.server.ts` imported by a route or component.
