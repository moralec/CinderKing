# Step 333: Rowan's marker

Feature: **map screen** (a new file, 8 lines)

**The change** (card CK-15, the author, 25 Nov: "maps look great but need to be integrated into the map screen"; "overall map is
approved"). From this step **Rowan's marker is drawn in the cell of the area he is in**: a blue square (0x2850c8, 6 x 6) in a white edge
(0xf8f8e8, 8 x 8), centred at 11, 16 inside the cell (left of the middle, so the flag of step 334 fits at its right). In a house, the
inn or its cellar the marker is in the cell of the area the building stands in (`MapScreen.here()` uses `zoneIdOf`).

**Files.** `js/maprowan.js` (new), `index.html` (its tag just before the tag of `js/title.js`, after `js/maplands.js`).

**Do.** `js/maprowan.js`, exactly this:

```
// js/maprowan.js - step 333 (card CK-15): Rowan's marker in the cell of the area he is in
wrap(MapScreen, 'draw', old => () => {
  old();
  const z = MapScreen.on ? MapScreen.here() : null;
  if (!z) return;
  const c = MapScreen.cell(z.x, z.y), x = c.x + 11, y = c.y + 16;
  MapScreen.g.fillStyle(0xf8f8e8).fillRect(x - 4, y - 4, 8, 8);
  MapScreen.g.fillStyle(0x2850c8).fillRect(x - 3, y - 3, 6, 6);
});
```

**Contract.** A new game: blue in Brindlemere's cell (1,3) only. Rowan in the Brass Kettle: Brindlemere's cell; in Thornwood: cell 2,3; in
Saltmere: cell 0,2; never in two cells.

**Traps.**
1. Draw after `old()` and only while `MapScreen.on`, into `MapScreen.g`.
2. `MapScreen.here()` may be null (a map of no area): then draw nothing.

**Acceptance test.** `node plans/ck15-map-screen/tests/chunk-333.mjs` (about 4 min): the blue marker in the right cell, four places; then `ui.menu.pages` (must pass), `ui.status.values`, `ui.title.new` and the core.
