# Step 337: the place's line in a box

Feature: **map screen** (a new file, 15 lines)

**The change** (card CK-15, the author, 25 Nov: "maps look great but need to be integrated into the map screen"; "overall map is
approved"). From this step **the line of the area under the cursor (`zones[].blurb` of data/world.json, word for word, a DM's line in the
voice of card CK-83) is written in a box at the bottom**: a panel 4, 148, 248 x 42, the line at 10, 153, wrapped at 236 px (three rows
at most). When the cursor is on one of the two bottom rows (y 4 or 5) the box would cover it, so the box is drawn **at the top**
instead, under the tab: 4, 16, 248 x 42, the line at 10, 21.

**Files.** `js/mapblurb.js` (new), `index.html` (its tag just before the tag of `js/title.js`, after `js/maptab.js`).

**Do.** `js/mapblurb.js`, exactly this:

```
// js/mapblurb.js - step 337 (card CK-15): the line of the area under the cursor in a box at the bottom (at the top for the two bottom rows)
UI_BUILD.push(ui => {
  MapScreen.blurbG = ui.add.graphics();
  MapScreen.blurb = txt(ui, 10, 153, '').setWordWrapWidth(236);
  MapScreen.box.add([MapScreen.blurbG, MapScreen.blurb]);
});
wrap(MapScreen, 'draw', old => () => {
  old();
  if (!MapScreen.on || !MapScreen.blurb) return;
  const z = MapScreen.zone(MapScreen.cx, MapScreen.cy), y = MapScreen.cy >= 4 ? 16 : 148;
  MapScreen.blurbG.clear();
  panel(MapScreen.blurbG, 4, y, 248, 42);
  MapScreen.blurb.setText(z ? z.blurb : '').setPosition(10, y + 5);
});
```

**Contract.** A on Map: "Your home: a quiet village by a pond." in the box at the bottom. The cursor through all 36 cells: each cell's line,
inside its box (bottom for rows 0 to 3, top for rows 4 and 5), on cream paper, the cursor's frame always in sight; no texts over each
other or off the screen. B: the list; START: the menu closed.

**Traps.**
1. Add the box's graphics and text **to `MapScreen.box`**, after the tab (step 336): the box is drawn over the map's marks.
2. Do not write new lines for the places: the words are `zones[].blurb`.

**Acceptance test.** `node plans/ck15-map-screen/tests/chunk-337.mjs` (about 4 min): the box's words, place and paper on every cell, the cursor never under it; then `ui.menu.pages` (must pass), `ui.status.values`, `ui.title.new` and the core.
