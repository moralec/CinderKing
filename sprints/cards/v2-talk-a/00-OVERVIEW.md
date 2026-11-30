# Engine v2, card TA (milestone M2, talk): the script runner and the conversation box (steps 580-585)

Steps 580-582 write `systems/runner.js` (APPENDIX-D page D20): it runs a script, a list of commands (DESIGN 5.2, APPENDIX-A A4.4),
one after another, each to its end. It does `if`, `run` and `choice` itself and hands every other command to a table of handlers
(`main.js` builds the table: the state commands from `core/effects.js`, `say`/`hint` from the talk box, `fade` from `gfx/fx.js`,
`place`/`move`/`face` from the actors, `travel` from the walk). Steps 583-585 write `systems/talk.js` (D19): the conversation box the
author approved (cards CK-96, CK-161B, the picture `assets/ref-talk.png`): the speaker's whole 64 x 64 portrait in the mood of the
line at the left, the name, each sentence on its own row (laid out by `core/textfit.js` `fitPage`), Rowan's replies under a thin rule
with a cursor; and the short hint over the map. Every position, size and colour is in the card's `data/layouts.json` `talk` entry
(read off the picture). Write only the file each step names.

The runner is tested in Node with handlers that record what they are asked. The talk box is tested in Node with stand-ins for the
drawing layer and the input (`tests/fakes.mjs`, `tests/talkfix.mjs`), and in headless Chromium on the test stage `assets/stage.html`
with the real base files of card V2BA (`config.js`, `gfx/screen.js`, `gfx/text.js`, `gfx/draw.js`, `input.js`,
`vendor/phaser.min.js`), through the suite's harness and driver (`tests/browser.mjs`): step 584 compares the box with
`ref-talk.png` pixel by pixel (all but the letters).
