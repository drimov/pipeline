---
paths:
  - "src/routes/**"
  - "src/components/**"
---

# Presentation layer

- Calls services only (`@/services/*.functions`, types from `@/services/*.service`, schemas from `@/services/*.validator`).
- Data through the route `loader` or a server function, never `useEffect`.
- No business logic: sorting, filtering and computations come from the service.
- shadcn components only, in `src/components/ui/` (`pnpm dlx shadcn@latest add <name>`). If none fits, create one there on their model (`cn`, theme tokens).
- Custom components live next to the route that uses them, in a `-components/` folder (the `-` prefix keeps it out of routing). The index route sits in a group folder such as `(kanban)/` to get its own. Components shared by several routes go in `src/routes/-components/`.
- Colors: theme token classes only (`bg-primary`, `text-muted-foreground`). New token in `src/styles.css`, light and dark.
- Every field has its `<Label>`, every image its `alt`.

## How to check

`vp check` and `vp test`. `vp lint` enforces: no `@/data` import (`no-restricted-imports`), no `style` prop (`react/forbid-dom-props`), no native `button`, `input`, `select`, `textarea`, `label`, `dialog` outside `src/components/ui/` (`react/forbid-elements`), `<Label>` and `alt` (`jsx-a11y`). In review: no loading `useEffect`, no business logic, no other native element shadcn could replace, no Tailwind palette color (`bg-red-500`).
