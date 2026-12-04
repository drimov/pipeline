---
name: setup-oxc
description: Set up the Oxc tools of a Vite+ project (TanStack Start, React, Effect, Drizzle) in vite.config.ts: Oxfmt (fmt block) and Oxlint (lint block) with the generic baseline and the three-layer rules. Use when the user asks to set up, configure or strengthen the formatter or the linter, or on a new Vite+ project.
---

# setup-oxc · formatter and linter

Two separate tools, both configured in `vite.config.ts` (Vite+ advises against `.oxfmtrc.json`, `.oxlintrc.json` and `oxlint.config.ts`): Oxfmt formats, Oxlint finds bugs and enforces conventions.
Standard options and rules only: no JS plugin of our own, no custom rule. If a need has no standard option or rule, ask the user.
Everything inline, no constants: long but explicit.

## 1. Read

- `vite.config.ts` (`fmt` and `lint` blocks) and `package.json`: what already exists.
- `vp lint --rules -f json` lists the rules of the installed Oxlint (plain `--rules` prints nothing under Vite+): never write a rule name that is not in it.

## 2. Formatter: `fmt` block

- `printWidth: 80` (Oxfmt defaults to 100), `semi: false`, `trailingComma: "none"`.
- `sortImports: true`; `sortTailwindcss: { stylesheet: "./src/styles.css", functions: ["cn", "cva"] }` (Tailwind v4 stylesheet, class helpers).
- Other options keep the Oxfmt defaults (Prettier-compatible) unless the user asks.
- `ignorePatterns`: generated files (`src/routeTree.gen.ts`, `drizzle/**`) and files that must stay byte for byte (a comment says why).
- `.vscode/settings.json`: `"oxc.fmt.disableNestedConfig": true`, so the editor follows the root config.
- `vp fmt` once, then `vp fmt --check` passes.

## 3. Linter: generic baseline in the `lint` block

- `plugins`: `typescript`, `unicorn`, `oxc`, `import`, `react`, `jsx-a11y`.
- `jsPlugins`: `{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }` (shipped with Vite+).
- `options: { typeAware: true, typeCheck: true }`.
- `ignorePatterns`: generated files only (`src/routeTree.gen.ts`).
- `rules`:
  - `vite-plus/prefer-vite-plus-imports`, `eqeqeq`: `error`
  - `no-console`: `["warn", { allow: ["error"] }]`
  - `unicorn/filename-case`: `["error", { case: "kebabCase" }]`
  - `typescript/no-explicit-any`, `typescript/no-non-null-assertion`, `typescript/consistent-type-imports`, `typescript/no-floating-promises`, `typescript/no-misused-promises`, `typescript/switch-exhaustiveness-check`: `error`
  - `import/no-cycle`, `import/no-relative-parent-imports`: `error`
  - `react/jsx-key`, `react-hooks/rules-of-hooks`, `react-hooks/exhaustive-deps`, `jsx-a11y/alt-text`: `error`
  - `jsx-a11y/label-has-associated-control`: `["error", { labelComponents: ["Label"], controlComponents: ["Input", "Textarea", "SelectTrigger"] }]`
- Override `**/__tests__/**`: `typescript/no-non-null-assertion` and `no-restricted-globals` off.

## 4. Linter: three layers

All with `no-restricted-imports`. An override replaces the whole rule: each one repeats every forbidden import that applies to it. Messages point to `.claude/rules/`.

Forbidden everywhere (base `rules`), unless an override below lifts it:

- `createServerFn` from `@tanstack/react-start` (`paths` + `importNames`): only in `*.functions.ts`.
- `Schema` from `effect`: only in `*.validator.ts`.
- `node:sqlite` (`patterns`): only in `src/data/`.

Per layer, in this order (the last matching override wins):

| `files`                                                        | Also forbidden                                                 | Other rules                                                                                                                            |
| -------------------------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `src/routes/**`, `src/components/**`                           | `@/data/*`                                                     | `react/forbid-dom-props` `{ forbid: ["style"] }`; `react/forbid-elements` `{ forbid: [native elements that have a shadcn component] }` |
| `src/services/**`                                              | `@/data/db`, `@/components/*`, `@/routes/*`                    | `no-restricted-globals` `Date` (the date is a parameter)                                                                               |
| `src/services/*.functions.ts`                                  | same as services; `createServerFn` allowed                     | `no-restricted-globals` off (the date is created here)                                                                                 |
| `src/services/*.validator.ts`                                  | same as services; `Schema` allowed                             |                                                                                                                                        |
| `src/data/**`                                                  | `@/services/*`, `@/components/*`, `@/routes/*`                 |                                                                                                                                        |
| `src/data/__tests__/**`                                        | `no-restricted-imports` off (contract tests open the database) |                                                                                                                                        |
| `src/routes/**/__tests__/**`, `src/components/**/__tests__/**` | `@/data/db`, `@/data/*.repository` (fakes allowed)             |                                                                                                                                        |
| `src/components/ui/**`                                         |                                                                | `react/forbid-elements` off (shadcn wraps the native elements)                                                                         |
| `src/components/ui/label.tsx`                                  |                                                                | `jsx-a11y/label-has-associated-control` off (the shadcn Label is a bare `<label>`; call sites are checked through `labelComponents`)   |

## 5. Verify

- For each restriction, a deliberately wrong file: `vp lint` reports it, then delete the file.
- `vp lint`: fix the code. Never turn a rule off without asking the user; if one must stay off, a comment says why.
- `vp check` (format, lint, types) and `vp test` pass.
- Then run the `enforce-rules` skill for the rest of `.claude/rules/`.
