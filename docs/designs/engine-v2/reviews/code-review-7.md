# Review 7: engine v2 battle (card v2-battle-a, steps 670-675) and draw.js sprites

Date 27 Nov 2026. Scratch copy: `~/Work/cinder-review/battle-1/`. It holds a fresh copy of `game-v2/`, the cards `v2-*`
in `plans/`, and `node_modules` from `walk-1`. I did not touch `game-v2/`, `localAI/` or git. The whole diff of the fixes is in
`test/review/fixes.diff`, with paths prefixed `battle-1/`. It covers `systems/battle.js`, `systems/defeat.js`, `gfx/draw.js` and the
new tests.

**Tests.** On the original code every landed step test passed (`sprints/v2-landed.txt`, with the `v2-superseded.txt` ids skipped).
So did r1 to r31: 139 of 139. I added six review tests, `r32` to `r37`, plus a helper, `_battle.mjs`. The helper runs the card's own
Node stand-ins on the **real** `data/`. r32 to r36 each fail on the original code (r32 in canvas). r37 runs the real game (a check of
the whole fix, not a before/after test). After the fixes, all landed step tests and r1 to r37 pass: 145 of 145, r22 included (see
"Runs" below).

**Picture.** `dev/shots/battle-vs-ref.png` puts the fixed battle (real game, the rat, plains) next to `ref-battle.png`. Rowan now
stands at 2x with his feet at [36, 160], all his pixels on the screen, facing right toward the foe. The rat's portrait is 64x64 at
[242, 28]. The panels, menu and log match the reference to within a game pixel. Before the fix: `dev/shots/pages-battle.png`, from
r31 on the original code.

## Verdicts

| File | Verdict |
|---|---|
| `gfx/draw.js` | **fix**, small (B1) |
| `systems/battle.js` | **fix** (B2 to B6). The turn handling is rewritten in place. The exports and the drawing of part 1 are the same |
| `systems/defeat.js` | **fix**, small (B7). The order of the fall, the price, waking at home and the pages is right |

D0 holds after B6: named exports only, no Phaser, `window` or `document`, and every word comes from `texts` or `battle.json`.

## Fixes

| # | Bug (evidence) | Fix | Test |
|---|---|---|---|
| B1 | **`draw.sprite` and `draw.image` ignored `opts.scale`** (known bug 1). D33's handle and the card's contract pass `{scale}`, and the battle passes 2 for both pictures. They came out at 1x: the rat at 32x32, and Rowan at 48x48 placed for 96x96, so he was cut off at the left and floated high (`pages-battle.png`). | `scaleOf()` checks the value and throws `unknown scale` for anything that is not a number above 0. Then `setScale`. `drawn()` gives the size on screen, and a crop is listed scaled. | r32 (webgl and canvas: sizes, the pixels painted, a bad scale throws), r37 |
| B2 | **The Moonpetal Draught was offered in battle, and A on it threw** `reading 'heal'` (known bug 2). The filter was `kind === 'potion'`. | The same `drinkable()` rule as `pages/items.js` after review 6: a potion with `effect.heal` as dice. With only the Moonpetal in the bag, Item says "Nothing to drink." and does not use a turn. | r33, r37 |
| B3 | **The arrows did not move the potion list.** Up and down went to the command menu hidden under the list. So the second potion could never be chosen. After B or a drink, the cursor sat on a row the player had not chosen, and the next A could Run. | While the list is open, every key goes to it: up and down move it, B closes it, A drinks. | r33, r37 |
| B4 | **The second fight closed after its first Attack.** `resultValue`, `toldLines`, `lastRoll` and the list state lived in `createBattle`, not in `fight`. After one fight, the next fight's first A fell through to "closing" and resolved with the **old** result. `view().log` also began with the old fight's lines. The game makes one controller (D37), so every fight after the first was broken. | `fight()` resets them at the start. | r34 |
| B5 | **A boss Run hit Rowan without a word.** The boss branch told only "No running from this fight!". The events after it (the foe's d20 and its blow) were dropped, but HP still went down. The wordings were also drawn with `Math.random`, which the card does not allow (670: `engine.rng.int`), so a seeded fight told a different story each time. | One telling for Attack, Item and Run: `tellEvent()` gives the d20 line and a wording for each event, drawn with `engine.rng`. `turn()` saves HP, sets the bars, tells, and ends the fight. That replaces three copies of about 40 lines each. The rows show the last `log.rows` lines of this turn, and `view().log` gets every line. Before, a long turn kept only its last 4 lines in `view().log`. | r35 |
| B6 | `'AC ' + foe.ac` and `'Lv ' + level` were written in the code. `texts.battle.ac` and `.level` exist, and the card names them. | Read from `texts.battle`. | r35 |
| B7 | **A lost fight could take a quest item.** The 'robbed' outcome took any id in the bag, so it could take the Brass Key, the Moonpetal Draught or Father's Note. The story could then not go on. The card says "the ids of the bag" without saying which, so this is a gap in the card. | A thief takes only an item with a price (`cost_gp`), the same rule the shop uses for selling. **For Carlos:** this also spares Maren's Healing Draught and the SRD magic items, because they have no `cost_gp` either. A `quest: true` field on items would be more exact, but it is a data change. | r36 |

## Checked and right (no change)

- **Turn order and rules.** The hero swings first, and the foe answers only if it still stands. A drink or a failed Run costs the
  turn. Hits, misses and damage are `battle-rules.js`: a natural 20 always hits and doubles the dice, a natural 1 always misses.
  The roll line is "d20: 11 + 0 = 11 vs AC 12", with the right bonus and AC on each side. A drink heals at most up to max HP, and
  the "drink" line shows HP after the drink.
- **Flee.** A Run works 60% of the time (the default in `battle-rules`). A failed Run means the foe answers, and a boss can never be
  fled.
- **Spoils are paid once,** on the turn that ends the fight. XP goes through `grantXp`, and a level-up refills HP and is told. Gold
  is added with `addGold`, which keeps the hundredth, and is shown with `Math.floor` (r37: 15.37 to 16.37).
- **Defeat.** It shows the fall line, takes the price, sets HP, sends Rowan to `rowan-house#bedside`, then shows the outcome pages.
  A probe in the real game, at HP 1 against an ogre with 'hand' forced: lost, woke at rowan-house 3,4, HP 12/12, gold 15.37 to
  13.83, walk mode on top, HUD back.
- **Closing.** Everything the battle drew is freed: the backdrop, both sprites, the group, and the hero's last bar. The walk mode is
  back on top and the HUD is shown again with fresh numbers (`show(true)` calls `refresh`). Rowan walks after the fight (r37).

## Open (not fixed; for the author or a later card)

1. **The look differs from ref-battle.png in two ways that come from the data or the art, not the code.** (a) The reference shows
   oval shadows under Rowan and the foe, but no layout or data names them. (b) The `plains` ridge is 3 to 6 px high, so it barely
   shows. The reference's hills are about 10 to 14 px high (`backdrops.json`). The "AC" label also ends 2 px left of the
   reference's, so it touches the end of the bar (`layouts.battle.foe.ac` [135, 18]; [137, 18] would match).
2. If `engine.defeat.fall()` rejects, the fight's promise never settles (`close()` has no `reject` path). It is a small fix, but I
   left it out because it has no test.
3. On a loss the battle closes and the HUD shows over the old map **before** the fall line. It would read better to hold the HUD
   until after the fall. That is a design call.
4. `texts.battle.found` with several items can run past the log's 37 columns, because a label does not wrap. The Prologue's rat
   drops nothing.
5. The battle is not wired into `main.js` yet (`battle: null`). r31 and r37 create it by hand, as a later card will.

## Runs

- Baseline (original code): 139 PASS, 0 FAIL. After the fixes: 145 PASS, 0 FAIL (the 139 plus r32 to r37). r22 passed both times. Superseded step-411, 422, 492 and 493 were skipped.
- To run the new tests from the folder: `for t in test/review/r3[2-7]*.mjs; do node $t; done`. r32 and r37 run headless Chromium.
