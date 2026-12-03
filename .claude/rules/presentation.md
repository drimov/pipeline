---
paths:
  - "src/routes/**"
  - "src/components/**"
---

# Presentation layer

- Calls services only (`@/services/*-server`, types from `@/services/*-service`).
- Data through the route `loader` or a server function, never `useEffect`.
- No business logic: sorting, filtering and computations come from the service.
- shadcn components only (`pnpm dlx shadcn@latest add <name>`). If none fits, create one in `src/components/ui/` on their model (`cn`, theme tokens).
- Colors: theme token classes only (`bg-primary`, `text-muted-foreground`). New token in `src/styles.css`, light and dark.
- Every field has its `<Label>`, every image its `alt`.

## How to check

`vp check` and `vp test`. In review: no loading `useEffect`, no business logic, no native element shadcn could replace, no Tailwind palette color (`bg-red-500`).
