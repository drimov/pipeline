---
paths:
  - "src/routes/**"
  - "src/components/**"
---

# Presentation layer

- Data through the route `loader` or a server function.
- No business logic (sorting, filtering, computing): the service returns it ready to show.
- shadcn components only; if none fits, add one to `src/components/ui/` on their model.
- Components used by one route in its `-components/` folder; shared ones in `src/routes/-components/`.
- Theme token classes only; a new token goes in `src/styles.css`, light and dark.
- UI labels in one shared module.
- After a mutation: error → `toast.error(error.message)`, success → `toast.success`, then `router.invalidate()`.

## How to check

`vp check`, `vp test`. In review: no business logic, no Tailwind palette color.
