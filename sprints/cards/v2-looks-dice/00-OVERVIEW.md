# Card V2LD: the looks dice (step 955)

Card C2 of the action battle (design `docs/designs/action-battle/design_draft.md`, piece 3; record `docs/design-records/action-battle.md`,
approved). Queue after V2FD and V2AC (landed).

**Why.** Two things that only make the screen look alive draw from the world's dice (`engine.rng`) today: the screen effects
(main.js hands fx `random: () => engine.rng.next()`, drawn on a wall-clock loop for the overlay flashes) and the gain specks
(systems/gains.js). A storm room's flashes or a level-up's specks would then move the world's dice by an amount tied to time, and a
seeded play-through would not repeat. This card gives the engine a second stream, `engine.looks`, made at boot from `Math.random`
(never from the world's dice, never saved), and points both at it. Rule after this card: nothing draws from the world's dice while a
fight is open except `fightDice`, once. **Nothing on screen changes.**

**What it copies.** Nothing from Solarus or Tuxemon: the engine's own `core/rng.js makeRng`, as `core/wander.js` keeps its own dice.

| step | files | what |
|---|---|---|
| 955 | `main.js`, `systems/gains.js` | `engine.looks = makeRng(<from Math.random>)`; fx's `random` and the specks' `rnd()` draw from it |

**The test:** `tests/step-955.mjs`, Node, run from the build folder as `node plans/v2-looks-dice/tests/step-955.mjs`. It reads
main.js (it starts Phaser, so it is read, not run) for the looks dice and fx's `random`, then runs systems/gains.js on the card's
stand-ins (`tests/fakes.mjs`, `assets/gains.json` from card V2GN) with counted dice: specks shown, the world's dice not drawn once.

**Fail, then pass** (6 Dec, on a scratch copy of `engine/` as in the working tree with CinderKing's `data/` and `assets/` over it and
every card in `plans/`; the reference diff applied with `patch -p1` rebuilds the files exactly):

| test | before | +955 |
|---|---|---|
| step 955 | FAIL | pass |

**Older tests** (the way `sprints/v2pipe.sh` runs them: every landed card's step tests not in `sprints/v2-superseded.txt`, and
`test/review/r*.mjs`): before 246 pass, 11 fail (step-955 itself among them); after 247 pass, 10 fail. The 10 fail before the card
too. No new failure.
