# Card V2AC: the arena's rules, pure (steps 952-954)

Card C1 of the action battle (design `docs/designs/action-battle/design_draft.md`, record `docs/design-records/action-battle.md`).
**Written on top of card V2FD** (steps 949-951: `strike()` in `core/battle-rules.js`). **Queue only after the design is approved.**

**Why.** Every fight moves into a small walled room: Rowan walks, A swings, one foe walks at him, shows a tell and strikes. There is
no dodge: an attack is committed when it starts, and the d20 against AC (`strike()`) decides. This card writes those rules as one
pure file, `core/arena.js`, with no drawing: `newArena(o)` makes the state, `step(a, keys)` advances it by 1/60 s and returns what
happened (`swing`, `short`, `tell`, `roll`, `hurt`, `bold`, `drink`, `run_fail`, `no_run`, `over`). The screen that draws it and the
switch in `fight()` are cards C5 and C6. **Nothing on screen changes in this card**, and no existing file changes.

**What it copies.** Solarus, behaviour only (GPLv3, the engine is MIT): the hero's states (free, sword swinging), an enemy that walks
to the hero, attacks and recovers, the knockback and the blink after a hit. Tuxemon: a monster's moves as data. The Legend of Zelda,
A Link to the Past: a foe's tell before it strikes, in a one-screen fight. The numbers in the tests come from the mock-up the author
played (Rowan 62 px/s, a Risen 20 px/s with a 0.75 s tell).

| step | files | what |
|---|---|---|
| 952 | `core/arena.js` (new) | `newArena` (checks every number, names the bad one; both sides take the longer reach), `step`: Rowan walks (walls, never into the foe), the foe enters then walks to him; `STEP`, `HOLD`, `BODY` |
| 953 | `core/arena.js` | the swing (committed at the press in reach; a short swing rolls nothing), the tell (committed when it starts; the lunge follows Rowan), the roll through `strike()`, the 19-step hold, the hit (blink, 8 px push), the round clock, the bold foe; `canPause` |
| 954 | `core/arena.js` | a draught (heals, then one round standing), Run (a roll against `flee`, `no_run` for a boss), neither during a tell; the end: won, lost, fled |

**The tests:** `tests/step-952.mjs` to `tests/step-954.mjs`, Node only, with the arenas of `tests/_arena.mjs`. Among them: 60 steps
east move Rowan exactly his speed; the foe enters for 0.5 s and walks its speed; a short swing rolls nothing and the next A waits
78 steps; a swing in reach rolls 15 steps after the press, asks the dice `int(20)` then the damage, holds 19 steps with nothing moving,
then hurts (blink 30, push 8 px over 9 steps); Rowan walking out of reach during a tell is still struck, the foe lunging to `BODY`
from him; 2 s without a blow makes a foe 40 px away (reach 26) bold and it tells from there; in 50 s of A on every step no side ever
rolls twice within 78 steps; hitting from a longer reach and stepping back still draws the foe's strikes (at least one for every two of Rowan's); a draught during a tell is not drunk; Run gets away at 0.59 against 0.6 and not at 0.6; a boss gives
`no_run`; 200 whole fights with a simple policy all end within 100 s, the same seed the same way.

**Fail, then pass** (run 6 Dec on a scratch copy of `engine/` with card V2FD applied, CinderKing's `data/` and `assets/` over it,
each step's reference diff applied in step order):

| test | V2FD | +952 | +953 | +954 |
|---|---|---|---|---|
| step 952 | FAIL | pass | pass | pass |
| step 953 | FAIL | FAIL | pass | pass |
| step 954 | FAIL | FAIL | FAIL | pass |

**Older tests:** the card only adds `core/arena.js`, which nothing imports yet, so no older test can change.

**Balance seen on the reference** (the step 954 policy, 3 draughts of 7): Rowan (AC 15, +5, 1d8+3, 20 HP) beat the Risen 100 times
in 100 (7.6 s a fight) and the wolf 94 in 100 (5.5 s). Tuning is data (the tuning gate G1), not this card.
