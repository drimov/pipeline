---
name: enforce-rules
description: Move what a rule in .claude/rules/ can enforce automatically into standard Oxlint rules in vite.config.ts, and leave only the rest to review. Use when a rule file is created or changed, or when the user asks to enforce the rules.
---

# enforce-rules · from written rule to lint

Argument: a rule file ($ARGUMENTS); none means every file in `.claude/rules/`.

## 1. Find what is checkable

- Read the rule and the `lint` block of `vite.config.ts`.
- List the points a linter could check (forbidden import, file name, banned global, JSX prop…). The rest stays in review.

## 2. Find a standard rule

- `vp lint --rules -f json` lists the rules of the installed Oxlint (plain `--rules` prints nothing under Vite+): pick from it only.
- Common matches: `no-restricted-imports` (paths with `importNames`, patterns), `no-restricted-globals`, `no-restricted-properties`, `node/no-process-env`, `unicorn/filename-case`, `react/forbid-dom-props`, `react/forbid-elements` (plain list of element names: no shared message, a comment above says why).
- No standard rule fits: ask the user. Never write a JS plugin or a custom rule on your own.

## 3. Configure

- Global rule, or `overrides` with `files` for a folder or a suffix.
- An override replaces the whole rule config: repeat what the base already forbids.
- Write everything inline in the `lint` block, no constants: a long but explicit file beats a short one to decode.
- The last matching override wins: put the specific ones (`*.functions.ts`) after the general ones (`src/services/**`).
- The `message` points to the rule file (`see .claude/rules/`).
- A restriction that holds for the whole stack also goes into the `setup-oxc` skill, so a new project gets it.

## 4. Prove it blocks

- Write a deliberately wrong file, run `vp lint`, see the error, delete the file.

## 5. Update the rule

- Remove from the rule the bullets lint now enforces: the lint error teaches it. Keep only what lint cannot check.
- "How to check": `vp check` (lint included), then only what stays in review. No list of lint rule names: `vite.config.ts` is the source.
- `vp check` and `vp test` pass.
