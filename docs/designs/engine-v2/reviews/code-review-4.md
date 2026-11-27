# Review 4: engine v2 walking (cards v2-walk-a and v2-walk-b, steps 520-528 and 540-546)

Date 27 Nov 2026. Scratch copy: `~/Work/cinder-review/walk-1/`. It is a fresh copy of `game-v2/`, with the cards
`v2-*` in `plans/`. The real `data/` and `assets/` were copied in again at 16:55, after the data agent had written `game.json` and the
rest. Nothing in `game-v2/`, `localAI/` or git was touched. The whole diff of the fixes is in `test/review/fixes.diff`, with paths
prefixed `walk-1/`. It covers the seven reviewed files, the five new tests and one line of the card test `step-541`.

**Tests.** On the original code, every step test passed: v2-core-a to f, v2-base-a/b and v2-walk-a/b, with step-411 skipped. So did
r1 to r14: 89 of 89. I added five review tests, `test/review/r15-tiled-content.mjs` to `r19-walk-browser.mjs`. All five fail on the
original code, with 41 failed checks in all, and pass on the fixed copy. After the fixes, 94 of 94 pass. That includes `step-541`
with one check changed (F2): the card's rule "a press while busy is ignored" is the cause of the stop on every tile. To run the new
tests from the folder: `for t in test/review/r1[5-9]*.mjs; do node $t; done`. r19 runs headless Chromium through the card's stage.

**Real data.** I parsed all four real maps (`brindlemere`, `rowan-house`, `brass-kettle`, `fenn-store`). They hold 64x44, 14x11, 18x14
and 16x12 cells, with 11, 1, 3 and 2 doors. Every door-kind cell of each walk grid is a door object. Every `out` cell is a walk cell
next to its door, and `placeOf` faces away from the door. All exit cells are on the edge, and the gate block is two walk cells.
`loadContent` loads the real `game.json` whole: 91 items in one table, with SRD and story items together. Each map's pictures resolve
to files that exist. `brindlemere#rowan` resolves to 43,33 facing down. Several spots are on solid cells: bed, chest, hearth,
bookshelf, the shelves and the dresser. That is right, because those are things Rowan faces from the next cell (A4.3).

**The HUD** matches `ref-hud-top.png`. I took a 4x screenshot on the stage with the real data. Both panels, the heart, the green HP
bar, the star with the level and the one-pixel XP bar, the pin with "Brindlemere" and the coin with "15" all sit where the reference
has them, to within a game pixel. Gold is `Math.floor` of the state's gold, so 15.75 shows 15 (r18).

## Verdicts

| File | Verdict |
|---|---|
| `core/tiled.js` | **fix** (F4) |
| `core/content.js` | **fix** (F5) |
| `systems/map.js` | **fix**, small (F7). The camera clamp, centring and freeing are right |
| `systems/actors.js` | **fix** (F1, F6). `step` is rewritten in place, same exports |
| `systems/walk.js` part 1 | **fix** (F2) |
| `pages/parts.js` | **fix**, small (F8) |
| `pages/hud.js` | **fix** (F3) |

No file needs a redo. D0 holds:
- Named exports only.
- No Phaser, `window` or `document`.
- No story word or coordinate.
- Every import is on the file's page.

The card tests missed the two worst faults for one reason each:
- The camera fake in step 527 never checked where the sprites ended up. It recorded only `lookAt`.
- No test held a key longer than one step.

## Findings

**F1. High: when Rowan walks, everyone slides with the camera, and Rowan ends a tile off.** `step` moved each sprite from where it was
on the screen (`startX + k * TILE`). For Rowan, `lookAt` also moved the map by the same amount each frame, so he moved two tiles
against the map for every one tile he walked. He snapped back only on the next `put`. Nobody else was repositioned while the camera
moved, so Maren, Orwyn and every thing slid along with him. Card 527 says "every sprite is moved to its new screen point". Measured
on the original, after one step right: Rowan was 16 px past his cell and Maren 16 px off hers (r16). In Chromium, Maren's map point
drifted in every frame (r19). Positions were also fractional.
*Fix:* each person keeps a pixel offset from their cell, and every frame draws from the map position (cell plus the part of the step
still to go), rounded to whole pixels. For Rowan, `lookAt` is followed by `repositionAll()`, which now uses those offsets. Rowan stays
at screen x 136 while the camera follows him, and he never shivers a pixel against the map. *Test:* r16 (Node, real `map.js` camera)
and r19 (Chromium).

**F2. High: holding an arrow stops on every tile.** `REPEAT_MS` (150) is shorter than `WALK_MS` (180), so the first repeat arrives
while the step is still on. Card 541 said to ignore it. Rowan then stood still until the next repeat. Measured on the original:
- Node: 126 ms stopped on each tile, 5 steps in 1.5 s instead of 8 (r17).
- Chromium with a real held key: a 150 ms pause, 5 steps (r19).

*Fix:* `walk.js` keeps the last arrow pressed during a step and takes it as soon as the step ends. It keeps a press only while Rowan
is mid-step. A press during a fade or a line is dropped, and `enter` forgets a kept press. So he never walks straight back out of a
door he has just come through (r17 presses down during the step onto the door: he stays inside, at 7,9 facing up). A tap is still
one step. After letting go he takes at most the one step that the input's repeat already sent.
*Card:* this changes card 541's sentence "While `busy()` is true a press is ignored". The copy's `step-541` line 101 now expects two
steps from two presses, never a jump. The chunk text should say: "a press during a step is kept (the last one) and taken when it
ends". The alternative is to change `config.js`, but no repeat time works without a kept press. The repeat comes at the frame in which
the step ends, before the step's promise has run on. *Test:* r17, r19, and the amended step-541.

**F3. Medium: the HUD can show twice, or show while hidden.** `refresh()` awaits its four icons. A `show(false)` in that time (a page
opening right after a map change) cleared the group, and then the rest of the refresh drew into the new group: 11 parts on screen
while hidden. Two refreshes in a row (gold changed twice in a script) drew two HUDs: 25 parts instead of 13. *Fix:* a token per
refresh. A stale refresh destroys what it drew and stops. `show(false)` makes any running refresh stale. *Test:* r18.

**F4. Medium: `parseMap` errors, `dir` and `out`.** Card 520 says each error names the map's id. Only "no walk layer" did. The rest
said `no ground layer`, `duplicate spot "bed"` and so on, with no map. A `dir` that is not one of the four was kept (card 520: throw).
An `out` of `"7"` gave a door into cell 7,NaN. *Fix:* every error is `map "<id>": ...`, naming the layer, object or cell. `dir` and
`out` are checked, and a walk number that is not 1-4 is named with its cell. *Test:* r15.

**F5. Medium: `content.js`.**
- (a) `resolvePath` ignored its base. `"../../assets/maps/x.png"` came out right only because the extra `..` popped nothing. A
  picture next to the map file, which is what A2 and DESIGN 4.3 show (`"image": "rowan-house.png"`), became `rowan-house.png`
  instead of `data/maps/rowan-house.png`.
- (b) A `game.json` without a listed file read `getJson(undefined)`, giving "cannot load "undefined"" with no field. Without
  `packs`, `start.at` or the SRD items list it threw a bare `TypeError`.
- (c) The messages did not name the file or the value ("bad version", "unknown start map", "map id mismatch"). A story item without
  an id was put in the table under `undefined`.
- (d) `ContentError` was not `instanceof ContentError`.

*Fix:* resolve against `data/maps`. Check that each listed path, `packs`, `maps` and `start.at` is there before reading, and that
both item lists are lists of records with ids. Every message reads `<file>: <field> is <value>, must be ...`. `ContentError` stays a
plain function (card 522) with its prototype set, so `instanceof` works. *Test:* r15, including the real data.

**F6. Low: `setThings` could leave a picture nobody destroys.** Two calls close together both cleared, then both drew (two shields,
one lost from the table). *Fix:* load every picture first, then swap with no wait in between. *Test:* r16.

**F7. Low: a failed `map.load` freed the old map first.** On a bad id or a broken file, the ground was destroyed and the closed blocks
were cleared, while `current()` still named the old map. *Fix:* read the map before freeing anything. *Test:* r17.

**F8. Low: `parts.js` colours and the list's ink.** `hexToNum('red')` drew 0xed, a missing colour drew black, and `'#fff'` drew
0x000fff. The list wrote its rows with no ink, but card 544 says `layouts.parts.ink`. *Fix:* only `#rrggbb` or a number is accepted,
and anything else throws `unknown colour: "red"`. The list passes the ink. *Test:* r18.

**No leak on map changes.** 21 trips in and out of Rowan's house leave the same live parts as one trip. Every map picture but the
current two is freed, and nothing of the house stays drawn (r17). The original passed this too.

## Lower, not fixed (for the next cards or the data)

- **L1. A data clash.** The real `layouts.json` has `parts.ink` `#203020`, the same as `parts.panel.fill`. List rows on a default
  panel would be invisible now that the list uses the ink (F8). The light `card` style may be what the menus are meant to use. This is
  for the layouts author.
- **L2. `parts.sprite` passes `{scale}` but `draw.sprite` ignores it** (D33 has no scale). The battle draws Rowan at scale 2 (A3),
  so this needs `setScale` in `draw.js` when that card comes.
- **L3. `panel` with `edge: null` gets a white edge.** Card 542 keeps null, but `draw.box` turns null into `0xffffff`. Decide
  whether null means "no edge".
- **L4. Nothing refreshes the HUD on a map change.** The place name stays the old map's until someone calls `hud.refresh()`. That
  belongs to the main.js card.
- **L5. The kettle's cellar stairs (no `to`, `dir: up`) answer "Nobody home."**, the `doors['*']` line. The pack should give
  `brass-kettle#stairs` and `#stairs-east` their own line until the cellar is exported.
- **L6. The east gate's `to` is `thornwood#west`, and `thornwood` is not in `game.maps`.** When `chapter-1` opens it, `enter` fails
  after the fade out and leaves a black screen. The data must arrive with chapter 1. The data checker should flag a gate whose `to`
  names a map that is not listed.
- **L7. `walk.mode.press` returns a promise that `input.press` ignores.** A throw such as `exit leads nowhere` becomes an unhandled
  rejection, not a visible error.
- **L8. Sheets and thing pictures are loaded and never freed.** That is about 90 KB a sheet, small next to a map's 6 MB, but it
  grows with every person met.
- **L9. Turning in place only happens when the cell is blocked.** D17 says an arrow turns and, if free, steps, so there is no
  tap-to-turn. If the author wants one, that is a spec change.
- **L10. The map's own `tile` is never compared with `config.TILE`.** `map.js` uses the config. The first walking step shows walk
  frame 2 before 1 (`n` starts at 1). The list writes no line for rows past the end, where card 544 asks for `''`. All three are
  harmless.
