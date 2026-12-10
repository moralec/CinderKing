# Card V2FR: fight frames for Rowan and every foe, a lunge shape per foe (steps 973-974)

Card C6e of the action battle: design `docs/designs/action-battle/design_draft.md` with addenda A, B and **addendum C**
(`addendum-c-frames.md`, approved 7 Dec: "approved"). Queue after V2LB.

**Why.** The author, on the Gemini mock-ups of every foe's own attack and of Rowan's: "This works gor all so lets do all monsters
like this", "We need also the same for hour hero", "wow this is perfect!". The engine already plays a foe's walk, tell and hurt
frames (addendum A); it has no attack or recoil frame, no leap or flyer, and draws Rowan from his overworld sprite.

| step | files | what |
|---|---|---|
| 973 | `systems/arena.js` (arenaInput), `core/content.js` | `lunge` {arc, lift} and Rowan's `arena.hero.frames` go to the drawing, not the rules; their checks; the foe's frames may have `strike` and `recoil` |
| 974 | `systems/arena.js` | the foe's strike frame while it lunges and recoil frame for 0.25 s after; its picture rises on its arc and is drawn `lift` up; Rowan's frames by state (wind-up, slash, drink, hurt, walk, ready), mirrored to face the foe |

Everything new is switched on by data: a game without `lunge`, `strike`, `recoil` or `arena.hero.frames` plays as before.

**Tests:** `tests/step-973.mjs` (arenaInput, and the checks on the engine's sample game with an arena added), `tests/step-974.mjs`
(Node, on V2LB's stage: Rowan's frames, mirroring, the foe's strike, arc, lift and recoil, and the old behaviour without them).

**Fail, then pass** (7 Dec, scratch copies of `engine/` at V2LB; each diff rebuilds its file exactly):

| test | before 973 | after 973 | after 974 |
|---|---|---|---|
| step 973 | FAIL | pass | pass |
| step 974 | FAIL | FAIL | pass |

**Older tests** (laid out as `sprints/v2pipe.sh` does, 7 Dec): 264 pass and 9 fail with and without 973-974, the same 9 old ones
(898, 927, 691, 699, 701, 868, 947, 763, r15). Nothing superseded.

**Checked in the browser** (the CinderKing arena build with the addendum C data on the reference engine): Rowan's wind-up and slash
with his lunge, the wolf's attack frame on its leap and its recoil, the stirge drawn in the air; no errors.
