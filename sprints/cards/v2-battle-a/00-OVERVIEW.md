# Engine v2, card XA (milestone M3, battle): the battle screen and losing a fight (steps 670-675)

Steps 670-673 write `systems/battle.js` (APPENDIX-D page D21): the battle screen the author approved (card CK-161B; the picture
`plans/v2-battle-a/assets/ref-battle.png`): the backdrop of the land (data/backdrops.json), the foe's portrait (32x32 at 2x), Rowan's
own sprite at 2x facing the foe, the foe and hero panels with HP bars, the command menu Attack / Item / Run, and the log that tells the
fight in the words of data/battle.json, the d20 roll as one line. Part 1 draws the screen; part 2 is Attack; part 3 Item (a potion) and
Run; part 4 the end (spoils, flight, defeat) and closing. All the maths is `core/battle-rules.js`. Steps 674-675 write
`systems/defeat.js` (D22): a lost fight draws one outcome of data/defeat.json, takes its price, and Rowan wakes at home. Write only the
file each step names.

The card's little game tree `plans/v2-battle-a/assets/game/` holds the data of the current build (srd rules, a few items and monsters,
battle.json with the foe portraits, backdrops.json, defeat.json), the cast, the layout numbers, the texts, Rowan's sheet, the foe
portraits sheet and the font. Every step is tested in Node with stand-ins (`tests/fakes.mjs`, `tests/mk.mjs`) and the real core files
and `pages/parts.js`; 673 and 675 also in headless Chromium on the test stage `assets/stage.html` with the real base files, through the
suite's harness and driver (`tests/browser.mjs`).
