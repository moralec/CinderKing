---
design: door-conditions
status: approved
review: docs/designs/door-conditions/review-1.md
opened-on: 2026-12-01
needs-design-because: 2. a changed data shape something else reads (new properties on the map file's door, exit and block objects, read by the engine, the story compiler, the suite's map reader and data check, and the sample game's map writer)
approved-by: operator
approved-on: 2026-12-01
approval-quote: "Approve and gate-off. I want you to work until the end unsupervised."
---

# R3: doors, exits and blocks that open on a condition, written in the map

Step R3 of the second refactor (docs/BACKLOG.md). A Tiled door, exit or block can carry `until` (open while true, cond.js forms,
commas for AND), `shut` (a line id in `data/texts.json` key `shut`) and, on an exit, `to`. The story pack's `locks` and `gates` answer
first and keep CinderKing exactly as it is; the map's condition answers after. One engine card of four steps (`core/tiled.js`,
`core/passage.js`, `core/content.js`, `systems/walk.js`); the sample's data is written by Claude through `write_tmj.py`. The screen
change is in the sample game only (the hall door waits until Tamsin has spoken to the keeper). Full draft:
docs/designs/door-conditions/DESIGN.md (draft 2).

The open questions of draft 1 were settled by the author's reference-engine rule (1 Dec): DESIGN.md D9 to D12.

## Review findings

Review 1 (docs/designs/door-conditions/review-1.md) and one finding from the R5 draft (docs/designs/sample-chapter-2/DESIGN.md).

| # | Finding | Outcome | Note |
|---|---|---|---|
| 1 | "Presses A on" a shut exit or block cannot happen: `reach.js:46-51` targets only doors with a `to` | fixed | D2: A applies to doors only (through `throughDoor`); exits and blocks are walked into |
| 2 | D7 leaned on R2 checking maps against `schema.json` `properties`; R2 checks no maps | fixed | D7: `schema.json` is not changed; the checks live in `loadMap` (card step 3) and `data-check.mjs` (Claude-side) |
| 3 | Two differing `to`s cannot be a "load error" in `parseMap`/`shutBy`; a missing `shut` id should fail before the first walk | fixed | D5: both checks in `loadMap` (new card step 3, `core/content.js`) and in `data-check.mjs` |
| 4 | "Shut with no line" means two things: a pack gate with no line/do lets the hero through, a map way is solid | fixed | D2 and D12 state the difference; step 2's test has both cases |
| 5 | The property should be `until`, the gates' word with the same polarity, not `when` | fixed | D9: `until` (Solarus `opening_condition`, Tuxemon `cond`; our existing word) |
| 6 | The Solarus copy is cited "from memory", but solarus.md:221-222 and :260-262 cover it; cite Tuxemon's `door` (:297) | fixed | "What it copies" cites them; `shut` = `cannot_open_dialog` |
| 7 | `shutBy` cannot reach `texts.shut` with only `pack` | fixed | D4: `shutBy(map, kind, name, state, content)` |
| 8 | Step 1 leaves out the new `to: null` on exits | fixed | Step 1's test names it |
| 9 | Say "`data/texts.json` key `shut`", not `texts.shut`, so no one looks in the pack | fixed | D1 and throughout |
| 10 | The sample line nearly repeats the start line and names the keeper differently | fixed | Line is now "I should hear what the keeper wants before I go out." (id `see-keeper`) |
| 11 | `export_tmj.py` and places-file keys serve only the later CinderKing move | fixed | D7: `export_tmj.py` not changed in R3; goes with D11's step |
| 12 | R1b moves `game-v2/test/sample-game/`; paths will change | fixed | Header line: after R1b read the new names |
| 13 | (R5 drafter) Step 5 hand-edits `sample-hall.tmj`, but `board/designs/sample-coast/write_tmj.py` generates it; a rerun would undo the edit | fixed | The sample data step leaves the card: Claude teaches `write_tmj.py` the three properties and reruns it (D7, "After landing"); the card's walk test uses a stand-in map |
