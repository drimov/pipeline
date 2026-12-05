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
- Sign-off workflow: `.github/workflows/review-signoff.yml` exists on the working branch (otherwise add it in the delivery, step 5): cloud sessions cannot write commit statuses, so the task signs off with a `review-agent: success <sha>` comment, which the workflow turns into the status when the repo owner posted it and the sha is still the PR's head. Until it is on the working branch, no PR can merge: the delivery PR itself waits for the user, never for a status set by hand.
- Review gate: the working branch requires the `review-agent` check, in its classic protection (`gh api repos/{owner}/{repo}/branches/<branch>/protection -q .required_status_checks.contexts`) or in a ruleset (`gh api repos/{owner}/{repo}/rules/branches/<branch>`, rule `required_status_checks`), and the repo allows auto-merge (`gh api repos/{owner}/{repo} -q .allow_auto_merge`). Otherwise stop: Dependabot PRs would merge unreviewed, or never.
- Cloud access: GitHub is connected to the user's Claude account (otherwise ask them to run `/web-setup`), and the Claude GitHub App is installed on the repo, which GitHub needs to deliver PR events (otherwise ask them to install the Claude app, type Apps not Actions, on this repo only). Wait for both.

## 2. Repo settings

- `gh api -X PUT repos/{owner}/{repo}/vulnerability-alerts`
- `gh api -X PUT repos/{owner}/{repo}/automated-security-fixes`
- List the open alerts (`gh api 'repos/{owner}/{repo}/dependabot/alerts?state=open'`) for the report.

## 3. `.github/dependabot.yml`

- `version: 2`; one `updates` entry per ecosystem found (`npm` covers pnpm), `directory: /`, `schedule.interval: weekly`. No `target-branch`: the default branch is the working branch, and once set, the entry's settings, groups included, no longer apply to security updates.
- One `groups` entry per set of coupled packages, whose `patterns` list every name: the alias and its target (`vite`, `vite-plus`, `@voidzero-dev/vite-plus-core`). Write each set as two groups with the same `patterns`, `<name>` and `<name>-security` (`applies-to: security-updates`): a group applies to version updates only by default.

## 4. Cloud review task

Dependabot PRs go through the same chain as every PR: the `pr-review-<working branch>` cloud task. If the repo already has it (`RemoteTrigger` `list`), check that its prompt has the Dependabot step (otherwise update the prompt) and that its trigger has the events and filter below (a trigger can only be fixed on the task's page), then go on from the bullet that disables a former `dependabot-<working branch>` task. Otherwise create it with the `schedule` skill:

- Name `pr-review-<working branch>`, the repo as source, no connectors (`clear_mcp_connections: true`), the default model unless the user asks, no schedule.
- Prompt, with `<owner>/<repo>`, `<branche>` (working branch) and `<branche de livraison>` (release branch) filled in. Cloud sessions reach GitHub through the REST API only (`gh pr` and `gh issue` use GraphQL, which is blocked there) and have no global `vp`; installing Vite+ with `curl` is refused by the cloud proxy, and the project's package manager provides both `vp` and the pinned Node:

  ```text
  Dépôt <owner>/<repo>. Ce lancement suit un événement sur une PR vers <branche> (ouverte, mise à jour ou prête). Traite cette seule PR : celle de l'événement ; à défaut, la plus ancienne PR ouverte vers <branche>, hors brouillon, dont le dernier commit n'a pas de statut review-agent.

  Environnement :
  - GitHub uniquement par l'API REST (gh api repos/<owner>/<repo>/...) : gh pr et gh issue passent par GraphQL, bloqué ici. Commentaires : issues/<n>/comments. Issues : issues (corps dans un fichier). Pas d'écriture de statut (refusée par le proxy) : la validation est un commentaire. Auto-merge : gh api -X PUT repos/<owner>/<repo>/pulls/<n>/ccr/auto_merge.
  - Installe les dépendances avec le gestionnaire du projet (pnpm install installe aussi le Node fixé par devEngines.runtime), puis lance vp par lui (pnpm exec vp). N'installe pas Vite+ par curl : le proxy du cloud le refuse.

  Étapes :
  1. Récupère la branche de la PR.
  2. PR de Dependabot : complète la mise à jour si une règle de CLAUDE.md l'exige (paquets qui montent ensemble) : commite en fix(deps), pousse et arrête-toi, le push relance la tâche. Sinon lance vp check et vp test. En cas d'échec : commente la PR, crée une issue bug (ou cite celle qui décrit déjà l'échec) qui dit, si l'échec existe déjà sur <branche> sans la mise à jour, de commenter @dependabot recreate sur la PR une fois <branche> corrigée, et si c'est la mise à jour qui casse, de pousser l'adaptation sur la branche de la PR (le push relance la tâche). Arrête-toi sans fusionner.
  3. Déroule le circuit de review de CLAUDE.md sur le dernier commit : corrections poussées en fix(review) puis arrêt (le push relance la tâche), ou, s'il ne reste rien dans le périmètre, un commentaire dont la première ligne est exactement « review-agent: success <sha complet du commit revu> » ; le workflow review-signoff en fait le statut review-agent.
  4. Active l'auto-merge s'il ne l'est pas.

  Aucune PR à traiter : vérifie l'accès (gh api repos/<owner>/<repo>), installe les dépendances, lance vp check et vp test sur <branche>, rapporte le résultat et arrête-toi sans rien modifier.

  Ne touche jamais <branche de livraison>. Termine par un résumé : PR, constats, corrections, statut ou blocage.
  ```

- Run the task once right away and read its log: it checks `gh`, `vp` and the project's tests in the cloud. If `gh api` fails, say so, disable the task and stop without attaching the trigger. A failure that also happens on the working branch becomes an issue to fix before relying on the task. If an open non-draft PR to the working branch has no `review-agent` status on its head, this run processes it instead of checking the branch: read which path the log took, and run the check again once no such PR is left.
- Once that run reaches GitHub, attach a GitHub trigger: events `pull_request.opened`, `pull_request.synchronize` and `pull_request.ready_for_review`, filter `pr.base_branch` = `<working branch>` and `pr.draft` = `false`. Check that the response shows the filter: a saved trigger cannot be changed or removed with the tools, only on the task's page.
- If the repo still has a `dependabot-<working branch>` task (`RemoteTrigger` `list`), disable it (`update` with `enabled: false`) once this task's trigger is attached: otherwise both fire on each Dependabot PR.
- CLAUDE.md states that this task runs the review circuit and that local sessions only open the PR.
- A Dependabot PR blocked by a failure on the working branch gets no new event once that failure is fixed: comment `@dependabot recreate` on it; Dependabot rebuilds the PR, which fires `synchronize` and a new run; recreate, not rebase, which Dependabot refuses once the task has pushed to the PR. Say it in the report and the README.

## 5. Deliver

- The `dependabot.yml` change, the `review-signoff` workflow if missing, a README « Dependabot » section (how the task works, its prerequisites, how to disable it) and any rule change go through an issue (`backlog` skill) and a PR to the working branch, under the review circuit.
- Report: settings enabled, open alerts, file added, task link (`https://claude.ai/code/routines/<id>`), the first run's result, and how to disable the task without a link: on claude.ai, Code, then Routines, choose `pr-review-<working branch>`, then switch it off or remove its GitHub trigger.
