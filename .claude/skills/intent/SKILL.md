---
name: intent
description: Write or update INTENT.md, the product spec that every other step derives from - product, domain, constraints, out of scope, acceptance criteria. Use when the user types "/intent", starts a new project, or wants to add or change what the product does.
---

# intent · the product spec

`INTENT.md` is the single source of truth for the domain rules and acceptance criteria. Everything else derives from it: design system, mockups, lots.
It says what the product does, never how it is built: no stack, no file, no screen layout.

## 1. Ask, never invent

- New project: what the product is, for whom, the problems it solves.
- Then, for each thing the product handles: its fields (required or optional), its states, what the user can do with it, the rules (what is allowed, what is not, what happens on delete, how lists are sorted and filtered).
- Ask about edge cases: empty states, deletion, dates and time zones, duplicates.
- Existing `INTENT.md`: read it first, ask only about what changes.

## 2. Draft in French, with these sections

The draft uses French titles (Produit, Domaine, Contraintes, Hors périmètre, Critères d'acceptation); `INTENT.md` keeps the English ones below.

- `# Intention · <product>`
- `## Product`: one or two lines on who it is for, then "Its purpose is to help users:" and one bullet per capability.
- `## Domain`: one `###` per entity, state or view, in plain words. Fields as "first name, last name (required); company (optional)". Every rule stated once.
- `## Constraints`: users, usage (e.g. single-user).
- `## Out of Scope`: what the product does not do, and what is planned for later.
- `## Acceptance Criteria`: one bullet per observable behavior, testable as is ("Adding a record places it in the "Prospect" column").
- Short sentences. No duplicate between Domain and Acceptance Criteria wording beyond what a criterion needs.

## 3. Validate

- Flag any contradiction, any rule without a criterion, any criterion without a rule.
- STOP: the user reviews the French draft, in the conversation; iterate until they validate it.
- Once validated: translate it to English and write `INTENT.md`.
- Update of an existing spec: list what it changes downstream (screens for `mockups`, lots for `plan-lots`).

Next step: the `design-system` skill (new project), or `mockups` / `plan-lots` for what changed.
