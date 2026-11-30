# Engine v2, card WA (milestone M1, walk): the map file, the loader, the map on the screen, people on it (steps 520-528)

Steps 520-521 write `core/tiled.js` (APPENDIX-D page D12): our own reader of a Tiled map file, the container of a painted map
(APPENDIX-A A2). Steps 522-523 write `core/content.js` (D13): loading `data/game.json`, the files it lists and the maps. Steps
524-525 write `systems/map.js` (D15): the ground and over pictures drawn whole, what is solid, the camera. Steps 526-528 write
`systems/actors.js` (D16): Rowan, the people and the things as sprites, one tile a step by the clock, the shortest way to a cell.
The maps are the map machine's runs exported by `tools/maps/export_tmj.py`: Brindlemere r04 and Rowan's house r03, in the card's
little game tree `plans/v2-walk-a/assets/game/` (`data/maps/*.tmj`, `assets/maps/*.png`, a cast, two people's sheets). Write only the
file each step names.

The `systems/` steps are tested twice: in Node with stand-ins that record what was drawn (`tests/fakes.mjs`), and (525, 528) in
headless Chromium on the test stage `assets/stage.html`, which boots the real base files of card V2BA (`config.js`, `gfx/screen.js`,
`gfx/text.js`, `gfx/draw.js`, `input.js`, `vendor/phaser.min.js`) through the suite's harness and driver (`tests/browser.mjs`).
