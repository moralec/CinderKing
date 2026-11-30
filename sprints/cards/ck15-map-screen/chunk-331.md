# Step 331: the places not visited are dimmed

Feature: **map screen** (a new file, 10 lines)

**The change** (card CK-15, the author, 25 Nov: "maps look great but need to be integrated into the map screen"; "overall map is
approved"). Since step 330 the whole painting is shown, so the map gives away the places Rowan has never been to. From this step **every
area Rowan has not visited is dimmed**: a dark veil (0x101810 at 0.6) over its cell, so the painting still shows through it. The
areas in `G.visited` (js/visited.js adds a zone when one of its maps is drawn; js/keep.js saves the list) are drawn as painted. A new
game shows Brindlemere alone in its colours; an area Rowan walks into is shown the next time the map opens.

**Files.** `js/mapfog.js` (new), `index.html` (its tag just before the tag of `js/title.js`, after `js/mapscreen.js`).

**Do.** `js/mapfog.js`, exactly this:

```
// js/mapfog.js - step 331 (card CK-15): the areas Rowan has not visited are dimmed on the map
wrap(MapScreen, 'draw', old => () => {
  old();
  if (!MapScreen.on) return;
  for (const z of DB.world.zones) {
    if (G.visited.includes(z.id)) continue;
    const c = MapScreen.cell(z.x, z.y);
    MapScreen.g.fillStyle(0x101810, 0.6).fillRect(c.x, c.y, c.w, c.h);
  }
});
```

**Contract.** A new game, A on Map: Brindlemere's cell (72, 96, 28 x 28) at more than 85 % of the painting's brightness; Thornwood, Frostfang
Shore, Fallen Star Crater and Highmarrow between 20 % and 60 %. After a visit to Thornwood its cell is at more than 85 %; Highmarrow
still dimmed.

**Traps.**
1. Read `G.visited` each time the map is drawn; never keep a copy.
2. Do not touch js/visited.js or js/keep.js: the list is already filled and saved.

**Acceptance test.** `node plans/ck15-map-screen/tests/chunk-331.mjs` (about 4 min): the brightness of five cells against the painting, a visit to Thornwood; then `ui.menu.pages` (must pass), `ui.status.values`, `ui.title.new` and the core.
