# CK77: the Start menu over the map (card CK-77, Start menu deep dive; light card)

The author approved the Start menu of FireRed/LeafGreen (mock-up `docs/designs/menus/start-menu-suggested-v2.png` in ~/Work/localAI):
a narrow list over the map (Party, Gear, Items, Quest, Map, Save, Exit), the map stays in view, and a box at the bottom says what
the entry under the cursor is, in the D&D voice (card CK-83). Load and Credits leave the menu: Continue (it already loads the save)
and Credits are on the title screen. Each entry opens its own page over the screen.

| step | what the player gets | kind of step |
|---|---|---|
| 260 | the title offers Credits (under New game, or under Continue and New game); the credits are read over the title | a **change of one file** (js/title.js) |
| 261 | the Start menu has seven entries: Party, Gear, Items, Quest, Map, Save, Exit | **new file** (3 lines) |
| 262 | the list is narrow at the right, the map stays in view, the bottom box says what the entry is; no status bar under it | **new file** (about 30 lines) |
| 263 | A on Party, Quest or Map opens its page over the screen; B goes back to the list | **new file** (about 35 lines) |

## How a step is measured

**Done = the step's test exits 0**, `node plans/ck77-start-menu/tests/chunk-NNN.mjs` in the game folder (3 to 5 min). The test runs
the step's own check (what is drawn on the 256 x 192 screen, read with the real keys), then the suite's tests of the step and a short
regression. A FAIL line says what a player could not see or do. Syntax first: `timeout 20 node --check js/<file>.js`. Never edit a
test or the suite.

## Rules

- The rules of `plans/r4-fix4a/00-OVERVIEW.md` hold (`wrap`, `UI_BUILD`, `G`, `DB`, `hook`, `txt`, `panel`, `Modes`). **Touch only the
  files your step names.** A new file's tag goes **just before** the tag of `js/title.js` (title.js stays the last script tag), in
  step order: `startmenu.js`, `menulook.js`, `menupage.js`.
- **Never wrap or replace `ItemFacts.of`**, and do not touch the Items page (js/packpage.js, itemslist.js) or the Gear page
  (js/gearpage.js): A on Items and A on Gear keep opening them.
- **`MENU_OPTS` is changed in place** (`splice`, an index): `window.__game.menuOptions` is the same array.
- Words on screen are given word for word in the steps (the D&D voice, card CK-83); do not change them.

## Names you will use

`MENU_OPTS` (js/rules.js) = the entries, in order; `Menu.i` = the entry under the cursor; `Menu.open()`, `Menu.close()`,
`Menu.draw()`, `Menu.select()` (A in the list), `Menu.text()` (the page of the entry under the cursor, as text). `Menu.box` = the
menu's container (depth 8): `Menu.box.list[0]` its graphics (both panels), `Menu.body` the page text at the left, `Menu.opts` the
list text at 180, 12, `Menu.face` the hero's face (sprite `dun` 88), `Menu.icons` five item icons, `Menu.grid` the zone grid of the
Map page (graphics, depth 9, drawn by js/mapview.js when the cursor is on Map). `Hud.on()` (js/statusbar.js) = whether the status bar
is drawn. `Title` (js/title.js): `entries()`, `i`, `draw()`, `show()`, `hide()`, `choose()`, the mode `'title'`. `Credits`
(js/credits.js): `show(then)`, `open`, `box` (depth 12), the mode `'credits'` (A next page, B close; `then()` runs on close).
`panel(g, x, y, w, h)` draws a cream box with a dark edge; `txt(ui, x, y, s, colour)` a text in the game's font (8 px a letter).

Light card: no gate chunk; the step tests plus the fast slice decide; the game agent's verifier runs the full suite after it lands.
