# Card V2BE: the command menu goes when the fight is over (step 897)

The author, 30 Nov: "After an enemy is beaten the attack, run etc options should disappear."

Today `systems/battle.js` `turn()` writes the end lines (won and spoils, got away, or the defeat) in the log when the fight is over,
but the command panel and its rows Attack / Item / Run, with the cursor, stay drawn until A closes the screen. This card takes the
panel and the list down at that moment, for every result (won, fled, lost). The keys are unchanged: after the end only A works and
it closes the screen as today.

| step | file | what |
|---|---|---|
| 897 | `systems/battle.js` | keep the command panel's handle; in `turn()`, when `f.over`, destroy the menu list and the panel after the end lines are made. |

No data changes. `shot-before.png` (today: the menu still drawn under "Bat is beaten!") and `shot-after.png` (the reference: the
menu gone, the end lines in the log) are the real game at 2x.

**Test:** `tests/step-897.mjs` (Node, the stand-in engine of card V2BL copied here: `tests/fakes.mjs`, `tests/mk.mjs`,
`assets/game`). It FAILS on the current tree and PASSES with the reference.
