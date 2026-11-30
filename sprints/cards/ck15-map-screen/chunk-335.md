# Step 335: the cursor

Feature: **map screen** (a new file, 20 lines)

**The change** (card CK-15, the author, 25 Nov: "maps look great but need to be integrated into the map screen"; "overall map is
approved"). From this step **a yellow cursor (0xf8d838, a 2 px frame 4 px inside the cell) is on the map**. When the map opens it is on
Rowan's cell; each arrow moves it one cell; it stops at the edges of the 6 x 6 grid (`DB.world.meta.grid`). Rowan never walks while the
map is up.

**Files.** `js/mapcursor.js` (new), `index.html` (its tag just before the tag of `js/title.js`, after `js/mapflag.js`).

**Do.** `js/mapcursor.js`, exactly this:

```
// js/mapcursor.js - step 335 (card CK-15): a cursor moves cell to cell with the arrows; it starts on Rowan's cell
MapScreen.cx = 0; MapScreen.cy = 0;
wrap(MapScreen, 'open', old => () => {
  const z = MapScreen.here();
  MapScreen.cx = z ? z.x : 0; MapScreen.cy = z ? z.y : 0;
  old();
});
MapScreen.move = d => {
  const [dx, dy] = DIRS[d], W = DB.world.meta.grid.width, H = DB.world.meta.grid.height;
  MapScreen.cx = Math.max(0, Math.min(W - 1, MapScreen.cx + dx));
  MapScreen.cy = Math.max(0, Math.min(H - 1, MapScreen.cy + dy));
  MapScreen.draw();
};
wrap(MapScreen, 'draw', old => () => {
  old();
  if (!MapScreen.on) return;
  const c = MapScreen.cell(MapScreen.cx, MapScreen.cy);
  MapScreen.g.lineStyle(2, 0xf8d838).strokeRect(c.x + 4, c.y + 4, c.w - 8, c.h - 8);
});
```

**Contract.** `MapScreen.cx`, `MapScreen.cy` = the cursor's cell. A on Map: the cursor on 1,3 (Rowan in Brindlemere). Right: 2,3; up three
times: 2,0; up again: 2,0; left twice: 0,0; ... down at 5,5: 5,5. B and A again: 1,3. Rowan in Thornwood: the map opens on 2,3.

**Traps.**
1. **Replace `MapScreen.move`** (step 330's mode calls `MapScreen.move(d)`); never add a second mode.
2. Wrap `MapScreen.open` to set the cursor **before** `old()` (open draws).

**Acceptance test.** `node plans/ck15-map-screen/tests/chunk-335.mjs` (about 4 min): the cursor's cell after 21 arrows, the edges, B and A, Rowan elsewhere; then `ui.menu.pages` (must pass), `ui.status.values`, `ui.title.new` and the core.
