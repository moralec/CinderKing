# Card V2AS: the arena's screen (steps 960-962)

Card C5 of the action battle (design `docs/designs/action-battle/design_draft.md`, piece 5 and "Fixed steps, the frame loop and the
tests"; record `docs/design-records/action-battle.md`, approved). Queue after V2BS.

**Why.** `core/arena.js` (card V2AC) holds the rules and the state and draws nothing. This card adds `systems/arena.js`: it builds
the arena's input from the game's data, draws the fight (one painted picture at (0, 0), Rowan's sprite, the foe's frames or its
still portrait bobbing, two HP bars), turns each frame's time into fixed steps of 1/60 s (at most 4 a frame), reads the arrows held
and A as a press, and draws what each step's events say: the die tumbling over the target then the real d20 and one word (Hit!,
Miss!, Critical! from texts.json), the damage floating, the foe's "!" in its tell, a slash, a red tint after a hit and a blue one
while drinking. `stepN` serves the test hook. main.js puts its update in the frame list. **Nothing calls it yet** (card V2AM does),
so the game does not change; CinderKing has no `layouts.arena` yet, so it gets no `engine.arena`.

**What it copies.** The hero's and enemies' states of Solarus, already in `core/arena.js`; the frame loop of the engine's own gains
and hint (`everyFrame`). No code from Solarus or Tuxemon (GPLv3; the engine is MIT).

| step | files | what |
|---|---|---|
| 960 | `systems/arena.js` (new) | `arenaInput(content, spec)` (pure); `createArena(engine)`: `open` draws the picture, Rowan, the foe, the bars; `view`, `close`; the input mode is named `battle`, as the menu battle's |
| 961 | `systems/arena.js` | `update(ms)` into fixed steps; the keys; `stepN(n, keys)`; the events drawn |
| 962 | `main.js` | `engine.arena` when the game has `layouts.arena`; its update in the frame list with `clock.now()`'s time |

**Two departures from the design, for the author:**
- Time is kept in sixtieths of a microsecond, not whole microseconds as the design says: in whole microseconds a 1/30 s frame
  (33 333 µs) falls short of two steps (2 x 16 666.67), and the 30-frame test fight ran a different fight. In sixtieths a step is
  exactly 1 000 000 and both frame rates give the same fight.
- The design's table says "on the card's browser stage"; Qwen's build folder has no browser and no game data, so the tests run in
  Node on the stand-ins of card V2FD (`tests/mk.mjs`, `tests/fakes.mjs`) with the card's own game (`assets/game/`: V2FD's, with the
  arena's data, the menu's layout and the help words added). A tint is a see-through rectangle over Rowan: the engine's drawing has
  no tint.

**The tests:** `tests/step-960.mjs` to `tests/step-962.mjs`, Node, from the build folder. 961 plays three scripted fights at 60 and
at 30 frames a second (keys changed only on even steps) and finds the same rolls, HP, end and step; a 1 s frame runs 4 steps.

**Fail, then pass** (6 Dec, scratch copy with V2LD, V2AD and V2BS applied; the reference diffs rebuild the files exactly):

| test | before | +960 | +961 | +962 |
|---|---|---|---|---|
| step 960 | FAIL | pass | pass | pass |
| step 961 | FAIL | FAIL | pass | pass |
| step 962 | FAIL | FAIL | FAIL | pass |

**Older tests:** see V2AM's overview (one run over all five cards: no new failure after the step-702 fix there).
