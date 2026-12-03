# Pipeline

Mini CRM for freelancers and sole proprietors. See [INTENT.md](./INTENT.md).

## Stack

TanStack Start · React · TypeScript · Tailwind CSS · shadcn/ui · SQLite (`node:sqlite`) · Drizzle · Effect · Vite+ · pnpm

## Getting started

```bash
vp install
vp run dev
```

The `pipeline.db` database is created on first run, and the migrations in `drizzle/` are applied to it.

## Commands

| Command              | Purpose                                                                    |
| -------------------- | -------------------------------------------------------------------------- |
| `vp run dev`         | Development server (port 3000)                                             |
| `vp check`           | Formatting, lint and type checking                                         |
| `vp test`            | Tests                                                                      |
| `vp test --coverage` | Tests with coverage (100% required on services)                            |
| `vp run db:generate` | Generates a migration in `drizzle/` after a change to `src/data/schema.ts` |

## Architecture

Three layers, each importing only the one below: presentation (`src/routes/`, `src/components/`) → service (`src/services/`) → data (`src/data/`). Each layer's rules live in `.claude/rules/`; forbidden imports are blocked by `vp check`.

## Branches

- `main`: default branch, stable.
- `dev`: working branch, ahead of `main`. Each feature is merged into `dev`.
