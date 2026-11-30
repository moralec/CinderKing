# CK15: the Map screen, Aldermoor painted (card CK-15, Map deep dive; light card)

The author approved the painted map of Aldermoor (25 Nov: "overall map is approved"; take 1 with the names fixed,
`board/designs/map-page/aldermoor-grid-named-v2.png`, 1024 x 1024) and asked for it in the game's Map screen, one cell per area: Rowan's
marker, the journal's flag, the places not seen yet dimmed, the chapter's lands outlined in red, a cursor that moves cell to cell with
the place's name at the top and its line at the bottom (the reference: FireRed/LeafGreen's Town Map). The painting is shrunk once, off
line, to **192 x 192** (a box filter; this card carries it as `assets/aldermoor-map.png`) and drawn **centred**, at 32, 0. Its 6 x 6
grid matches the game's 36 areas exactly: the cell of area x, y (`data/world.json` zones, x west to east, y north to south) is
**28 x 28 pixels, its top left corner at 44 + 28x, 12 + 28y** on the screen. The names are painted in; the game writes the name of the
area under the cursor in the tab.

| step | what the player gets | kind of step |
|---|---|---|
| 330 | A on Map: the painted map over the whole screen; B back to the list on Map; START closes all | **new file** (about 40 lines) **+ a copy** of the picture |
| 331 | the areas Rowan has not visited are dimmed | **new file** (10 lines) |
| 332 | a red outline round the lands Rowan can reach this chapter | **new file** (about 30 lines) |
| 333 | Rowan's blue marker in the cell of the area he is in | **new file** (8 lines) |
| 334 | the journal's red flag on the area of the main quest's next step | **new file** (15 lines) |
| 335 | a yellow cursor, starting on Rowan's cell; the arrows move it cell to cell | **new file** (20 lines) |
| 336 | the name of the area under the cursor in a tab at the top left | **new file** (15 lines) |
| 337 | the area's line in a box at the bottom (at the top when the cursor is on the two bottom rows) | **new file** (15 lines) |

**Needs CK77 and CK71A.** CK77 (the Start menu over the map) makes A on Map open a page of its own (`js/menupage.js`: the old zone
grid); this card's `Menu.select` wrap is loaded after it and takes Map first, so A on Map opens the painted map instead. CK71A gives
`DB.world.closed` and `Closed.reached(flag)` (`js/closed.js`), which step 332 reads for the chapter's lands.

## How a step is measured

**Done = the step's test exits 0**, `node plans/ck15-map-screen/tests/chunk-NNN.mjs` in the game folder (3 to 5 min). The test runs
the step's own check (what is drawn on the 256 x 192 screen, read with the real keys and compared with the painting pixel by pixel),
then the suite's tests of the step and a short regression. A FAIL line says what a player could not see or do. Syntax first:
`timeout 20 node --check js/<file>.js`. Never edit a test or the suite.

## Rules

- The rules of `plans/r4-fix4a/00-OVERVIEW.md` hold (`wrap`, `UI_BUILD`, `G`, `DB`, `hook`, `txt`, `panel`, `Modes`). **Touch only the
  files your step names.** A new file's tag goes **just before** the tag of `js/title.js` (title.js stays the last script tag), in
  step order: `mapscreen.js`, `mapfog.js`, `maplands.js`, `maprowan.js`, `mapflag.js`, `mapcursor.js`, `maptab.js`, `mapblurb.js`.
- **Never edit `assets/aldermoor-map.png`**: it is a copy (`cp plans/ck15-map-screen/assets/aldermoor-map.png assets/`), checked byte
  for byte. Never scale it in the game: it is drawn at its own size, 192 x 192.
- **Do not touch** `js/mapview.js`, `js/pages.js`, `js/menupage.js`, `js/menulook.js`, `js/menu.js` (the suite's `ui.menu.pages` reads
  the menu's own Map line), `Tales`, `G.visited` (js/visited.js already fills it and js/keep.js saves it), `DB.world.closed` or
  `js/closed.js`.
- Every step after 330 **wraps `MapScreen.draw`** and draws its layer into `MapScreen.g` after `old()`, only while `MapScreen.on`.
  `MapScreen.draw` of step 330 clears `MapScreen.g` first, so the layers are drawn in the order of the tags.

## Names you will use

`MapScreen` (step 330) = `{ on, X: 32, GX: 44, GY: 12, CELL: 28, box, g }`: `cell(x, y)` = `{ x, y, w, h }` the cell of area x, y on the
screen; `zone(x, y)` = the zone of `DB.world.zones` at x, y (or null); `here()` = the zone Rowan is in (or null); `open()`, `close()`,
`move(d)`, `draw()`; `box` = the container (depth 12); `g` = the graphics the marks are drawn into. `DB.world.zones` = the 36 areas:
`{ id, name, x, y, blurb, neighbours: { north, east, south, west } }` (neighbour ids, or null at the edge). `zoneIdOf(map)` (js/visited.js)
= the zone id of a map (a house or the inn gives the zone it is in). `G.visited` = the ids of the zones Rowan has been in. `Tales`
(js/tales.js): `stage(q)`, `status(q)` (`'available'`, `'active'`, `'done'`, `'locked'`), `at[q.id][k]` = `{ map, x, y }` where step k
of quest q is done. `DB.world.closed` = `[{ zone, until, exits: { north: line, ... } }]`, `Closed.reached(flag)` (CK71A). `Menu.focus`,
`Menu.i`, `MENU_OPTS`, `Menu.select()`, `Menu.draw()`, `Menu.close()`, `Menu.box`; `Hud.on()` (js/statusbar.js). `DIRS[d]` = `[dx, dy]`.
`panel(g, x, y, w, h)` draws a cream box with a dark edge; `txt(ui, x, y, s, colour)` a text in the game's font (8 px a letter).

## What this card does not settle (for the author)

- **The chapter's lands come from the closed roads.** In the Prologue only Brindlemere's roads are closed (CK71A), so the red outline is
  round Brindlemere alone; from Chapter 1 nothing is closed yet, so it goes round all 36 areas. Later slices of CK-71 add `closed`
  entries and the outline follows them, with no code.
- **The flag follows the main quest** (the first main quest not done and not locked, at its stage; its place from `Tales.at`), not the
  side quest the journal shows in the Prologue (Orwyn's Lost Things).

Light card: no gate chunk; the step tests plus the fast slice decide; the game agent's verifier runs the full suite after it lands.
