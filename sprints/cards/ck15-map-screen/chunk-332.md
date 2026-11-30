# Step 332: a red outline round the chapter's lands

Feature: **map screen** (a new file, about 30 lines)

**The change** (card CK-15, the author, 25 Nov: "maps look great but need to be integrated into the map screen"; "overall map is
approved"). The author's map shows the lands a chapter opens outlined in red (the reference: a continent map with its regions bordered).
From this step **a red line (0xc03828, 2 px) runs round the lands Rowan can reach in this chapter**: the areas joined to his own area
by roads, never crossing a road that is closed (`DB.world.closed`, card CK-71: an entry closes the roads `exits` of its `zone` until
the story reaches its flag `until`). Only the outer edge of those lands is drawn: a side of an open area's cell gets the line when the
cell beyond it is not open (or is off the grid). In the Prologue Brindlemere's four roads are closed, so the line runs round
Brindlemere's cell alone; once Chapter 1 has begun every road is open and the line runs round all 36 areas.

**Files.** `js/maplands.js` (new), `index.html` (its tag just before the tag of `js/title.js`, after `js/mapfog.js`).

**Do.** `js/maplands.js`, exactly this:

```
// js/maplands.js - step 332 (card CK-15): a red outline round the lands Rowan can reach in this chapter
MapScreen.SIDES = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
MapScreen.shut = (zoneId, side) => (DB.world.closed || []).some(e => e.zone === zoneId && e.exits && e.exits[side] && !Closed.reached(e.until));
MapScreen.lands = () => {
  const here = MapScreen.here();
  if (!here) return [];
  const seen = [here.id], todo = [here];
  while (todo.length) {
    const z = todo.pop();
    for (const side of Object.keys(MapScreen.SIDES)) {
      const to = z.neighbours && z.neighbours[side];
      if (!to || seen.includes(to) || MapScreen.shut(z.id, side)) continue;
      seen.push(to);
      todo.push(DB.world.zones.find(n => n.id === to));
    }
  }
  return seen;
};
wrap(MapScreen, 'draw', old => () => {
  old();
  if (!MapScreen.on) return;
  const lands = MapScreen.lands(), g = MapScreen.g;
  g.lineStyle(2, 0xc03828);
  for (const id of lands) {
    const z = DB.world.zones.find(n => n.id === id), c = MapScreen.cell(z.x, z.y);
    for (const [side, [dx, dy]] of Object.entries(MapScreen.SIDES)) {
      const n = MapScreen.zone(z.x + dx, z.y + dy);
      if (n && lands.includes(n.id)) continue;
      if (side === 'north') g.lineBetween(c.x - 1, c.y, c.x + c.w + 1, c.y);
      if (side === 'south') g.lineBetween(c.x - 1, c.y + c.h, c.x + c.w + 1, c.y + c.h);
      if (side === 'west') g.lineBetween(c.x, c.y - 1, c.x, c.y + c.h + 1);
      if (side === 'east') g.lineBetween(c.x + c.w, c.y - 1, c.x + c.w, c.y + c.h + 1);
    }
  }
});
```

**Contract.** `MapScreen.lands()` in a new game = `['brindlemere']`; after Elder Maren has given Chapter 1's quest, 36 ids. A new game: red on
the four edges of Brindlemere's cell (x 72 and 100, y 96 and 124); none on Thornwood's east edge nor on the west edge of the grid.
Chapter 1 begun: red on the four edges of the grid (x 44 and 212, y 12 and 180), none between Brindlemere and Thornwood.

**Traps.**
1. The line is drawn **on** the cell's edge (`lineBetween` at `c.x`, `c.x + c.w`, `c.y`, `c.y + c.h`), not inside it: the cursor of
   step 335 is drawn 4 px inside the cell.
2. `MapScreen.shut(zone, side)` asks `Closed.reached(e.until)`: never read `G.quest` or the chapter yourself.
3. Walk the zones' `neighbours` (ids), not the grid: the roads are the neighbours.

**Acceptance test.** `node plans/ck15-map-screen/tests/chunk-332.mjs` (about 4 min): the red share on the edges in the Prologue and after Chapter 1 begins (set up through the hook); then `ui.menu.pages` (must pass), `ui.status.values`, `ui.title.new` and the core.
