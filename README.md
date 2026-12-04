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

| Command              | Purpose                                                                                     |
| -------------------- | ------------------------------------------------------------------------------------------- |
| `vp run dev`         | Development server (port 3000)                                                              |
| `vp check`           | Formatting, lint and type checking                                                          |
| `vp test`            | Tests                                                                                       |
| `vp test --coverage` | Tests with coverage (100% required on services)                                             |
| `vp run test:e2e`    | End-to-end tests (Playwright, `e2e/`) on a dev server (port 3100) with a throwaway database |
| `vp run db:generate` | Generates a migration in `drizzle/` after a change to `src/data/schema.ts`                  |

Before the first end-to-end run, install the browser: `vp exec playwright install chromium`.

## Visuals

The product starts as a clickable prototype; design proposals (prototype, design system, lots) are drawn on a Claude design canvas. Their sources can be versioned in `doc/visuels/<name>/project/` (`canvas.json` plus one `.dc.html` per artboard, see `.claude/rules/visuals.md`) to track how the design evolves. These files need the canvas runtime: open the canvas instead.

| Visual      | Canvas                                            |
| ----------- | ------------------------------------------------- |
| `prototype` | https://claude.ai/artifact/BtLSoKWz3yGW1YQiwv5Xvc |
| `lot-1`     | https://claude.ai/artifact/VkkVxs1hn8hQUZuwS2v4vz |

```bash
start https://claude.ai/artifact/VkkVxs1hn8hQUZuwS2v4vz   # Windows
open https://claude.ai/artifact/VkkVxs1hn8hQUZuwS2v4vz    # macOS
```

The canvas is private to its owner until shared. Edits made directly on the canvas are not copied back to `doc/visuels/` automatically.

## Architecture

Three layers, each importing only the one below: presentation (`src/routes/`, `src/components/ui/`) → service (`src/services/`) → data (`src/data/`). Each layer's rules live in `.claude/rules/`; forbidden imports are blocked by `vp check`.

## Branches

- `main`: default branch, stable.
- `dev`: working branch, ahead of `main`. Each feature is merged into `dev`.
