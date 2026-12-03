---
name: backlog
description: Manage the backlog in GitHub Issues with gh. Use when the user says « crée une issue », « ajoute au backlog », « envoie les lots sur GitHub », or when a bug or a fix comes up during work.
---

# backlog · the backlog lives in GitHub

Principle: one topic = one issue, created right away with `gh issue create`.

## Before starting
- `gh auth status` must be logged in.

## Labels (create them if missing, never invent others)
| Label | Use |
|---|---|
| `lot` | A lot from lots.md: one thing the user does end to end |
| `bug` | Incorrect behavior, with steps to reproduce it |
| `relecture` | A review finding to fix |

Creation: `gh label create lot 2>/dev/null || true`

## Title
- A lot: « Lot N · <titre avec un verbe> », as in lots.md.
- Others: the problem, in French, factual. Not the solution.

## Body
- Written in French.
- Lot: the user journey, then the acceptance criteria as `- [ ]` checkboxes.
- Bug: what was observed, and how to reproduce it.
- Link related issues: `Bloqué par #3`, `Découvert pendant #5`.

## PR
- A PR that addresses an issue contains `Closes #N`: the issue closes on merge.

## Rules
1. Search for duplicates before creating: `gh issue list --search "<keywords>"`.
2. Never close an issue without proof (merged PR) or an explicit request.
3. One issue = one topic.
4. Give the user the number and link of every issue created.
