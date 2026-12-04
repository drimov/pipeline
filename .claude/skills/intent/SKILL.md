---
name: intent
description: Write or update INTENT.md, the product spec, from the validated prototype - product, domain, constraints, out of scope, acceptance criteria. The mockups and the lots derive from it. Use after the prototype skill, when the user types "/intent", or when a prototype change must be written down.
---

# intent · the product spec

`INTENT.md` is the single source of truth for the domain rules and acceptance criteria. It writes down what the validated prototype shows, plus the rules a prototype cannot show.
It says what the product does, never how it is built: no stack, no file, no screen layout.

## 1. Read, then ask only what the prototype does not show

- The validated prototype (canvas link in the README "Visuals" table, or `doc/visuels/prototype/project/`) and the decisions listed while iterating on it.
- `INTENT.md` if it exists: change only what the prototype changed.
- Then ask, with a recommendation for each, about what is not visible on screen:
  - fields: required or optional, formats, which ones can be edited later;
  - what happens after an action, the next day, on delete or archive;
  - dates and time zones, duplicates, empty states;
  - configuration options (e.g. authentication on or off) and constraints (users, devices).
- No prototype yet: run the `prototype` skill first.

## 2. Draft in French, with these sections

The draft uses French titles (Produit, Domaine, Contraintes, Hors périmètre, Critères d'acceptation); `INTENT.md` keeps the English ones below.

- `# Intention · <product>`
- `## Product`: one or two lines on who it is for, then "Its purpose is to help users:" and one bullet per capability.
- `## Domain`: one `###` per entity, state or view, in plain words. Fields as "first name, last name (required); company (optional)". Every rule stated once.
- `## Constraints`: users, usage (e.g. single-user), devices.
- `## Out of Scope`: what the product does not do, and what is planned for later.
- `## Acceptance Criteria`: one bullet per observable behavior, testable as is ("Adding a prospect places it in the "To contact" column").
- Short sentences. No duplicate between Domain and Acceptance Criteria wording beyond what a criterion needs.

## 3. Validate

- Flag any contradiction, any rule without a criterion, any criterion without a rule, and any gap between the draft and the prototype.
- STOP: the user reviews the French draft, in the conversation; iterate until they validate it. A rule changed here that shows on screen is changed on the prototype too.
- Once validated: translate it to English and write `INTENT.md`.
- Update of an existing spec: list what it changes downstream (screens for `mockups`, lots for `plan-lots`).

Next step: the `mockups` skill, then `plan-lots` (on an update, only for what changed).
