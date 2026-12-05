---
name: backlog
description: Manage the backlog in GitHub Issues with gh. Use when the user says "create an issue", "add to the backlog", "send the lots to GitHub", or when a bug or a fix comes up during work.
---

# backlog · the backlog lives in GitHub

Principle: one topic = one issue, created right away with `gh issue create`.

## Before starting

- `gh auth status` must be logged in.

## Labels (create them if missing, never invent others)

| Label    | Use                                                    |
| -------- | ------------------------------------------------------ |
| `lot`    | A lot from lots.md: one thing the user does end to end |
| `bug`    | Incorrect behavior, with steps to reproduce it         |
| `review` | A review finding to fix                                |

Creation: `gh label create lot 2>/dev/null || true`

## Title

- A lot: "Lot N · <title starting with a verb>", as in lots.md.
- Others: the problem, factual. Not the solution.

## Body

- Written in French.
- Lot: the user journey, its screens and the entities it creates (as in lots.md), then the acceptance criteria as `- [ ]` checkboxes.
- Bug: what was observed, and how to reproduce it.
- Link related issues: `Blocked by #3`, `Found during #5`.

## PR

- Every PR has its issue: create it first if none exists. The PR contains `Closes #N`; it closes the issue on merge into the default branch only, so close it by hand after a merge into `dev`.

## Rules

1. Search for duplicates before creating: `gh issue list --search "<keywords>"`.
2. Never close an issue without proof (merged PR) or an explicit request.
3. One issue = one topic.
4. Give the user the number and link of every issue created.
