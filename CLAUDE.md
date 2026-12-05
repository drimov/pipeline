# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Read INTENT.md before any work: it is the product spec (domain rules, acceptance criteria) and their single source of truth, so don't restate them here.

## Architecture

- Three layers, each importing only the one below: presentation (`src/routes/`, `src/components/`) → service (`src/services/`) → data (`src/data/`). Rules per layer live in `.claude/rules/`.
- SQLite through Drizzle on Node's built-in `node:sqlite` (`src/data/`, file `pipeline.db`, gitignored; migrations generated in `drizzle/`). Server-only: the presentation layer reaches it through `createServerFn` in `src/services/*.functions.ts`.
- TanStack Start (SSR), file-based routing. `src/routeTree.gen.ts` is generated (by `vp dev`/`vp build`): never edit it.
- shadcn/ui: `pnpm dlx shadcn@latest add <name>` (`shadcn init` is interactive and unnecessary). `cn` comes from the `cn` package, not clsx + tailwind-merge.
- `__tests__` folders are excluded from routing by `routeFileIgnorePattern` in `vite.config.ts`. `vp run test:e2e` starts its own dev servers on throwaway databases.
- `vite` is overridden to `@voidzero-dev/vite-plus-core` in both `pnpm-workspace.yaml` (catalog) and `package.json` (`pnpm.overrides`): bump them together.

## Conventions

- Branches: `main` is stable; work happens on `dev`. Every change reaches `dev` or `main` through a PR the user merges: never push to them. Every PR has its GitHub issue (`backlog` skill) and contains `Closes #N`.
- PR review: the `review` agent stays read-only and returns findings; the main session verifies them, posts those in the PR's scope as one comment on the PR (`gh pr comment`), fixes them on that PR's branch in a `fix(review): …` commit and pushes, then answers with a comment listing the fixes and has the new last commit reviewed again. Findings outside the PR's scope go to the `backlog` agent (`review` label, `Found during #<PR>`) without asking the user first, and are listed in that answer comment.
- Review sign-off: when a review leaves no verified finding in the PR's scope, the main session sets the `review-agent` commit status to `success` on the reviewed commit if it is still the PR's head, otherwise has the new head reviewed (`gh api repos/{owner}/{repo}/statuses/<reviewed sha> -f state=success -f context=review-agent`), since GitHub refuses an approval from the PR's own author. It is a trace, not a merge gate, unless branch protection requires this check.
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
