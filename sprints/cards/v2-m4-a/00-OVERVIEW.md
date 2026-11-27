# Engine v2, card MA (milestone M4, scenes and wiring): sound, light, the walk's last keys, the whole main.js, the test hook (steps 690-704)

Steps 690-691 write `audio.js` (APPENDIX-D page D36): sounds and loops by id from `data/audio.json`, one volume, files loaded per
scene (`ready`), a missing file is silence and one log line. It plays through the Phaser scene the screen keeps (`screen.scene`), so
its tests give a stand-in scene. Steps 692-694 write `gfx/fx.js` part 2 (D34): `overlay(def)` (a tint, lightning on a timer, rain from
a fixed pool of drops; `data/overlays.json`) and `flash(ms)`, timed only by the clock. Steps 695-697 write `systems/walk.js` part 3
(D17): START opens the Start menu (and drains a `wear` trigger after it), fights after a step in a zone (`pack.encounters`, the game's
dice), `encounters(on)`, and entering at a saved place `{map, x, y, facing}`. Steps 698-701 make `main.js` whole (D37): the runner's
handler table (D20), New game and Continue, and `start()` creating every system and page and opening the title (it uses
`content.items` as `core/content.js` builds it: one table by id). Steps 702-704 write `hook.js` parts 2-4 (D39, A10): the names the suite reads and the set-ups (`actions`). Write only the file
each step names.

The card's little game tree `plans/v2-m4-a/assets/game/` holds a whole `data/` (the manifest with every file of A1, a test pack with
an encounter, the test map `field` (8 x 6, a wheat zone), Brindlemere r04 and Rowan's house r03) and `assets/` (maps, people, portraits,
HUD icons, the font). Every step but 701 is tested in Node with the real core files and stand-ins that record what they are asked
(`tests/fakes.mjs`, `audiofix.mjs`, `walkfix.mjs`, `mainfix.mjs`, `hookfix.mjs`). Step 701 opens the real `index.html` in headless
Chromium through the suite's harness and driver (`tests/browser.mjs` `openGame`): a temporary folder links every file of the build
folder, with the card's game tree as `data/` and `assets/`, and the six page files of cards V2PA/V2PB replaced by the card's stand-ins
(`assets/standins/pages/`), so main.js is judged on its own wiring.
