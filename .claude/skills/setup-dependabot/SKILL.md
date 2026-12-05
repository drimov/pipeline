---
name: setup-dependabot
description: Set up Dependabot on a GitHub repo so dependency fixes reach the working branch through the review circuit and merge on their own - alerts and security updates, .github/dependabot.yml, and a weekly cloud task that processes its PRs. Use when the user types "/setup-dependabot" or asks to set up or automate Dependabot.
---

# setup-dependabot · dependency updates through the review circuit

Dependabot opens the PRs; a weekly cloud task completes them, runs the checks and the review circuit, and lets auto-merge land them on the working branch. The release branch is never touched.
Standard GitHub settings and the documented `dependabot.yml` keys only: check them against https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference before writing.

## 1. Check

- Working branch: the one PRs target (`dev` if it exists, otherwise ask). Security updates always target the repo's default branch (`target-branch` does not apply to them): if the default branch is not the working branch, propose to make it so (`gh api -X PATCH repos/{owner}/{repo} -f default_branch=<branch>`) and wait for the OK. If the user declines, enable alerts only in step 2: vulnerable packages are then bumped by the weekly version updates to the working branch, and the report says so.
- Coupled packages: read `package.json` (`overrides`, `pnpm.overrides`) and `pnpm-workspace.yaml` (`overrides`, `catalog`, `catalogs`). List the packages that must move together, with their aliases (e.g. `vite: npm:@voidzero-dev/vite-plus-core` moves with `vite-plus`).
- Review gate: the working branch requires the `review-agent` check, in its classic protection (`gh api repos/{owner}/{repo}/branches/<branch>/protection -q .required_status_checks.contexts`) or in a ruleset (`gh api repos/{owner}/{repo}/rules/branches/<branch>`, rule `required_status_checks`), and the repo allows auto-merge (`gh api repos/{owner}/{repo} -q .allow_auto_merge`). Otherwise stop: Dependabot PRs would merge unreviewed, or never.
- Cloud access: GitHub is connected to the user's Claude account, otherwise ask them to run `/web-setup` and wait.

## 2. Repo settings

- `gh api -X PUT repos/{owner}/{repo}/vulnerability-alerts`
- Only if the working branch is the default branch: `gh api -X PUT repos/{owner}/{repo}/automated-security-fixes`
- List the open alerts (`gh api 'repos/{owner}/{repo}/dependabot/alerts?state=open'`) for the report.

## 3. `.github/dependabot.yml`

- `version: 2`; one `updates` entry per ecosystem found (`npm` covers pnpm), `directory: /`, `schedule.interval: weekly`, and `target-branch: <working branch>` only if the working branch is not the default branch: once set, the entry's settings, groups included, no longer apply to security updates.
- One `groups` entry per set of coupled packages, whose `patterns` list every name: the alias and its target (`vite`, `vite-plus`, `@voidzero-dev/vite-plus-core`). Write each set as two groups with the same `patterns`, `<name>` and `<name>-security` (`applies-to: security-updates`): a group applies to version updates only by default.

## 4. Weekly cloud task

With the `schedule` skill:

- Ask the day, hour and time zone; propose the day after Dependabot's weekly run (Tuesday when Dependabot keeps its default Monday), 8:00 in the user's time zone.
- Name `dependabot-<working branch>`, the repo as source, no connectors (`clear_mcp_connections: true`), the default model unless the user asks.
- Prompt, with `<owner>/<repo>`, `<branche>` (working branch) and `<branche de livraison>` (release branch) filled in:

  ```text
  Dépôt <owner>/<repo>. Traite les PR ouvertes de Dependabot vers <branche>, une par une (gh pr list --author app/dependabot --base <branche>).

  Pour chaque PR :
  1. Récupère sa branche et installe les dépendances.
  2. Si une règle de CLAUDE.md l'exige, complète la mise à jour (paquets qui montent ensemble) et commite en fix(deps) sur la branche de la PR.
  3. Lance les vérifications et les tests du projet (CLAUDE.md). En cas d'échec : commente la PR avec l'erreur, fais créer une issue `bug` par l'agent backlog, ne fusionne rien, passe à la suivante.
  4. Déroule le circuit de review de CLAUDE.md jusqu'au statut review-agent, puis active l'auto-merge (gh pr merge --auto --merge).

  Aucune PR Dependabot ouverte : arrête-toi sans rien faire.
  Ne touche jamais <branche de livraison>. Termine par un résumé : PR fusionnées, PR bloquées (avec la raison).
  ```

- Run it once right away and read its log: it must be able to use `gh` in the cloud. If it cannot, say so and leave the task disabled.

## 5. Deliver

- The `dependabot.yml` change and any rule change go through an issue (`backlog` skill) and a PR to the working branch, under the review circuit.
- Report: settings enabled, open alerts, file added, task link (`https://claude.ai/code/routines/<id>`) and the first run's result.
