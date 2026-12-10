# Card V2AX: two fixes found on the first arena build (step 969)

Card C6c of the action battle (design `docs/designs/action-battle/design_draft.md` and addendum A, both approved). Queue after V2ST.

**Why.** CinderKing's first build with `"battle": "arena"` (7 Dec, a device-only copy, in a browser) opened a fight and threw a
TypeError on every frame: `open()` waits several frames for the arena's picture to load, main.js calls `update()` meanwhile, and
`draw()` reads Rowan's sprite before it exists. The step tests' stand-in screen loads at once, so no test saw it. With that guarded
(tried in the scratch bundle only), the fight played; but the HP panels' names and numbers were invisible: written in the pages'
ink (`layouts.parts.ink`, #203020), the same colour as the arena's panels.

| step | files | what |
|---|---|---|
| 969 | `systems/arena.js` | `update()` does nothing and `stepN()` throws until `open()` has drawn the fight; the panels' words in `layouts.arena.inks.text`; the extra per-frame `flip` line V2ST added is removed (it broke step 961) |

**The test:** `tests/step-969.mjs`, Node, on V2ST's stage (`assets/game/` is V2ST's). Its stand-in screen holds the picture's load
open, runs frames meanwhile (no step, no error; `stepN` refuses), then lets it load (three frames, three steps), and reads the
panels' inks with and without `inks.text`.

**Fail, then pass** (7 Dec, scratch copy of `engine/` after V2ST; the reference diff rebuilds the file exactly):

| test | before | +969 |
|---|---|---|
| step 969 | FAIL | pass |

**Older tests** (laid out as `sprints/v2pipe.sh` does): on the engine after V2ST, 263 pass and 11 fail (the 9 old ones, step 961
broken by V2ST's extra line, and this card's 969); with 969, 265 pass and 9 fail: the 9 old ones (898, 927, 691, 699, 701, 868, 947,
763, r15).
