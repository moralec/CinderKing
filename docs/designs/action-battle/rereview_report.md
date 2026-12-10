# Re-review: Action battles (implementation readiness, after the revision)

**Date:** 2026-12-06. **Reviewer:** fresh-context implementation-readiness reviewer (egm-implementation-readiness), read-only.
**Target:** design_draft.md as revised after consolidated_review_report.md.

## A. First-review findings
Closed: B1-B5, M1-M5, M7-M21. Open: M6 (the (i) popup had no owning card row).

## B. New problems (R1-R13)
1. Major: the shared round has no path into core/arena.js (C1 needs `round` in both `moves`); no card builds the `newArena` input.
2. Major: rule 11 said the foe walks in during `enter`; C1 has it wait on its spot. The hero could strike an entering foe.
3. Major: "a frame outside its sheet" cannot be checked in content.js (PNG sizes unknown there).
4. Major: `arenaStep(n, keys)`: keys per step or all n; a draught never leaves the bag; heal number or item id; `canPause` not obeyed.
5. Major: "HP written back at the end, as today" is false (today after every turn); autofight and balance read `party[0].hp`.
6. Major: "a press goes to the first step of its frame" drops presses at 60 fps; 1/30 vs 1/60 needs presses on even steps; the running total's unit is unstated (float drift).
7. Major: the (i) popup: steps run while `talk.say` is open; autofight does not handle the talk mode; `controls_help` must be pages plus help rows.
8. Nit: Goals says main.js does not change, but steps 955 and 962 change it.
9. Nit: the looks dice have no named seed.
10. Nit: rule 7: after a roll the bold count starts at 1.
11. Nit: balance.mjs and replay-rpg.mjs compare with 'win'/'lose' and an old lastRoll shape; the band is measured without potions.
12. Nit: the C1 overview names old card numbers.
13. Nit: the room's placement on screen is not stated.

Engine claims verified true: everyFrame in main.js, clock.now(), input.down(), draw.image with screen.loadImage, talk.say(..., {help}), the 'battle' mode name, ContentError and hand-written checks in content.js, gains anchoring on the hero's map actor, the world-dice draws in fx and gains. Rules 1-10 match C1.
