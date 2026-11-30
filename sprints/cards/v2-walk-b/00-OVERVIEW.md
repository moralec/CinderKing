# Engine v2, card WB (milestone M1, walk): walking on the map, the page parts, the HUD (steps 540-546)

Steps 540-541 write `systems/walk.js` part 1 (APPENDIX-D page D17): entering a map (fade, load, the story's blocks, people, things
and light, Rowan on the place) and the arrow keys (a step when the cell is free; doors travel unless a lock answers, and a door with
no room answers with the pack's line (`story.lockFor` is told `noRoom`); roads answer with their gate's line while closed; the drawn
gate stops Rowan with its line). A, B, START, encounters and triggers are a later part. Steps 542-544 write `pages/parts.js` (D23):
panel, label, bar, icon, portrait, sprite, group, a list with a cursor. Steps 545-546 write `pages/hud.js` (D24): the HUD the author
approved (card CK-161): heart and HP bar, star with level and XP bar (top left); pin with the place's name, coin with the gold (top
right). Write only the file each step names.

The card's little game tree `plans/v2-walk-b/assets/game/` holds the exported maps (Brindlemere r04, Rowan's house r03, by
`tools/maps/export_tmj.py`), a cast, a test pack (`data/story/P.json`: the Prologue's people, gates, locks and door lines; not the
compiled pack), the layout numbers and the four HUD icons. Every step is tested in Node with stand-ins (`tests/fakes.mjs`); 541, 544
and 546 also in headless Chromium on the test stage `assets/stage.html` with the real base files of card V2BA, through the suite's
harness and driver (`tests/browser.mjs`).
