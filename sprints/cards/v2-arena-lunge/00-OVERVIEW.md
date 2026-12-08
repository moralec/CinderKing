# Card V2LB: lunges, keeping apart, hits on the HP bar, each foe's pace by its speed (steps 970-972)

Card C6d of the action battle: design `docs/designs/action-battle/design_draft.md` with addendum A and **addendum B**
(`addendum-b-lunge.md`, approved 7 Dec: "approved"). Queue after V2AX.

**Why.** The author played the arena on the handheld (7 Dec, play notes 10-13): the slash was a white bar by Rowan's feet, the foe
jumped onto Rowan at its strike and stayed overlapping him, the hits showed as small floating numbers, and every foe struck at the
same pace.

| step | files | what |
|---|---|---|
| 970 | `core/arena.js` | `space` (the least distance between the bodies, default BODY); no jump at the foe's strike; it walks back to reach + 8 while it recovers |
| 971 | `systems/arena.js` (arenaInput), `core/content.js` | a foe's round = arena.round x Rowan's feet / its fastest SRD speed (its own moves round wins); `space` passed on; checks for arena.space, arena.hero.feet, moves.<id>.round, layouts arena lunge and hpbar |
| 972 | `systems/arena.js` | the lunges (Rowan's over his swing, the foe's over the hold); slash and floating numbers only when the layout has them; the HP bar's chip, drain, fill and panel flash |

Everything new is switched on by data: a game without `space`, `feet`, `lunge` or `hpbar` plays as before, except the two rule
changes of step 970 (no jump, the walk back), which the addendum makes for every game.

**Tests:** `tests/step-970.mjs` (the rules, on core/arena.js alone), `tests/step-971.mjs` (arenaInput, and the checks on the engine's
sample game with an arena added), `tests/step-972.mjs` (Node, on V2AX's stage: lunges, no slash, no floats, chip, flash and fill).

**Fail, then pass** (7 Dec, scratch copies of `engine/` at V2AX; each diff rebuilds its file exactly):

| test | before its step | with it |
|---|---|---|
| step 970 | FAIL | pass |
| step 971 | FAIL | pass |
| step 972 | FAIL | pass |

**Balance** (simulated on CinderKing's data with space 24 and feet 30, 300 fights each): the same wins as addendum B's table (wolf
63%, giant wolf spider 84%); walking back does not change them.

**Older tests** (laid out as `sprints/v2pipe.sh` does, 7 Dec): with 970-972, 261 pass and 10 fail: the 9 old ones (898, 927, 691,
699, 701, 868, 947, 763, r15) and **step 953**, which checks the old jump at the foe's strike ("the foe lunged to BODY from him"):
addendum B removes that jump, so step 953 is superseded by step 970 (added to `sprints/v2-superseded.txt`).
