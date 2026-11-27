---
design: map-machine
status: approved
review: docs/designs/map-machine/review-1.md
approved-by: operator
approved-on: 2026-11-25
approval-quote: yes I do
opened-on: 2026-11-25
needs-design-because: 1. a new module (art/machine/), and 2. a data shape others read (plan.json, sizes.json, the run outputs the game card copies)
---

# The map machine: a painting in, a crisp pixel map out

Full draft: docs/designs/map-machine/DESIGN.md (draft 2, after review 1). Decisions D1-D6 there: footprints from the size catalogue
(art/library/sizes.json); grid read by vision and checked by rules (existing grid when the area is in the game); fix loop 3 rounds,
$3 per area; ends in Under review; cloud for vision, Retro Diffusion for pieces, scripts for the rest; lives in art/machine/.

## Review findings

| # | Finding | Outcome | Note |
|---|---|---|---|
| 1 | Vision step has no way to run from a script | fixed | the game agent is the eyes (author: "why not doing the eyes ourselves"): run.py pauses at read and check (read / build / fix) |
| 2 | Grid size guessed from the painting | fixed | --grid or --size required; painting resampled for reading |
| 3 | Library reuse near zero (no cat_kind/region) | fixed | cat_kind + region in index; first runs generate |
| 4 | Exact-size generation impossible | fixed | fit inside footprint; whole-factor shrink |
| 5 | Catalogue size ambiguous; no anchor | fixed | base_h, over_rows, door, anchor bottom-left of base |
| 6 | Doors not automatic | fixed | door centred in prompt; door_dx found once by vision |
| 7 | No filler for bare solid cells | fixed | Fill stage; < 5% bare |
| 8 | Hole check misses the lost wall | fixed | base rows >= 90% opaque |
| 9 | Fix loop may not converge | fixed | only checked piece problems regenerated; best kept |
| 10 | Rejects fill the shared library | fixed | run folder first; library after approval (D4) |
| 11 | Outputs don't match the game | fixed | paint.json fragment + MAPS rows + map key |
| 12 | Ground underspecified; crypt a poor first pilot | fixed | tileset contract; three-type priority; Brindlemere v17 first (D7) |
