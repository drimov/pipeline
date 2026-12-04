---
paths:
  - "src/**"
  - "e2e/**"
---

# Naming conventions

- File and folder names in lowercase kebab-case (`record-form.tsx`).
- A dot before the role in service-layer files: `<name>.service.ts`, `<name>.functions.ts` (`createServerFn`), `<name>.validator.ts`.
- Same in the data layer: `<name>.repository.ts`, its fake `<name>.repository.fake.ts`.
- Tests: `<file>.test.ts(x)`, in the `__tests__` folder next to the file (`record.service.test.ts`).
- In code: components in PascalCase (`RecordForm`), hooks `useX` in a `use-x.ts` file.
- Forms: `<name>-form.tsx`, no `.form` suffix (shadcn convention: `login-form.tsx`).
- `.server.ts` only for code never imported by the client: TanStack Start blocks `**/*.server.*` from the client bundle.

## How to check

`vp check`. In review: no uppercase in a folder name, no `.server.ts` imported by a route or component.
