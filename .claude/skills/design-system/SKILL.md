---
name: design-system
description: Choose the project's design system first, on the scaffolded project and before the prototype - three proposals on a Claude design canvas, iterated through the user's comments, then the chosen one goes into src/styles.css and the /design-system page. Use when the user types "/design-system", or asks to create, choose or redo the design system.
---

# design-system · three proposals, one choice

Runs once, first, on the scaffolded project, before the prototype.
Load the `frontend-design` skill first: each proposal must have its own clear direction, not a templated default.

## 1. Brief

- Ask the user for a short brief: the product, for whom, its tone, and the main things it shows (e.g. statuses, types of items). `INTENT.md` does not exist yet; the `prototype` skill reuses this brief.
- Do not read `src/styles.css` or the shadcn components: the proposals start free.

## 2. Three proposals on a design canvas

- Call the artifacts `guide` with `intent: "design"`: it names the account's Design type. Then `create_from_type` with that slug and a title (`Design system · <project>`), and follow the instructions it returns.
- The canvas: one `.dc.html` file per artboard, placed by `canvas.json` (position, size, title).
- Three clearly different directions, one artboard each, side by side. Each one with its own styles:
  - colors, light and dark;
  - fonts, chosen on Fontsource (so they install later with `pnpm add @fontsource/<font>`);
  - radius and spacing;
  - what each color is for: one color per status or state of the product, plus success and danger; never two meanings for one color;
  - two kinds of badge: filled for a type (e.g. client, prospect), outlined for a state (e.g. a stage), neutral grey when nothing is chosen;
  - the usual elements: headings and text, buttons, input with its label, select, badge, card, error message;
  - a short sample of a screen from the brief, with realistic French content.
- Each artboard names its direction in one line and says why it fits the product.
- Give the user the canvas link: it is private to them until they share it (this server cannot share it). Nothing in the project changes.

## 3. Iterate through comments

- STOP: the user reviews the canvas and comments on it, when they want.
- On their return: read the comments (`read_comments`) and the live canvas files first, since the user may have edited the canvas directly; then change the canvas (change, mix, drop, add a direction), reply to each comment and resolve it.
- Repeat until the user validates one direction.

## 4. Apply the choice

- Only now read `src/styles.css`, `src/components/ui/` and the `/design-system` route.
- `src/styles.css`: the validated direction mapped onto the shadcn tokens (`--background`, `--primary`, `--radius`…), light and dark. A new token goes in both.
- Fonts: `pnpm add` the Fontsource packages, imported at the top of `src/styles.css`; remove the ones no longer used.
- `/design-system` route: shows every token and every component in `src/components/ui/` with the new design.
- Optional, if the user wants it: copy the final canvas sources (`canvas.json` and every `.dc.html`) to `doc/visuels/design-system/project/`, following `.claude/rules/visuals.md`. They need the canvas runtime: the link stays the way to view them. Edits made on the canvas afterwards are not copied back.

## 5. Verify

- `vp check` and `vp test` pass (`src/__tests__/theme.test.ts` checks every token exists in light and dark).
- `vp dev`, then open `/design-system` in light and dark.

Next step: the `prototype` skill.

Next step: the `mockups` skill.
