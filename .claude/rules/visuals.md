---
paths:
  - "doc/visuels/**"
---

# Visuals

- Every versioned design canvas lives in `doc/visuels/<name>/project/`: `canvas.json` plus one `.dc.html` per artboard, copied as is from the canvas.
- `<name>` in kebab-case, named after what the canvas covers: `prototype`, `design-system`, a screen (`record-form`), or `lot-<n>` once the lots exist.
- Each one has its canvas link in the README "Visuals" table: the files need the canvas runtime, the link is the way to view them.
- Copy again after editing the canvas: edits made on it are not copied back.

## How to check

`vp check` ignores `doc/visuels/**` (byte-for-byte copies). In review: one folder per canvas, its link in the README.
