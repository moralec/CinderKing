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
