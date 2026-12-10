# Step 986: pages/worldmap.js: the map page in two zooms

Change `pages/worldmap.js` (a new file) only.

**The test's set-up (not to change):** the test runs on CinderKing's game folder (`/home/moralec/Work/CinderKing/cinderking`), served over this build's engine, and imports V2M1's helper `_map.mjs` from the game's card folder when `plans/v2-map-m1/` is not in the build. Both are there and work; if the test fails, the failure is in the code you wrote. Do not create `data/` in the build, and do not write files under `plans/`.

**Why:** design map-screen (`docs/designs/map-screen/design.md`, approved 8 Dec 2026: "approved"), "What the player sees": one press of X shows the area Rowan is in, the next the whole world, the next closes; B closes at any time; A does nothing. Copies A Link to the Past's map screen and Solarus's pause-menu map (the world a picture, the hero's place from his map's place in the world).

**What to do:**

Write `pages/worldmap.js`, exporting `async openWorldMap(engine)`; it draws only on the `page` layer, through `engine`:

1.  Read `engine.content.world` (W) and `layouts.worldmap` (L). The areas by id and by cell; `areaOf(map)`: the area whose `map` is it
    or whose `rooms` hold it. Rowan's area `mine = areaOf(state.at.map)`. Visited: `state.visited` plus the start map; an area is seen
    when its map or one of its rooms is visited.
2.  Push a mode `{name: 'page:worldmap', view(), press}`; hide the HUD; show the area page, or the world page when `mine` is null.
    `view()` gives `{view, cursor}` (cursor only on the world page).
3.  **Area page:** the map shown is Rowan's own when he is on the area's map or in a "self" room, else the area's map. Load it with
    `loadMap`; its ground (and over) pictures as `worldmap:<id>` and `worldmap-over:<id>`. A veil rect over the screen; the picture at
    the largest of SCALES = [2, 1.5, 1, 0.5, 0.25, 0.125] that fits `area.box`, centred in it. Title at `L.title`, centred: the room's
    own name on a "self" room, else the area's. The mark (`area.mark` px, `mark_ink`) on Rowan's cell, or on the room's door (or spot)
    on the area's map; it blinks every `area.blink` s. On the area's own map, the road names: each side an exit touches (west x 0, east
    x w-1, north y 0, south y h-1), once, named after the grid neighbour on that side, at the exit's middle cell, kept inside the screen,
    on a 75% `edge_back` strip, in `edge_ink`.
4.  **World page:** load the grey picture (`worldmap:grey`) and the colour picture as a sheet of `cell` frames (`worldmap:colour`).
    Title: the world's name. The grey whole at `world.at`; for each seen area, its frame (y * grid w + x) at its cell. A frame
    (`frame_ink`) on Rowan's area (on a map in no area, the start's area) and a blinking mark at its middle when he is in one. A cursor (one
    px inside the cell, `cursor_ink`), starting on Rowan's area (else the start's), moved by the arrows and stopping at the edges; the
    cursor's area name centred at `world.name`.
5.  `map` (X): area -> world -> closed. `b`: closed. Anything else: nothing (arrows only on the world page). Presses while a page loads
    are dropped. Closing: destroy everything, free every picture loaded, pop the mode, show the HUD when the walk is on top, resolve.

**Test:** `node plans/v2-map-m2/tests/step-986.mjs` (the build's own game with its world put in by the test: Brindlemere, the world, the cursor, indoors, the catacombs, a map in no area).

## Reference diff

```diff
--- /dev/null
+++ b/pages/worldmap.js
@@ -0,0 +1,185 @@
+// pages/worldmap.js — the map on X, in two zooms (design map-screen, approved 8 Dec 2026).
+// Copies The Legend of Zelda: A Link to the Past's map screen (the game holds still; one press shows where you are, the world is a
+// painting with your mark blinking) and Solarus's pause-menu map (pause_submenu map: a world picture, the hero's place from the map's
+// place in the world). Draws only through the engine object it receives.
+import { group, label } from './parts.js';
+import { loadMap } from '../core/content.js';
+
+/** The scales the area page may shrink a map by, largest first: the largest that fits the map box is used. */
+const SCALES = [2, 1.5, 1, 0.5, 0.25, 0.125];
+
+/**
+ * openWorldMap(engine) — the map page. The first view is the area Rowan is in (its outdoor map shrunk to fit, his place blinking, the
+ * neighbours' names at its roads; in a room, the area's map with the mark at the room's door, or the room itself when world.json says
+ * "self"); a map in no area opens on the world. `map` (the X button) steps area -> world -> closed; B closes; A does nothing.
+ * Pushes mode 'page:worldmap' (its view(): {view, cursor}); resolves when closed.
+ */
+export async function openWorldMap(engine) {
+  const C = engine.content, W = C.world, L = C.layouts.worldmap, S = engine.config.SCREEN, T = engine.config.TILE;
+  const hex = (h) => parseInt(String(h).slice(1), 16);
+  const width = (s) => engine.text.width(s);
+  const at = engine.state.at, here = at.map;
+  const startMap = C.game.start.at.split('#')[0];
+  const visited = new Set([...(Array.isArray(engine.state.visited) ? engine.state.visited : []), startMap]);
+  const [GW, GH] = W.grid, [CW, CH] = W.cell;
+
+  // the areas by id, and by cell; where a map belongs
+  const areas = Object.entries(W.areas).map(([id, a]) => ({ id, ...a }));
+  const byCell = new Map(areas.map((a) => [a.at.join(','), a]));
+  const areaOf = (m) => areas.find((a) => a.map === m || (a.rooms && m in a.rooms)) || null;
+  const mine = areaOf(here);
+  const seen = (a) => a.map !== undefined && visited.has(a.map) || Object.keys(a.rooms || {}).some((m) => visited.has(m));
+
+  let view = null, open = true, switching = false;
+  let cursor = (mine || areaOf(startMap) || areas.find((a) => a.at[0] === 0 && a.at[1] === 0)).at.slice();
+  let page = group(), keys = [], blinker = null, nameLabel = null, cursorRects = null;
+
+  const rect = (x, y, w, h, ink, alpha = 1) => page.add(engine.draw.rect('page', x, y, w, h, hex(ink), alpha));
+  const write = (x, y, text, ink, opts = {}) => page.add(label(engine, [x, y], text, { ink, ...opts }));
+  const centred = (cx, y, text, ink) => write(Math.round(cx - width(text) / 2), y, text, ink);
+  const frame = (x, y, w, h, ink) => [rect(x, y, w, 1, ink), rect(x, y + h - 1, w, 1, ink), rect(x, y, 1, h, ink), rect(x + w - 1, y, 1, h, ink)];
+  const load = async (key, url, sheet) => {
+    if (sheet) await engine.screen.loadSheet(key, url, CW, CH); else await engine.screen.loadImage(key, url);
+    if (!keys.includes(key)) keys.push(key);
+  };
+
+  // a mark that blinks every L.area.blink seconds while its view is up (a draw counter: a later view stops it)
+  function blink(handles) {
+    const mine = blinker = {};
+    let on = true;
+    (async () => {
+      while (open && blinker === mine) {
+        await engine.clock.after(L.area.blink * 1000);
+        if (!open || blinker !== mine) return;
+        on = !on;
+        for (const h of handles) h.show(on);
+      }
+    })();
+  }
+
+  function clear() {
+    blinker = null; nameLabel = null; cursorRects = null;
+    page.destroy(); page = group();
+    rect(0, 0, S.W, S.H, L.veil);
+  }
+
+  // ---- the area page ----
+  async function showArea() {
+    const A = L.area;
+    const self = mine.rooms && mine.rooms[here] === 'self';
+    const shown = self || here === mine.map ? here : mine.map;
+    const map = await loadMap(C, shown, (p) => engine.screen.getJson(p));
+    await load('worldmap:' + shown, map.ground);
+    if (map.over) await load('worldmap-over:' + shown, map.over);
+    if (!open) return;
+    clear();
+    view = 'area';
+    const [bx, by, bw, bh] = A.box, pw = map.w * T, ph = map.h * T;
+    const k = SCALES.find((s) => pw * s <= bw && ph * s <= bh) || SCALES[SCALES.length - 1];
+    const mw = Math.round(pw * k), mh = Math.round(ph * k);
+    const x0 = bx + Math.round((bw - mw) / 2), y0 = by + Math.round((bh - mh) / 2);
+    page.add(engine.draw.image('page', 'worldmap:' + shown, x0, y0, { scale: k }));
+    if (map.over) page.add(engine.draw.image('page', 'worldmap-over:' + shown, x0, y0, { scale: k }));
+    centred(L.title[0], L.title[1], self ? map.name : mine.name, L.title_ink);
+    // the mark: Rowan's cell on his own map, else the room's door (or spot) on the area's map, its own cell
+    let cell = { x: at.x, y: at.y };
+    if (shown !== here) cell = map.doors[mine.rooms[here]] || map.spots[mine.rooms[here]];
+    if (cell && Number.isInteger(cell.x) && Number.isInteger(cell.y)) {
+      const m = A.mark, cx = x0 + Math.round((cell.x * T + T / 2) * k), cy = y0 + Math.round((cell.y * T + T / 2) * k);
+      blink([rect(cx - Math.floor(m / 2), cy - Math.floor(m / 2), m, m, A.mark_ink)]);
+    }
+    // the roads: each side an exit touches, once, named after the grid's neighbour on that side (none at the grid's edge)
+    if (shown === mine.map) {
+      const sides = new Map();
+      for (const ex of Object.values(map.exits || {})) {
+        const cs = ex.cells || [];
+        if (!cs.length) continue;
+        const side = cs.some((c) => c.x === 0) ? 'west' : cs.some((c) => c.x === map.w - 1) ? 'east'
+          : cs.some((c) => c.y === 0) ? 'north' : cs.some((c) => c.y === map.h - 1) ? 'south' : null;
+        if (side && !sides.has(side)) sides.set(side, cs[Math.floor(cs.length / 2)]);
+      }
+      const STEP = { west: [-1, 0], east: [1, 0], north: [0, -1], south: [0, 1] };
+      for (const [side, c] of sides) {
+        const n = byCell.get([mine.at[0] + STEP[side][0], mine.at[1] + STEP[side][1]].join(','));
+        if (!n) continue;
+        const tw = width(n.name), cx = x0 + Math.round((c.x * T + T / 2) * k), cy = y0 + Math.round((c.y * T + T / 2) * k);
+        let x = side === 'west' ? x0 + 2 : side === 'east' ? x0 + mw - 2 - tw : cx - Math.round(tw / 2);
+        let y = side === 'north' ? y0 + 2 : side === 'south' ? y0 + mh - 10 : cy - 4;
+        x = Math.max(2, Math.min(S.W - 2 - tw, x)); y = Math.max(2, Math.min(S.H - 10, y));
+        rect(x - 2, y - 1, tw + 4, 10, A.edge_back, 0.75);
+        write(x, y, n.name, A.edge_ink);
+      }
+    }
+  }
+
+  // ---- the world page ----
+  async function showWorld() {
+    const Wd = L.world;
+    await load('worldmap:grey', W.grey);
+    await load('worldmap:colour', W.picture, true);
+    if (!open) return;
+    clear();
+    view = 'world';
+    const [wx, wy] = Wd.at;
+    centred(L.title[0], L.title[1], W.name, L.title_ink);
+    page.add(engine.draw.image('page', 'worldmap:grey', wx, wy));
+    for (const a of areas) if (seen(a)) page.add(engine.draw.sprite('page', 'worldmap:colour', a.at[1] * GW + a.at[0], wx + a.at[0] * CW, wy + a.at[1] * CH));
+    // the frame on Rowan's area (on a map in no area, the start's area), and his mark only when he is in one
+    const home = mine || areaOf(startMap);
+    if (home) {
+      const x = wx + home.at[0] * CW, y = wy + home.at[1] * CH, m = L.area.mark;
+      frame(x, y, CW, CH, Wd.frame_ink);
+      if (mine) blink([rect(x + Math.floor(CW / 2) - Math.floor(m / 2), y + Math.floor(CH / 2) - Math.floor(m / 2), m, m, L.area.mark_ink)]);
+    }
+    drawCursor();
+  }
+
+  function drawCursor() {
+    const Wd = L.world, [wx, wy] = Wd.at;
+    if (cursorRects) for (const h of cursorRects) h.destroy();
+    if (nameLabel) nameLabel.destroy();
+    cursorRects = frame(wx + cursor[0] * CW + 1, wy + cursor[1] * CH + 1, CW - 2, CH - 2, Wd.cursor_ink);
+    const a = byCell.get(cursor.join(','));
+    const name = a ? a.name : '';
+    nameLabel = write(Math.round(Wd.name[0] - width(name) / 2), Wd.name[1], name, Wd.name_ink);
+  }
+
+  async function step(to) {
+    switching = true;
+    try { if (to === 'world') await showWorld(); else await showArea(); } finally { switching = false; }
+  }
+
+  function close() {
+    if (!open) return;
+    open = false; blinker = null;
+    page.destroy();
+    for (const k of keys) engine.screen.free(k);
+    engine.input.pop(mode);
+    if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) engine.hud.show(true);
+    resolveClosed();
+  }
+
+  const mode = {
+    name: 'page:worldmap',
+    view: () => ({ view, cursor: view === 'world' ? cursor.slice() : null }),
+    press(action) {
+      if (switching || !open) return;
+      if (action === 'b') { close(); return; }
+      if (action === 'map') { if (view === 'area') step('world'); else close(); return; }
+      if (view !== 'world') return;
+      const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[action];
+      if (!d) return;
+      const nx = Math.max(0, Math.min(GW - 1, cursor[0] + d[0])), ny = Math.max(0, Math.min(GH - 1, cursor[1] + d[1]));
+      if (nx === cursor[0] && ny === cursor[1]) return;
+      cursor = [nx, ny];
+      drawCursor();
+    },
+  };
+
+  let resolveClosed;
+  const closed = new Promise((resolve) => { resolveClosed = resolve; });
+  if (engine.hud) engine.hud.show(false);
+  engine.input.push(mode);
+  await step(mine ? 'area' : 'world');
+  return closed;
+}
```
