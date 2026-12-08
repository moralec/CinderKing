# Card V2FE: the warning, sounds, big words, the roll in full, a pause and a reward at the win (steps 975-977)

Card C7 of the action battle (addendum D's C7a and C7b in one card): design `docs/designs/action-battle/design_draft.md` with
addenda A to C and **addendum D** (`addendum-d-feel.md`, approved 7 Dec: "approved"). Queue after V2FR.

**Why.** The author's play notes 14-19 (7 Dec), the mock-up (https://claude.ai/artifact/3PQWmpf6hCav1BFDzkqV5i: "This is GREAT>
Approved"), and the d20 picture ("Lets generate a nice dice so it looks pro"; centred numbers: "this is perfect").

| step | files | what |
|---|---|---|
| 975 | `core/arena.js`, `core/content.js`, `systems/arena.js` (arenaInput) | the roll's hold from battle.json arena.hold; the checks of every new field |
| 976 | `systems/gains.js`, `systems/battle.js` | gains shown at a given spot and layer; a won arena fight's gains go to the arena's reward |
| 977 | `systems/arena.js` | the warning, the sounds, the roll in full (a die picture or a box), the big word, a critical's shake, the win's show |

Everything new is switched on by data: a game without the new fields plays as before.

**Tests:** `tests/step-975.mjs` (the rules' hold, arenaInput, the checks on the engine's sample game), `tests/step-976.mjs`
(gains at a spot; battle.js with a stand-in arena), `tests/step-977.mjs` (Node, on V2FR's stage with a hand clock, fx and audio
stand-ins: each part, its timing and places, and the old behaviour without the fields).

**Fail, then pass** (7 Dec, scratch copies of `engine/` at V2FR; each diff rebuilds its files exactly):

| test | before 975 | after 975 | after 976 | after 977 |
|---|---|---|---|---|
| step 975 | FAIL | pass | pass | pass |
| step 976 | FAIL | FAIL | pass | pass |
| step 977 | FAIL | FAIL | FAIL | pass |

**Older tests** (laid out as `sprints/v2pipe.sh` does, 7 Dec): 265 pass and 10 fail with and without 975-977, the same 10 (898,
927, 691, 699, 701, 868, 947, 763, r13, r15). Nothing superseded.

**Checked in the browser** (the CinderKing arena build with addendum D's data on the reference engine): the warning's flashes and
bars, the d20 tumbling and landing with its number centred, "+5 = 19" and "AC 10", the big Hit!, the win's blink, fade, pause, gains
over Rowan, fade out and the map back with the gold counted; no errors. Found and fixed on the way: a killing critical left the
picture shaken through the win (the shake now stops when the fight is over).
