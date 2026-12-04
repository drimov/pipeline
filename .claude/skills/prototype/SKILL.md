---
name: prototype
description: Step after the design system, and first step of a product change - an interactive prototype of the whole application on a Claude design canvas, every screen reachable with fake interactions, previewed on desktop, tablet and phone, iterated with the user until it shows the final product. INTENT.md, the mockups and the lots derive from it. Use after the design-system skill, when the user types "/prototype", or wants to see or change what the product looks like and does.
---

# prototype · see the product before specifying it

The user decides by seeing and clicking, not by reading a spec. The prototype comes first; `intent` then writes down what it shows.

## 1. Ask the minimum

- New project: start from the brief given to `design-system` (product, for whom, tone); ask only what it lacks, such as the problems the product solves. The rest is settled on the prototype.
- Existing project: read `INTENT.md` and the last prototype (link in the README "Visuals" table), ask only about what changes.

## 2. Build it

- Call the artifacts `guide` with `intent: "design"` (and the `design` topic), then make the canvas it describes: one artboard holding the whole app, views switched through state.
- Look: the design system in `src/styles.css`: same fonts, colors and badges as the real app. No validated design system yet: run the `design-system` skill first.
- Styles as named classes, not inline values: one CSS custom property per token of `src/styles.css`, same name (`--accent`, `--muted-foreground`, `--status-won`…), and classes named after what they style (`.panel`, `.next-action`, `.stage-stamp`). Sizes and spacing in those classes too. A color with no token is a new token, added to the design system, never a raw value. This keeps the port to code mechanical.
- Every view and every navigation entry reachable; every action works on in-memory fake data, with a short confirmation message.
- Realistic French content covering the states: empty, long text, every status, overdue, refused, archived.
- A preview bar outside the app: Desktop / Tablet / Phone (the app adapts through container queries), and one toggle per configuration option of the product (e.g. authentication on or off).
- To compare alternatives of one view, show them behind a switch (A / B / C) and recommend one.
- Give the link, and explain each design decision in a few words: why, and what it brings to the product.

## 3. Iterate

- STOP: the user clicks through it and comments, in the conversation or on the canvas.
- Before each change, read the live canvas files (the user may have edited them, comments may be waiting); edit the live file, reply to each comment and resolve it.
- Check every change on the three widths:
  - no horizontal scrolling of the page; tablet and phone use the same layout unless the phone is too narrow;
  - badges and numbers never wrap or overflow; figures of the same kind line up across columns;
  - a whole row or card opens its item; buttons inside it keep their own action only;
  - actions that contradict each other cannot both be applied (e.g. done and postponed).
- Never claim a rendering you have not seen: say it is unchecked.
- Keep, in the conversation, the list of product decisions made along the way (rules, fields, what is out of scope): `intent` starts from it.
- Repeat until the user validates the prototype.

## 4. Keep it

- Copy the final canvas sources to `doc/visuels/prototype/project/` and add its link to the README "Visuals" table, following `.claude/rules/visuals.md`.
- No commit unless the user asks.

Next step: the `intent` skill.
