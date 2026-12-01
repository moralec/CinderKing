# Step 940: core/wander.js (new): where a wandering person may step next, and its own seed

Create `core/wander.js`. No other file changes.

**Why:** design behaviour-pieces D6 and D8 (approved 1 Dec): a place entry may say `walk: {"wander": "<zone>"}`, after Tuxemon's
`char_wander` (tuxemon.md:322): when it is time to move, one of the free cells next to the person is drawn at random, and with none
free the person stays; the wander is held inside a zone of the map (Tiled zones, `core/tiled.js`). The deciding is pure, so it is a
core file with a Node test; the clock loop that uses it is step 943's `systems/people.js`. A wanderer's random numbers have their own
seed, never `engine.rng`, so the battle rolls do not change and a run repeats.

**What to do:**

1.  The file starts with a comment: what it is (step 940, design behaviour-pieces D6), what it copies (Tuxemon's `char_wander`, held
    in a zone), that it is pure (no engine, no drawing), and that the seed is the wanderer's own.
2.  `const WAYS`: the four ways in a fixed order, `up`, `down`, `left`, `right`, each with its step (`[way, dx, dy]`), frozen.
3.  `export function seedFor(mapId, who)`: the 32-bit FNV-1a hash of the UTF-8 bytes of the text `<map id>#<who>` (start
    `0x811c9dc5`; each byte: `h ^= b`, then `h = Math.imul(h, 0x01000193) >>> 0`); returns the unsigned whole number.
4.  `export function zoneCells(map, name)`: the cells of `map.zones[name]` (a list of rectangles `{x0, y0, x1, y1}`, ends included),
    each cell once, row by row, as `{x, y}`; a missing zone throws `map "<id>" has no zone "<name>"`.
5.  `export function nextStep(me, zoneCells, isFree, heroCell, facedCell, rng)`: `null` when `me` is on `facedCell` (a wanderer never
    steps out of the cell the hero faces). Else, for each way in `WAYS` order, the cell next to `me` is a candidate when it is one of
    `zoneCells`, is neither `heroCell` nor `facedCell`, and `isFree(x, y)`. No candidate: `null`; else `ways[rng.int(ways.length)]`.
    `heroCell` and `facedCell` may be `null`.

**Not changed:** every other file. Nothing calls this file until step 943.

Test: `node plans/v2-people/tests/step-940.mjs`

Reference:

```diff
--- /dev/null
+++ b/core/wander.js
@@ -0,0 +1,74 @@
+/** core/wander.js – where a wandering person may step next (step 940, design behaviour-pieces D6). */
+
+// After Tuxemon's `char_wander` (tuxemon.md:322): when it is time to move, one of the free cells next to the person is drawn at random;
+// with none free, the person stays. As in Tuxemon, the wander is held inside a box, here a zone of the map (Tiled zones). Pure: no
+// engine, no drawing; systems/people.js gives it the cells, the free test and the random numbers, and makes the step.
+// The seed of a wanderer's random numbers is its own (`seedFor`), never the game's, so the battle rolls do not change and a run repeats.
+
+// The four ways, in the order the candidates are counted (a fixed order: the same seed gives the same steps).
+const WAYS = Object.freeze([['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]]);
+
+/**
+ * The seed of one wanderer: the 32-bit FNV-1a hash of the text `<map id>#<who>` (its UTF-8 bytes).
+ * @param {string} mapId
+ * @param {string} who
+ * @returns {number} a whole number, 0 .. 2^32 - 1
+ */
+export function seedFor(mapId, who) {
+  const bytes = new TextEncoder().encode(String(mapId) + '#' + String(who));
+  let h = 0x811c9dc5;
+  for (const b of bytes) {
+    h ^= b;
+    h = Math.imul(h, 0x01000193) >>> 0;
+  }
+  return h >>> 0;
+}
+
+/**
+ * The cells of a zone of a parsed map (core/tiled.js: zones[name] is a list of rectangles), each once, row by row.
+ * Throws naming the map and the zone when the map has no such zone.
+ * @returns {Array<{x:number,y:number}>}
+ */
+export function zoneCells(map, name) {
+  const rects = (map.zones || {})[name];
+  if (!rects) throw new Error('map "' + map.id + '" has no zone "' + name + '"');
+  const seen = new Set();
+  const out = [];
+  for (const r of rects) {
+    for (let y = r.y0; y <= r.y1; y++) {
+      for (let x = r.x0; x <= r.x1; x++) {
+        const k = x + ',' + y;
+        if (!seen.has(k)) { seen.add(k); out.push({ x, y }); }
+      }
+    }
+  }
+  return out;
+}
+
+/**
+ * The way a wanderer steps now, or null when it stays.
+ * A step goes only to a cell of the zone that `isFree(x, y)` allows (the caller's test: walkable, nobody there, no door or exit),
+ * never onto the hero's cell and never onto the cell the hero faces; a wanderer on the cell the hero faces does not step out of it.
+ * @param {{x:number,y:number}} me – where the wanderer stands
+ * @param {Array<{x:number,y:number}>} zoneCells – the cells it may stand on
+ * @param {(x:number, y:number) => boolean} isFree
+ * @param {{x:number,y:number}|null} heroCell – the hero's cell (while he walks, the cell he is walking to)
+ * @param {{x:number,y:number}|null} facedCell – the cell the hero faces
+ * @param {{int:(n:number)=>number}} rng – the wanderer's own random numbers (core/rng.js)
+ * @returns {'up'|'down'|'left'|'right'|null}
+ */
+export function nextStep(me, zoneCells, isFree, heroCell, facedCell, rng) {
+  const same = (c, x, y) => !!c && c.x === x && c.y === y;
+  if (same(facedCell, me.x, me.y)) return null;
+  const inZone = new Set(zoneCells.map((c) => c.x + ',' + c.y));
+  const ways = [];
+  for (const [way, dx, dy] of WAYS) {
+    const x = me.x + dx, y = me.y + dy;
+    if (!inZone.has(x + ',' + y)) continue;
+    if (same(heroCell, x, y) || same(facedCell, x, y)) continue;
+    if (!isFree(x, y)) continue;
+    ways.push(way);
+  }
+  if (ways.length === 0) return null;
+  return ways[rng.int(ways.length)];
+}
```
