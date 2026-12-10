---
design: map-screen
status: approved
review: docs/designs/map-screen/review.md
opened-on: 2026-12-08
approved-by: operator
approved-on: 2026-12-08
approval-quote: approved
needs-design-because: 1. a new module (pages/worldmap.js) and 2. new data shapes (world.json, `visited` in the save, save version 3) and 3. a new input action (`map`)
---

# The map on X, in two zooms

The backlog item of 5 Dec, mock-up approved 6 Dec (https://claude.ai/artifact/3g58oo95aBHL8d9MwiUHnG); 8 Dec: "let's finish the map
too". X shows the area (its painted map shrunk, Rowan's blinking mark, road names at the edges; indoors the outdoor map with the
mark at the door, or the room itself when data says `self`); X again shows Aldermoor (the world painting, visited areas in colour,
a cursor naming areas); X again or B closes. New action `map` (keyboard C, the handheld's X), `visited` in the save (version 3).
Copies A Link to the Past's map screen and Solarus's pause-menu map. Full draft: `docs/designs/map-screen/design.md`.

## Review findings

Review: docs/designs/map-screen/review.md (fresh-context reviewer, 34 findings: 3 blockers, 20 major, 11 nits); the draft was revised the same day.

| # | Finding | Outcome | Note |
|---|---|---|---|
| 1 | see review | fixed | sample game save 3 in M1 |
| 2 | see review | fixed | start map counted by the page, not stored |
| 3 | see review | fixed | upgrade guarded; broken() checks visited |
| 4 | see review | fixed | readSave drops unknown ids, listed in dropped |
| 5 | see review | fixed | SAVE_KEYS and newState named |
| 6 | see review | fixed | door/spot existence checked in data-check |
| 7 | see review | fixed | loaded in main.js; OPTIONAL_FILES |
| 8 | see review | fixed | rooms values are door (or spot) names, as placeOf |
| 9 | see review | fixed | the door's own cell |
| 10 | see review | fixed | claim dropped; animals wandering accepted (as under Start) |
| 11 | see review | fixed | main.js registers openWorldMap |
| 12 | see review | fixed | hook: pressMap, visited, page mode |
| 13 | see review | fixed | sample game gets a 2 x 1 world.json |
| 14 | see review | fixed | layouts.worldmap required only with files.world |
| 15 | see review | fixed | controls step 34, checked in a shot |
| 16 | see review | fixed | row written out (X disc, C key, X pad) |
| 17 | see review | fixed | pad number read on the device; gptk checked; no guess |
| 18 | see review | fixed | exit side from the edge it touches |
| 19 | see review | fixed | no-area case: world page only, cursor on start area |
| 20 | see review | fixed | self map: its own name, no road names |
| 21 | see review | fixed | ground + over under worldmap: keys, freed on close |
| 22 | see review | fixed | every cell required |
| 23 | see review | fixed | names from WORLD-ROADS.md; v1 file retired |
| 24 | see review | fixed | mock-up numbers copied into layouts.worldmap |
| 25 | see review | fixed | at = [x, y] stated |
| 26 | see review | fixed | 1.3% squash accepted, luminance grey |
| 27 | see review | fixed | script in M2 with PROVENANCE rows |
| 28 | see review | fixed | grey as image, colour as sheet |
| 29 | see review | fixed | stops at edge, held arrow repeats |
| 30 | see review | fixed | HUD hides, back with the walk |
| 31 | see review | fixed | terms defined or dropped |
| 32 | see review | fixed | ACTIONS and NO_REPEAT; others ignore it |
| 33 | see review | fixed | status line added |
| 34 | see review | fixed | loss accepted, stated |
