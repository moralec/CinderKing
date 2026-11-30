# Step 330: A on Map opens the painted map

Feature: **map screen** (a new file, about 40 lines, and a copy of the picture)

**The change** (card CK-15, the author, 25 Nov: "maps look great but need to be integrated into the map screen"; "overall map is
approved"). Today A on Map opens the old page (since CK77 a cream box with `MAP`, a grid of dark squares and "1 of 36 seen"). From this step
**A on Map opens the painted map of Aldermoor over the whole screen**: the screen is dark (0x101810) and the painting, 192 x 192,
is drawn at its own size at **32, 0** (centred). Nothing is written over it yet: no list, no bottom box, no status bar. The arrows do
nothing yet (step 335 moves a cursor) and never walk Rowan. **B goes back to the Start menu's list with the cursor on Map**; START
closes the map and the menu.

**Files.** `assets/aldermoor-map.png` (a copy), `js/mapscreen.js` (new), `index.html` (its tag just before the tag of `js/title.js`).

**Do.** 1. `cp plans/ck15-map-screen/assets/aldermoor-map.png assets/` (never edit or scale it).
2. `js/mapscreen.js`, exactly this:

```
// js/mapscreen.js - step 330 (card CK-15): A on Map opens the painted map of Aldermoor over the whole screen; B goes back to the list
const MapScreen = { on: false, X: 32, GX: 44, GY: 12, CELL: 28, box: null, g: null };
MapScreen.cell = (x, y) => ({ x: MapScreen.GX + x * MapScreen.CELL, y: MapScreen.GY + y * MapScreen.CELL, w: MapScreen.CELL, h: MapScreen.CELL });
MapScreen.zone = (x, y) => DB.world.zones.find(z => z.x === x && z.y === y) || null;
MapScreen.here = () => DB.world.zones.find(z => z.id === zoneIdOf(G.map)) || null;
MapScreen.open = () => { MapScreen.on = true; MapScreen.draw(); };
MapScreen.close = () => { MapScreen.on = false; MapScreen.draw(); if (G.menuOpen) Menu.draw(); };
MapScreen.move = d => {};
MapScreen.draw = () => {
  if (!MapScreen.box) return;
  MapScreen.box.setVisible(MapScreen.on);
  MapScreen.g.clear();
  if (MapScreen.on) Menu.box.setVisible(false);
};
wrap(BootScene.prototype, 'preload', old => function () {
  old.call(this);
  this.load.image('aldermoor-map', 'assets/aldermoor-map.png');
});
UI_BUILD.push(ui => {
  const bg = ui.add.graphics();
  bg.fillStyle(0x101810).fillRect(0, 0, 256, 192);
  const img = ui.add.image(MapScreen.X, 0, 'aldermoor-map').setOrigin(0, 0);
  MapScreen.g = ui.add.graphics();
  MapScreen.box = ui.add.container(0, 0, [bg, img, MapScreen.g]).setDepth(12).setVisible(false);
});
Modes.add({ name: 'mapscreen', z: 90,
  on: () => MapScreen.on,
  dir: d => MapScreen.move(d),
  a: () => {},
  b: () => MapScreen.close(),
  start: () => { MapScreen.close(); Menu.close(); }
});
wrap(Menu, 'select', old => () => {
  if (Menu.focus < 0 && MENU_OPTS[Menu.i] === 'Map') { MapScreen.open(); return; }
  return old();
});
wrap(Menu, 'draw', old => () => { old(); MapScreen.draw(); });
wrap(Menu, 'close', old => () => { MapScreen.on = false; return old(); });
wrap(Hud, 'on', old => () => old() && !MapScreen.on);
```

**Contract.** `MapScreen` = `{ on, X: 32, GX: 44, GY: 12, CELL: 28, box, g, cell(x, y), zone(x, y), here(), open(), close(), move(d), draw() }`;
`MapScreen.cell(1, 3)` = `{ x: 72, y: 96, w: 28, h: 28 }` (Brindlemere); `MapScreen.here()` in a new game = the zone `brindlemere`.
A on Map: the menu stays open (`G.menuOpen`), no dialogue; more than 90 % of the painting's pixels are seen at 32, 0; the screen left of
x 30 and right of x 226 is dark; no text drawn. The arrows: Rowan stays where he is. B: the list, `>Map`, the painting gone. A, then
START: the menu and the map closed, the status bar back. START again: the list on Party.

**Traps.**
1. **Wrap `Menu.select`** (this file is loaded after js/menupage.js: the outermost wrap) and open the map only when `Menu.focus < 0`
   and the entry is `Map`; every other entry goes to `old()`.
2. `Menu.box.setVisible(false)` in `MapScreen.draw` while the map is on, and wrap `Menu.draw` to call `MapScreen.draw()` **after**
   `old()`: the menu's own draw shows `Menu.box` again.
3. The image is loaded in `BootScene.prototype.preload` (wrapped, `old.call(this)` first), as js/paint.js does; key `'aldermoor-map'`.
4. `MapScreen.draw` **clears `MapScreen.g`** every time: the later steps draw their marks into it after `old()`.
5. `Menu.close` sets `MapScreen.on = false` before `old()`, so START, and every other way out, leave no map behind.

**Acceptance test.** `node plans/ck15-map-screen/tests/chunk-330.mjs` (about 4 min): the painting pixel by pixel, the dark sides, nothing written, the arrows, B, A, START; then the suite's `ui.menu.pages` (must pass), `ui.status.values`, `ui.items.list`, `ui.title.new` and the core.
