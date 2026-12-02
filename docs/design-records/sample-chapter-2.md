---
design: sample-chapter-2
status: approved
review: docs/designs/sample-chapter-2/review-1.md
opened-on: 2026-12-01
needs-design-because: 2. a changed data shape something else reads (the sample game gains a second pack listed with `begins` in its game.json, a third map, a door with a condition and new story sources, read by the engine's loader, the story compiler, the data checker and the suite), and 3. a changed command (the sheet's quest step gains `sets`)
approved-by: operator
approved-on: 2026-12-01
approval-quote: "Approve and gate-off. I want you to work until the end unsupervised."
---

# R5: the sample game's second chapter

Step R5 of the second refactor (docs/BACKLOG.md). Draft 2 (1 Dec) follows R3 draft 2 and R4 draft 2. The sample game gets pack
`S2`, "The Dark Lamp", which begins when Wren's last talk of chapter 1 sets `parcel-delivered`. Content only: one small new map
(the lamp room, up the stair already painted in the hall), a stair door shut until then (R3 `until`/`shut`, written by
`board/designs/sample-coast/write_tmj.py`), a flask on the shore, a locker (R4a: a kind with `is: "container"` and `sprite_used`,
expanded by `tools/story/pieces.py`), Wren in the lamp room with `face: keep` (R4b). The one code change is in the story compiler
(`sets` on a quest step), by Claude. No engine file changes; if one is needed it is a finding against R3/R4. Proven by
`lift.sample.compile` (both packs), `lift.sample.play` with S2 listed (no leak), and a new `lift.sample.chapter2` that plays across
the boundary by keys. Full draft: docs/designs/sample-chapter-2/DESIGN.md.

Decided by the reference-engine rule (the author, 1 Dec), in place of questions: the flag is set by the talk that ends the chapter
(Solarus `game:set_value`, Tuxemon `set_variable`); the lamp room is painted in the game's own art like the coast maps (both
engines); the new test drives the real game by keys (Solarus's testing quest); nobody wanders (both engines; R4b D10).

Depends on drafts in review: R3 (`until`, `shut` under `data/texts.json` `shut`, `write_tmj.py`), R4a (`is: "container"`,
`sprite_used`), R4b (`face` on a place, accepted by the compiler), R2 (zero warnings on both packs).

## Review findings

| # | Finding | Outcome | Note |
|---|---|---|---|
| X1 | (against R4a) R4a breaks `lift.sample.play`, which finds the chest by `open: loot` in `says` | fixed | R4 D3: `says` unchanged byte for byte (R4 record R5-1); R5 draft 2 drops the risk |
| X2 | (against R4b) The compiler must copy `face`/`walk` from `staging.places` | fixed | R4 D9: places copied as written (`emit_engine.py:569`), the check at `:2502` accepts them (R4 record R5-2) |
| X3 | (against R4b) D9 had Wren wandering in the yard, but her only place is the hall | fixed | R4 D10: no wanderer in any game (R4 record R5-3); R5 D7: nobody wanders |
| X4 | (against R3) Step 5 hand-edited `sample-hall.tmj`, which `write_tmj.py` generates; a rerun would undo it | fixed | R3 D7 and "After landing": `write_tmj.py` learns the properties (R3 record 13); R5 D2 extends the same script |
| X5 | (against R1b/R3) `write_tmj.py` hard-codes `game-v2/test/sample-game` | deferred | until R1b, which lands last and updates it; R3 draft 2 adds only a header note (R3 record 12); the script's `MAPS` is updated by whichever of R1b and R5 lands second (R5 Risks) |

## Deviations found while building

Built 2 Dec 2026 on the branch `second-refactor` (after R2, R3, R4a and R4b landed), by a session agent working unsupervised
(the operator's approval quote). Every doubt was settled by what Solarus or Tuxemon does. No engine file changed.

| # | Deviation | Why |
|---|---|---|
| 1 | The lamp room has a door `stairs` and the spots `keeper` and `locker`; D3's "spots `stairs`" is that door, not a spot of the same name | the hall's door leads to `sample-lamp#stairs`; a door is a place (core/tiled.js placeOf finds a door before a spot, so a spot of the same name would never be used). Solarus: a teletransporter's destination is an entity of the map, here the stair itself |
| 2 | Wren's lamp-room place is two entries, `active:sample-lamp` and `done:sample-lamp` (the mark adds `parcel-delivered` to each) | D3 says "while sample-lamp is on or done", and a condition has no "or" (core/cond.js). Both engines read the first entry that holds; two entries are the data-only way |
| 3 | Wren's place says `facing: up` (toward the lamp) with `face: keep` | D3 gives no facing; she tends the lamp, so she faces it and keeps her back to the hero when spoken to (Solarus's NPC subtype 0, which R4b copies) |
| 4 | The flask's spot is 7,3 of the shore, on the grass west of the boat | D3 says "beside the boat, off the tide pools"; 7,3 is two steps off the path from the door and far from the zone (rows 6-8), so no fight on the way |
| 5 | The lamp room's style picture was the sample's own `sample-hall.png` at 4x, not `anchor-room-4x.png` (CinderKing's room, which the hall was painted from) | D6's own rule: each game's maps in its own art; the room below is the closest reference and keeps one lighthouse |
| 6 | Both takes painted a doorway into the bottom wall (copied from the hall reference); it was filled by hand with the wall-top pixels beside it (22 x 18 px moved, no new paint) | the hall's own doorway was narrowed by hand the same way (PROVENANCE.md, sample-hall.png); the room's only way out is the stair |
| 7 | The spend was not told to the author before the first call (D6): the run was unsupervised. Two calls, $0.137, within the brief's $0.50 cap; logged in board/designs/sample-coast/cost.jsonl and PROVENANCE.md | the operator's approval asked for the work to run to the end unsupervised |
| 8 | The painted lamp is unlit and stays unlit; Wren's words say she has filled it and it will burn tonight, not that it burns now (review 2, finding 1) | a lit lamp needs a new picture: a map patch (`patches`, read by core/story.js patchesOn, as P.json's `east-gate-open`) or an overlay light are pack data the engine already reads, so no engine work, but R5 makes no new art beyond the map itself. A lit-lamp patch on `done:sample-lamp` waits for the author's go |
| 9 | tools/story/storytree.py now reads a journal line's `when` as a list too (not in the design's list of changes) | a later pack's lines carry the chapter's mark, a list: the story tree failed for S2, and already for the stub C1 (it never fails the compile, it said "the story tree failed") |
| 10 | `sets` on a step that is not a talk, an undeclared flag, or a value that is not a string each stop the compile | D4 adds `sets` to the talk step only; Solarus and Tuxemon set the value in the event's own script, which here is the talk |
| 11 | `oil-flask` is in data/items.json, as the parcel, and like `wren-parcel` no command gives it | D3 says "one quest item, as the parcel"; the fetch thing moves the quest on and the parcel is never given either |
| 12 | lift.sample.play and lift.sample.chapter2 share a helper (`sampleKit`, `playSampleChapter1` in tests/lift.mjs): the six chapter-1 steps moved there unchanged but for `throughDoor`, which now takes where the door leads, and step 3, which checks the encounter's map, not `D.game.maps[1]` | the hall has two doors (as the design says); the game's `maps` list gained the lamp room |
| 13 | lift.sample.chapter2's step 1 checks the stair at the start; "the flask is not drawn, not solid" is checked when chapter 1 first reaches the shore (step 1b, after chapter 1's step 3) | the flask is on the shore, not in the hall, so it can only be looked for there; it is still before the boundary |
| 14 | test_sources used `S2` as the name of a pack not yet in the folder; it now uses `S3`, and a second case reads the sample's own S and S2 | the sample game has an S2 now |
| 15 | write_tmj.py's `MAPS` still names `game-v2/test/sample-game` | X5: R1b has not landed, so R1b updates it when it moves the folder |
| 16 | The hall's stair opens when chapter 1 ends (Wren's last talk sets `parcel-delivered`), before the shore's thought turns the lamp quest on: a player who goes straight up finds the lamp room empty but for the locker (review 2, finding 3) | D2 says so: the stair waits for the chapter's flag, the one thing a later chapter may put on an old map. It is no soft-lock (the trigger is guarded and `once`; the locker is not re-lootable), the room is a quiet place to find before the story names it, and opening it on the quest instead would need a second flag or two ways, since a condition has no "or". Both engines open a way on one savegame value; accepted |

## Review 2

docs/designs/sample-chapter-2/review-2.md (fresh reviewer, 2 Dec: approve; 1 should-fix, 6 nits).

| # | Finding | Outcome | Note |
|---|---|---|---|
| 1 | Deviation 8's reason was wrong (a patch or a light is pack data, not engine work), and Wren's lines said the lamp was lit beside a dark picture | fixed | deviation 8 reworded; the lamp stays unlit until the author gives the go for new art; Wren: "There. She is full again, and the ships will see her tonight." and "Hear the sea? It will sound calmer once she is burning."; the end journal "Keeper Wren has filled the lamp. It will burn tonight." |
| 2 | Wren says there is no oil in a room painted with oil cans | fixed | "The lamp went out at dusk and every can up here is dry. My flask is down by the boat." |
| 3 | The stair opens before the chapter's opening thought | accepted | deviation 16 |
| 4 | The stage-1 journal line knew Wren was in the lamp room before Tamsin did | fixed | "I have the oil flask. The keeper will want it for the lamp." |
| 5 | lift.sample.play's status line claimed a leak check it does not make | fixed | tests/v2-status.json: the leak checks are lift.sample.chapter2's 1 and 1b; play runs with chapter 2 listed |
| 6 | Nothing checked that the shore's thought plays once | fixed | lift.sample.chapter2 step 3b: through the hall and back out to the shore, no page holds the thought |
| 7 | lift.sample.chapter2 step 7 checked the map, not the cell, after Continue | fixed | it compares map, x and y with where the hero was saved, as lift.sample.play does |
