# Pipeline

Mini CRM for freelancers and sole proprietors. See [INTENT.md](./INTENT.md).

## Stack

TanStack Start · React · TypeScript · Tailwind CSS · shadcn/ui · SQLite (libSQL: local file, Turso in production) · Drizzle · Nitro · Effect · Vite+ · pnpm

## Getting started

```bash
vp install
vp run dev
```

The `pipeline.db` database (or the database named by `TURSO_DATABASE_URL`) is created on first run. The migrations in `drizzle/` are applied when the server opens a local database (`file:` or `:memory:`); a Turso database is migrated with `vp run db:migrate`.

## Deployment

Vercel with the Nitro plugin of TanStack Start, and the database on Turso. `vp build` writes the Nitro output to `.output/` (on Vercel, Nitro switches to its Vercel preset on its own); `vp run start` serves a local build. Before a deployment that adds a migration, apply it to Turso, with the database's values in the environment:

```powershell
$env:TURSO_DATABASE_URL = "<libsql://…>"; $env:TURSO_AUTH_TOKEN = "<token>"; vp run db:migrate
```

| Variable             | Purpose                                                                     |
| -------------------- | --------------------------------------------------------------------------- |
| `TURSO_DATABASE_URL` | Database URL: `libsql://…` on Turso; defaults to `file:pipeline.db` locally |
| `TURSO_AUTH_TOKEN`   | Turso database token; not needed for a local file                           |

## Authentication

Off by default in development and tests (`NODE_ENV=development` or `test`, set by `vp dev` and Vitest): the app opens without signing in. Anywhere else, including when `NODE_ENV` is unset, `AUTH_ENABLED` is required: without it every request is refused. To turn it on, copy `.env.example` to `.env.local` (git-ignored, never committed), fill in these variables and restart the server:

| Variable                      | Purpose                                                                                                                                                  |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AUTH_ENABLED`                | `true` turns authentication on; `false` turns it off; absent, it is off in development and tests, and every request is refused elsewhere                 |
| `AUTH_EMAIL`                  | Email of the single account                                                                                                                              |
| `AUTH_PASSWORD`               | Its password, at least 8 characters with a lowercase, an uppercase, a digit and a special character; hashed by Better Auth when the server starts        |
| `BETTER_AUTH_SECRET`          | Secret that signs the session cookies, at least 32 random characters                                                                                     |
| `BETTER_AUTH_URL`             | Public URL of the app, e.g. `http://localhost:3000` (Better Auth checks request origins against it)                                                      |
| `BETTER_AUTH_TRUSTED_PROXIES` | Comma-separated addresses of the reverse proxies in front of the app; without it, the sign-in limit trusts the `X-Forwarded-For` header the client sends |

Generate the secret with `node -e "console.log(crypto.randomBytes(32).toString('base64'))"`.

On, every page asks to sign in and every server function refuses a call without a session. The account is the configured one only: created when missing, its password reset when `AUTH_PASSWORD` changes (which signs out its sessions), any other account removed. No sign-up, no password reset, and the account routes Better Auth would otherwise expose (change password or email, update or delete the user, revoke sessions) are closed. Sign-in attempts are rate limited by Better Auth (3 per 10 seconds per client address); behind your own reverse proxy, set `BETTER_AUTH_TRUSTED_PROXIES` and have the proxy overwrite `X-Forwarded-For` with the real client address. On Vercel, leave it unset: Vercel already overwrites `X-Forwarded-For` with the client address. Server functions refuse cross-site requests (TanStack Start CSRF middleware).

## Commands

| Command              | Purpose                                                                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `vp run dev`         | Development server (port 3000)                                                                                                                          |
| `vp check`           | Formatting, lint and type checking                                                                                                                      |
| `vp test`            | Tests                                                                                                                                                   |
| `vp test --coverage` | Tests with coverage (100% required on services)                                                                                                         |
| `vp run test:e2e`    | End-to-end tests (Playwright, `e2e/`) on two dev servers with throwaway databases: authentication off (port 3100, or `E2E_PORT`) and on (the next port) |
| `vp run db:generate` | Generates a migration in `drizzle/` after a change to `src/data/schema.ts`                                                                              |
| `vp run db:migrate`  | Applies the migrations of `drizzle/` to the database of `TURSO_DATABASE_URL` (Turso, before a deployment)                                               |
| `vp run db:reset`    | Empties the people, history and signatures of the database of `TURSO_DATABASE_URL` (the account is kept)                                                |
| `vp run db:seed`     | Replaces them with the demo data of `src/data/fakes/`                                                                                                   |
| `vp run start`       | Serves the production build (`vp build` first)                                                                                                          |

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

- `main`: stable.
- `dev`: default and working branch, ahead of `main`. Each feature is merged into `dev`.

## CI

The `ci` workflow (`.github/workflows/ci.yml`) runs on every PR to `dev` or `main`: job `check` (`vp check`, `vp test`) and job `e2e` (`vp run test:e2e` on Chromium, split into 4 parallel `e2e-shard` jobs; `e2e` passes once all of them do). Both are required on `dev`, beside `review-agent`: a PR whose tests fail never merges, whatever the review says. Dependabot keeps the workflow's actions up to date.

## PR review and Dependabot

Every PR to `dev` (opened, updated or marked ready, not drafts) fires the `pr-review-dev` cloud task: it runs the review circuit of `CLAUDE.md`, pushes `fix(review)` commits on the PR's branch, then signs off with a `review-agent: success <sha>` comment; the `review-signoff` workflow (`.github/workflows/`) turns it into the required `review-agent` status, and auto-merge lands the PR. A local Claude session may sign off the same way after running the circuit; an unreviewed head stays blocked. Pull before going on with a PR you opened: the task may have pushed to it. Each merge into `dev` fires the task too: it unblocks the open PRs left in conflict (`@dependabot rebase`, or `dev` merged in with `pnpm-lock.yaml` regenerated by `pnpm install`). It also runs every Tuesday at 09:00 (Asia/Dubai) to pick up a PR that no event reached. After 3 `fix(review)` commits on a PR it stops and leaves the remaining findings to you.

Dependabot opens its PRs to `dev` (`.github/dependabot.yml`; security updates follow the default branch, `dev`): one weekly PR for all minor and patch updates, one per major update, so that fewer PRs conflict over the lockfile. The same task first completes them if a rule requires it and runs the checks and unit tests; on failure it comments the PR and opens a `bug` issue, without merging. Once that issue is fixed, comment `@dependabot recreate` on the blocked PR: Dependabot rebuilds the PR, which fires a new run. Set up with the `setup-dependabot` skill.

Requires GitHub connected to the Claude account (`/web-setup`) and the Claude GitHub App installed on this repo: without it, GitHub delivers no PR event and the task never fires.

To disable it: on claude.ai, open Code, then Routines, choose `pr-review-dev`, then switch it off or remove its GitHub trigger.

## Issue fixes

Every issue opened with the `bug` or `review` label fires the `issue-fix-dev` cloud task: it fixes the issue in TDD on a `fix/issue-<n>` branch, runs the checks and unit tests, and opens a PR to `dev` with `Closes #<n>`; the PR then goes through the review circuit above. It leaves `lot` issues alone, and issues found while fixing another issue; when the fix needs a product decision, it asks on the issue instead. An issue labelled after it was opened does not fire it.

To disable it: on claude.ai, open Code, then Routines, choose `issue-fix-dev`, then switch it off or remove its GitHub trigger.
