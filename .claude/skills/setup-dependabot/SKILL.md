---
name: setup-dependabot
description: Set up Dependabot on a GitHub repo so dependency fixes reach the working branch through the review circuit and merge on their own - alerts and security updates, .github/dependabot.yml, and a cloud task, fired by each Dependabot PR, that processes it. Use when the user types "/setup-dependabot" or asks to set up or automate Dependabot.
---

# setup-dependabot · dependency updates through the review circuit

Dependabot opens the PRs; a cloud task fired by each of them completes it, runs the checks and the review circuit, and lets auto-merge land them on the working branch. The release branch is never touched.
Standard GitHub settings and the documented `dependabot.yml` keys only: check them against https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference before writing.

## 1. Check

- Working branch: the one PRs target (`dev` if it exists, otherwise ask). It must be the repo's default branch: Dependabot reads `.github/dependabot.yml` and opens its security updates on the default branch only. If it is not, propose to make it so (`gh api -X PATCH repos/{owner}/{repo} -f default_branch=<branch>`) and wait for the OK; if the user declines, stop and say why.
- Coupled packages: read `package.json` (`overrides`, `pnpm.overrides`) and `pnpm-workspace.yaml` (`overrides`, `catalog`, `catalogs`). List the packages that must move together, with their aliases (e.g. `vite: npm:@voidzero-dev/vite-plus-core` moves with `vite-plus`).
- Review gate: the working branch requires the `review-agent` check, in its classic protection (`gh api repos/{owner}/{repo}/branches/<branch>/protection -q .required_status_checks.contexts`) or in a ruleset (`gh api repos/{owner}/{repo}/rules/branches/<branch>`, rule `required_status_checks`), and the repo allows auto-merge (`gh api repos/{owner}/{repo} -q .allow_auto_merge`). Otherwise stop: Dependabot PRs would merge unreviewed, or never.
- Cloud access: GitHub is connected to the user's Claude account (otherwise ask them to run `/web-setup`), and the Claude GitHub App is installed on the repo, which GitHub needs to deliver PR events (otherwise ask them to install the Claude app, type Apps not Actions, on this repo only). Wait for both.

## 2. Repo settings

- `gh api -X PUT repos/{owner}/{repo}/vulnerability-alerts`
- `gh api -X PUT repos/{owner}/{repo}/automated-security-fixes`
- List the open alerts (`gh api 'repos/{owner}/{repo}/dependabot/alerts?state=open'`) for the report.

## 3. `.github/dependabot.yml`

- `version: 2`; one `updates` entry per ecosystem found (`npm` covers pnpm), `directory: /`, `schedule.interval: weekly`. No `target-branch`: the default branch is the working branch, and once set, the entry's settings, groups included, no longer apply to security updates.
- One `groups` entry per set of coupled packages, whose `patterns` list every name: the alias and its target (`vite`, `vite-plus`, `@voidzero-dev/vite-plus-core`). Write each set as two groups with the same `patterns`, `<name>` and `<name>-security` (`applies-to: security-updates`): a group applies to version updates only by default.

## 4. Cloud task fired by Dependabot PRs

With the `schedule` skill:

- Name `dependabot-<working branch>`, the repo as source, no connectors (`clear_mcp_connections: true`), the default model unless the user asks, no schedule.
- Prompt, with `<owner>/<repo>`, `<branche>` (working branch) and `<branche de livraison>` (release branch) filled in. Cloud sessions reach GitHub through the REST API only (`gh pr` and `gh issue` use GraphQL, which is blocked there) and have no global `vp`:

  ```text
  Dépôt <owner>/<repo>. Ce lancement suit l'ouverture d'une PR Dependabot vers <branche>. Traite une seule PR : celle de l'événement GitHub de ce lancement ; à défaut, la plus ancienne PR Dependabot ouverte vers <branche> sans commentaire ni statut review-agent de cette tâche.

  Environnement :
  - GitHub uniquement par l'API REST (gh api repos/<owner>/<repo>/...) : gh pr et gh issue passent par GraphQL, bloqué ici. Auto-merge : gh api -X PUT repos/<owner>/<repo>/pulls/<n>/ccr/auto_merge. Issues : gh api repos/<owner>/<repo>/issues, au format du skill backlog (corps dans un fichier).
  - Installe les dépendances avec le gestionnaire du projet, puis utilise les binaires de node_modules/.bin.

  Étapes :
  1. Récupère la branche de la PR et installe les dépendances.
  2. Si une règle de CLAUDE.md l'exige, complète la mise à jour (paquets qui montent ensemble) et commite en fix(deps) sur la branche de la PR.
  3. Lance les vérifications et les tests unitaires du projet (CLAUDE.md). Si un échec existe déjà sur <branche> sans la mise à jour, ou si la mise à jour casse quelque chose : commente la PR avec l'erreur, crée une issue bug (sauf si une issue ouverte décrit déjà cet échec, cite-la alors), ne fusionne rien.
  4. Sinon, déroule le circuit de review de CLAUDE.md jusqu'au statut review-agent (gh api statuses), puis active l'auto-merge.

  Aucune PR à traiter : vérifie l'accès (gh api repos/<owner>/<repo>), installe les dépendances, lance les vérifications et les tests unitaires sur <branche>, rapporte le résultat et arrête-toi sans rien modifier.

  Ne touche jamais <branche de livraison>. Termine par un résumé : PR traitée, fusionnée ou bloquée (avec la raison).
  ```

- Run the task once right away and read its log: it checks `gh` and the project's tests in the cloud. If `gh api` fails, say so, disable the task and stop without attaching the trigger. A failure that also happens on the working branch becomes an issue to fix before relying on the task.
- Once that run reaches GitHub, attach a GitHub trigger: events `pull_request.opened` and `pull_request.opened.draft`, filter `pr.author` = `dependabot[bot]` and `pr.base_branch` = `<working branch>`. Check that the response shows the filter: a saved trigger cannot be changed or removed with the tools, only on the task's page.

## 5. Deliver

- The `dependabot.yml` change, a README « Dependabot » section (how the task works, its prerequisites, how to disable it) and any rule change go through an issue (`backlog` skill) and a PR to the working branch, under the review circuit.
- Report: settings enabled, open alerts, file added, task link (`https://claude.ai/code/routines/<id>`), the first run's result, and how to disable the task without a link: on claude.ai, Code, then Routines, choose `dependabot-<working branch>`, then switch it off or remove its GitHub trigger.
