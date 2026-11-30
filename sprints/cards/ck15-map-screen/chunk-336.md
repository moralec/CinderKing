# Step 336: the place's name in a tab

Feature: **map screen** (a new file, 15 lines)

**The change** (card CK-15, the author, 25 Nov: "maps look great but need to be integrated into the map screen"; "overall map is
approved"). From this step **the name of the area under the cursor is written in a tab at the top left**: a cream panel at 4, 0, the
name's width + 8 wide and 12 high, with the name at 8, 2 in the game's ink (`zones[].name`, word for word: "Brindlemere", "Wrecker's
Coast", "The Drowned Shrine").

**Files.** `js/maptab.js` (new), `index.html` (its tag just before the tag of `js/title.js`, after `js/mapcursor.js`).

**Do.** `js/maptab.js`, exactly this:

```
// js/maptab.js - step 336 (card CK-15): the name of the area under the cursor in a tab at the top
UI_BUILD.push(ui => {
  MapScreen.tabG = ui.add.graphics();
  MapScreen.tab = txt(ui, 8, 2, '');
  MapScreen.box.add([MapScreen.tabG, MapScreen.tab]);
});
wrap(MapScreen, 'draw', old => () => {
  old();
  if (!MapScreen.on || !MapScreen.tab) return;
  const z = MapScreen.zone(MapScreen.cx, MapScreen.cy);
  MapScreen.tab.setText(z ? z.name : '');
  MapScreen.tabG.clear();
  panel(MapScreen.tabG, 4, 0, MapScreen.tab.width + 8, 12);
});
```

**Contract.** A on Map: `Brindlemere` at 8, 2 on cream; the cursor through all 36 cells: the tab reads each cell's name; nothing else in the
tab's row; no texts over each other or off the screen. B: no name over the list.

**Traps.**
1. Add the tab's graphics and text **to `MapScreen.box`** (`MapScreen.box.add([...])`): they show and hide with the map.
2. Redraw the panel each time (`clear()`, then `panel`): its width follows the name.

**Acceptance test.** `node plans/ck15-map-screen/tests/chunk-336.mjs` (about 4 min): the tab's words, place and paper on every cell; then `ui.menu.pages` (must pass), `ui.status.values`, `ui.title.new` and the core.
