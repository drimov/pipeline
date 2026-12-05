# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Read INTENT.md before any work: it is the product spec (domain rules, acceptance criteria) and their single source of truth, so don't restate them here.

## Architecture

- Three layers, each importing only the one below: presentation (`src/routes/`, `src/components/`) → service (`src/services/`) → data (`src/data/`). Rules per layer live in `.claude/rules/`.
- SQLite through Drizzle on libSQL (`@libsql/client`, `src/data/`): a local file in development (`file:pipeline.db`, gitignored), `:memory:` in tests, Turso in production. Migrations are generated in `drizzle/`, applied on open for a local database and with `vp run db:migrate` on Turso. Server-only: the presentation layer reaches it through `createServerFn` in `src/services/*.functions.ts`.
- TanStack Start (SSR), file-based routing, built with its Nitro plugin (deployed on Vercel). `src/routeTree.gen.ts` is generated (by `vp dev`/`vp build`): never edit it.
- shadcn/ui: `pnpm dlx shadcn@latest add <name>` (`shadcn init` is interactive and unnecessary). `cn` comes from the `cn` package, not clsx + tailwind-merge.
- `__tests__` folders are excluded from routing by `routeFileIgnorePattern` in `vite.config.ts`. `vp run test:e2e` starts its own dev servers on throwaway databases.
- pnpm is pinned in `devEngines.packageManager` to the version cloud sessions run (10.28.0): the lockfile format follows it, and CI installs with a frozen lockfile, so a mismatch fails every PR. Bump it when the cloud's pnpm changes.
- `vite` is overridden to `@voidzero-dev/vite-plus-core` in both `pnpm-workspace.yaml` (catalog) and `package.json` (`pnpm.overrides`): bump them together.

## Conventions

- Branches: `main` is stable; work happens on `dev`. Every change reaches `dev` or `main` through a PR: never push to them. A PR to `dev` merges automatically once its required checks pass: `check` and `e2e` from the `ci` workflow (`vp check`, `vp test`, `vp run test:e2e`) and `review-agent` (`gh pr merge --auto --merge`, set as soon as its base is `dev`); the user merges PRs to `main`, opened only after the `security` agent has checked an up-to-date `dev` checkout, given the inputs its definition lists. Every PR has its GitHub issue (`backlog` skill) and contains `Closes #N`, which closes it on merge: `dev` is the default branch. Dependabot PRs have no issue: their body stands in for it.
- PR review circuit, run on every PR to `dev` by the `pr-review-dev` cloud task, fired when the PR is opened, updated or marked ready, when a PR merges into `dev`, to unblock the open PRs it left in conflict, and every Tuesday at 09:00 (Asia/Dubai), to pick up a PR no event reached. The `review` agent stays read-only and only returns findings. On a Dependabot PR, the task first completes the update if a rule requires it (packages that move together) and runs the checks and unit tests; a failure is commented and filed as a `bug` issue, without merging.
  1. Run the `review` agent on the head commit, with the working tree on it, giving it the PR's metadata (`gh api repos/{owner}/{repo}/pulls/<n>`), diff (the same call with `-H "Accept: application/vnd.github.diff"`) and commits (`gh api repos/{owner}/{repo}/pulls/<n>/commits`); a large output goes in a file it reads.
  2. Verify each finding. One outside the PR's scope goes to the `backlog` agent (`review` label, `Found during #<PR>`) without asking the user first.
  3. Verified findings in the PR's scope: post them as one PR comment (`gh pr comment`), fix them on the PR's branch in a `fix(review): …` commit, push, answer with a comment listing the fixes and any out-of-scope issues, then stop: the push fires a new run, which reviews the new head (back to 1). After 3 `fix(review)` commits on the same PR, stop fixing: comment the findings still open, tell the user and do not sign off.
  4. No verified finding left in the PR's scope: list any out-of-scope issues in a PR comment, then sign off with a comment whose first line is `review-agent: success <reviewed sha>` (full sha) if that commit is still the PR's head; otherwise stop, the run fired by the new head reviews it. The `review-signoff` workflow turns an owner's sign-off comment into the `review-agent` commit status on that commit, if it is still the head. A status, because GitHub refuses an approval from the PR's own author; set by a workflow, because the cloud proxy refuses status writes.
  5. Signing off is Claude's job, in the cloud task or in a local session, and only once the circuit has run on that head with no verified finding left in scope. Never sign off a commit that has not been reviewed. Never disable and re-enable auto-merge to force a merge: when it does not fire on a signed-off PR, report it to the user.
- Issue fixes: the `issue-fix-dev` cloud task, fired when an issue labelled `bug` or `review` is opened, fixes it in TDD on `fix/issue-<n>` and opens its PR to `dev`, which then goes through the review circuit. It skips `lot` issues, issues that already have a `fix/issue-<n>` branch or an open PR closing them, and issues found while fixing another issue; a fix that needs a product decision INTENT.md does not settle becomes a question on the issue. A local session working on an issue uses the same `fix/issue-<n>` branch name, so the task leaves it alone.
- PR conflicts, handled by the same task: a Dependabot PR that only Dependabot has pushed to gets `@dependabot rebase`; any other PR gets `dev` merged into its branch, a `pnpm-lock.yaml` conflict resolved by running `pnpm install` (pnpm regenerates it), and a push. A conflict outside the lockfile that the merge cannot settle without a judgment call is commented and filed as a `bug` issue.
- Show a proposed change to rules, skills or PR formats, and wait for the OK before applying it.
- Developer-facing text in English; UI text and test descriptions in French.
- `.claude/rules/` holds stack-wide conventions, meant to move to `~/.claude/rules/` later: nothing specific to this project. Skip framework defaults and what lint enforces; link the docs only where the default knowledge is wrong (e.g. Effect v4).
- Durable decisions go in `.claude/rules/`, `.claude/skills/` or this file, never only in memory.
- Compliance tracker (Notion « Règles et skills »): https://app.notion.com/p/42bcef295eae81549d42c76e0bb42513
- No comments: names carry the meaning. Only exception: a comment that records a decision or a past incident behind the code.

<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->
