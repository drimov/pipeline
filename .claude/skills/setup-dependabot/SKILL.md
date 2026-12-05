---
name: setup-dependabot
description: Set up Dependabot on a GitHub repo so dependency fixes reach the working branch through the review circuit and merge on their own - alerts and security updates, .github/dependabot.yml, and the cloud review task that runs the review circuit on every PR, Dependabot's included. Use when the user types "/setup-dependabot" or asks to set up or automate Dependabot.
---

# setup-dependabot · dependency updates through the review circuit

Dependabot opens the PRs; the cloud review task that handles every PR to the working branch completes them, runs the checks and the review circuit, and lets auto-merge land them. The release branch is never touched.
Standard GitHub settings and the documented `dependabot.yml` keys only: check them against https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference before writing.

## 1. Check

- Working branch: the one PRs target (`dev` if it exists, otherwise ask). It must be the repo's default branch: Dependabot reads `.github/dependabot.yml` and opens its security updates on the default branch only. If it is not, propose to make it so (`gh api -X PATCH repos/{owner}/{repo} -f default_branch=<branch>`) and wait for the OK; if the user declines, stop and say why.
- Coupled packages: read `package.json` (`overrides`, `pnpm.overrides`) and `pnpm-workspace.yaml` (`overrides`, `catalog`, `catalogs`). List the packages that must move together, with their aliases (e.g. `vite: npm:@voidzero-dev/vite-plus-core` moves with `vite-plus`).
- Sign-off workflow: `.github/workflows/review-signoff.yml` exists on the working branch (otherwise add it in the delivery, step 5): cloud sessions cannot write commit statuses, so the task signs off with a `review-agent: success <sha>` comment, which the workflow turns into the status when the repo owner posted it and the sha is still the PR's head. Until it is on the working branch, no PR can merge: the delivery PR itself is signed off by setting the `review-agent` status once, after its review.
- Review gate: the working branch requires the `review-agent` check, in its classic protection (`gh api repos/{owner}/{repo}/branches/<branch>/protection -q .required_status_checks.contexts`) or in a ruleset (`gh api repos/{owner}/{repo}/rules/branches/<branch>`, rule `required_status_checks`), and the repo allows auto-merge (`gh api repos/{owner}/{repo} -q .allow_auto_merge`). Otherwise stop: Dependabot PRs would merge unreviewed, or never.
- Cloud access: GitHub is connected to the user's Claude account (otherwise ask them to run `/web-setup`), and the Claude GitHub App is installed on the repo, which GitHub needs to deliver PR events (otherwise ask them to install the Claude app, type Apps not Actions, on this repo only). Wait for both.

## 2. Repo settings

- `gh api -X PUT repos/{owner}/{repo}/vulnerability-alerts`
- `gh api -X PUT repos/{owner}/{repo}/automated-security-fixes`
- List the open alerts (`gh api 'repos/{owner}/{repo}/dependabot/alerts?state=open'`) for the report.

## 3. `.github/dependabot.yml`

- `version: 2`; one `updates` entry per ecosystem found (`npm` covers pnpm), `directory: /`, `schedule.interval: weekly`. No `target-branch`: the default branch is the working branch, and once set, the entry's settings, groups included, no longer apply to security updates.
- One `groups` entry per set of coupled packages, whose `patterns` list every name: the alias and its target (`vite`, `vite-plus`, `@voidzero-dev/vite-plus-core`). Write each set as two groups with the same `patterns`, `<name>` and `<name>-security` (`applies-to: security-updates`): a group applies to version updates only by default.
- Then a last group `minor-and-patch` (`update-types: [minor, patch]`, `patterns: ["*"]`): a dependency goes to the first group it matches, so the coupled sets keep their own PR, all other minor and patch updates share one weekly PR, and each major update gets its own. Fewer PRs, fewer lockfile conflicts between them.

## 4. Cloud review task

Dependabot PRs go through the same chain as every PR: the `pr-review-<working branch>` cloud task. If the repo already has it (`RemoteTrigger` `list`), check that its prompt has the Dependabot step (otherwise update the prompt) and that its trigger has the events and filter below (a trigger can only be fixed on the task's page), then go on from the bullet that disables a former `dependabot-<working branch>` task. Otherwise create it with the `schedule` skill:

- Name `pr-review-<working branch>`, the repo as source, no connectors (`clear_mcp_connections: true`), the default model unless the user asks, no schedule.
- Prompt, in English, with `<owner>/<repo>`, `<working branch>`, `<release branch>` and `<user's language>` filled in. Cloud sessions reach GitHub through the REST API only (`gh pr` and `gh issue` use GraphQL, which is blocked there) and have no global `vp`; installing Vite+ with `curl` is refused by the cloud proxy, and the project's package manager provides both `vp` and the pinned Node:

  ```text
  Repo <owner>/<repo>. Triggered by an event on a PR to <working branch> (opened, updated, ready or merged). If that PR was merged, go to "After a merge". Otherwise handle that PR only; if there is none, the oldest open non-draft PR to <working branch> whose head has no review-agent status.

  Environment:
  - GitHub through the REST API only (gh api repos/<owner>/<repo>/...): gh pr and gh issue use GraphQL, which is blocked. Commit statuses cannot be written.
  - Run pnpm install (it also installs the pinned Node), then pnpm exec vp. Never install Vite+ with curl.

  Steps:
  1. Check out the PR's branch.
  2. Dependabot PR: if a CLAUDE.md rule requires completing the update (coupled packages), commit fix(deps), push and stop. Otherwise run vp check and vp test. On failure, run them on <working branch> from a clean install: comment the PR and open a bug issue (or link the existing one) that says either "<working branch> fails too: fix <working branch>, then comment @dependabot recreate" or "the update breaks it: push the adaptation to this branch". Stop without merging.
  3. Run the CLAUDE.md review circuit on the head commit. Findings in scope: push a fix(review) commit and stop. None left and the commit is still the head: post a comment whose first line is exactly `review-agent: success <full sha>`.
  4. Enable auto-merge: gh api -X PUT repos/<owner>/<repo>/pulls/<n>/ccr/auto_merge.

  After a merge: for each open PR to <working branch> that is in conflict (read mergeable from gh api; if it is null, wait a minute and read again): a Dependabot PR whose commits are all Dependabot's gets a comment @dependabot rebase; any other PR gets <working branch> merged into its branch, a pnpm-lock.yaml conflict resolved by running pnpm install, and a push (the push fires its review). A conflict outside the lockfile that needs a judgment call: comment the PR and open a bug issue. Then stop.

  No PR to handle: check access, install, run vp check and vp test on <working branch>, report, change nothing.

  Never touch <release branch>. Write comments and issues in <user's language>. End with a summary: PR, findings, fixes, sign-off or blocker.
  ```

- Run the task once right away and read its log: it checks `gh`, `vp` and the project's tests in the cloud. If `gh api` fails, say so, disable the task and stop without attaching the trigger. A failure that also happens on the working branch becomes an issue to fix before relying on the task. If an open non-draft PR to the working branch has no `review-agent` status on its head, this run processes it instead of checking the branch: read which path the log took, and run the check again once no such PR is left.
- Once that run reaches GitHub, attach a GitHub trigger: events `pull_request.opened`, `pull_request.synchronize` and `pull_request.ready_for_review`, filter `pr.base_branch` = `<working branch>` and `pr.draft` = `false`. Attach a second one for merges, which leave the other PRs in conflict without firing any event on them: event `pull_request.closed`, filter `pr.base_branch` = `<working branch>` and `pr.merged` = `true`. Check that each response shows its filter: a saved trigger cannot be changed or removed with the tools, only on the task's page.
- If the repo still has a `dependabot-<working branch>` task (`RemoteTrigger` `list`), disable it (`update` with `enabled: false`) once this task's trigger is attached: otherwise both fire on each Dependabot PR.
- CLAUDE.md states that this task runs the review circuit and that local sessions only open the PR.
- A Dependabot PR blocked by a failure on the working branch gets no new event once that failure is fixed: comment `@dependabot recreate` on it; Dependabot rebuilds the PR, which fires `synchronize` and a new run; recreate, not rebase, which Dependabot refuses once the task has pushed to the PR. Say it in the report and the README.

## 5. Deliver

- The `dependabot.yml` change, the `review-signoff` workflow if missing, a README « Dependabot » section (how the task works, its prerequisites, how to disable it) and any rule change go through an issue (`backlog` skill) and a PR to the working branch, under the review circuit.
- Report: settings enabled, open alerts, file added, task link (`https://claude.ai/code/routines/<id>`), the first run's result, and how to disable the task without a link: on claude.ai, Code, then Routines, choose `pr-review-<working branch>`, then switch it off or remove its GitHub trigger.
