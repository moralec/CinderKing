# Step 334: the journal's flag

Feature: **map screen** (a new file, 15 lines)

**The change** (card CK-15, the author, 25 Nov: "maps look great but need to be integrated into the map screen"; "overall map is
approved"). From this step **the journal's red flag stands on the area of the main quest's next step**: a dark pole (0x203020, 2 x 13 at 17, 7
in the cell) and a red pennant (0xc03828, a triangle from 19, 7 to 23, 10 to 19, 13). The main quest is the first quest of
`DB.world.quests.main` whose status is `'available'` or `'active'`; its next step is `Tales.stage(q)`, and where that step is done is
`Tales.at[q.id][stage].map` (js/questspots.js puts it there), whose area is `zoneIdOf(map)`. When every main quest is done there is no
flag.

**Files.** `js/mapflag.js` (new), `index.html` (its tag just before the tag of `js/title.js`, after `js/maprowan.js`).

**Do.** `js/mapflag.js`, exactly this:

```
// js/mapflag.js - step 334 (card CK-15): the journal's red flag on the area of the main quest's next step
MapScreen.goal = () => {
  const q = DB.world.quests.main.find(m => Tales.status(m) === 'available' || Tales.status(m) === 'active');
  if (!q) return null;
  const at = (Tales.at[q.id] || [])[Tales.stage(q)];
  const id = at ? zoneIdOf(at.map) : null;
  return DB.world.zones.find(z => z.id === id) || null;
};
wrap(MapScreen, 'draw', old => () => {
  old();
  const z = MapScreen.on ? MapScreen.goal() : null;
  if (!z) return;
  const c = MapScreen.cell(z.x, z.y), g = MapScreen.g;
  g.fillStyle(0x203020).fillRect(c.x + 17, c.y + 7, 2, 13);
  g.fillStyle(0xc03828).fillTriangle(c.x + 19, c.y + 7, c.x + 23, c.y + 10, c.x + 19, c.y + 13);
});
```

**Contract.** `MapScreen.goal()` = a zone or null. A new game ("Talk to Elder Maren in Brindlemere."): the flag in Brindlemere's cell (1,3)
only. After Elder Maren has spoken ("Find Brother Tobin at the cemetery in Thornwood."): in Thornwood's cell (2,3) only. Chapter 1 done
(chapter 2 begins with Elder Maren): in Brindlemere's cell again.

**Traps.**
1. Use `Tales.status` and `Tales.stage` (js/tales.js), never `Tales.current` (it is null for the first quest).
2. Do not touch `Tales`, js/questspots.js or the Quest page.

**Acceptance test.** `node plans/ck15-map-screen/tests/chunk-334.mjs` (about 4 min): the flag in the right cell at three points of the story (set up through the hook); then `ui.menu.pages` (must pass), `ui.status.values`, `ui.title.new`, `ui.layout.quest` and the core.
