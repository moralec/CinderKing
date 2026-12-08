# Step 967: core/content.js: the strip's layout fields and the frames' facing are checked

Change `core/content.js` only.

**Why:** design action-battle, addendum A: `layouts.json arena` may now say where the room is on the screen (`at`), how many screen
pixels a room pixel is (`zoom`), where the picture goes (`picture_at`) and the two HP panels (`panels`); `battle.json
moves.<id>.frames` may say which way the frames face (`faces`). A wrong value must stop the game at load with its file and field
named, not draw a broken fight later. None of them is required.

**What to do:**

1.  In `_checkArena`'s frames check: `frames.faces`, when given, must be `"left"` or `"right"`; else a ContentError naming
    `moves.<id>.frames.faces` in battle.json.
2.  A new `_checkArenaLayout(layouts, file)`, called right after `_checkArena` with the loaded layouts and the layouts file's path.
    It does nothing when `layouts.arena` is missing. Each field is checked only when it is there:
    *   `at` and `picture_at`: `[x, y]`, two finite numbers, 0 or more.
    *   `zoom`: a whole number from 1 to 4.
    *   `panels`: an object; `panels.hero` and `panels.foe` each optional, each an object with `panel` (`[x, y, w, h]`, four
        finite numbers 0 or more, `w` and `h` at least 1) and `name` (`[x, y]`); `panels.hero` also `hp` (`[x, y]`).
    *   A bad one is a ContentError in the layouts file naming the field, e.g. `arena.zoom`, `arena.panels.hero.hp`.

**Not changed:** every other file.

Test: `node plans/v2-arena-strip/tests/step-967.mjs`

Reference:

```diff
--- a/core/content.js
+++ b/core/content.js
@@ -80,6 +80,8 @@
 
   // 4a. The arena's fields (design action-battle, step 956): game.json battle, battle.json arena and moves, backdrops.json arenas
   _checkArena(game, got.battle, f.battle, got.backdrops, f.backdrops);
+  // the arena's place on the screen (addendum A, step 967): layouts.json arena at, zoom, picture_at and panels, when given
+  _checkArenaLayout(got.layouts, f.layouts);
 
   // 4b. The schema check (step 931): each pack before the merge, so a warning names its pack file
   let warnings = null;
@@ -133,6 +135,37 @@
 // "battle": "arena". Each failure is a ContentError naming the field. Lengths are pixels, times seconds, speeds pixels a second.
 const ARENA_MIN_REACH = 24;   // the smallest reach: a hero pushed 8 px by a blow stays in reach of the foe that struck him (rule 10)
 
+/**
+ * layouts.json arena's placement (design action-battle, addendum A): each field is checked when it is there (none is required;
+ * left out, the room is drawn at the screen's top left, 1 screen pixel a room pixel, the picture where the room is, no panels).
+ * at, picture_at: [x, y] screen pixels; zoom: a whole number 1 to 4; panels.hero {panel, name, hp}, panels.foe {panel, name}.
+ */
+function _checkArenaLayout(layouts, file) {
+  const L = layouts && layouts.arena;
+  if (L === undefined || L === null) return;
+  const bad = (field, v, what) => ContentError(`${file}: ${field} is ${JSON.stringify(v)}, ${what}`, file, field);
+  const spot = (v, field) => {
+    if (!Array.isArray(v) || v.length !== 2 || !v.every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0)) throw bad(field, v, 'must be [x, y] in screen pixels, 0 or more');
+  };
+  const rect = (v, field) => {
+    if (!Array.isArray(v) || v.length !== 4 || !v.every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0) || v[2] < 1 || v[3] < 1) throw bad(field, v, 'must be [x, y, w, h] in screen pixels, w and h at least 1');
+  };
+  if (L.at !== undefined) spot(L.at, 'arena.at');
+  if (L.picture_at !== undefined) spot(L.picture_at, 'arena.picture_at');
+  if (L.zoom !== undefined && !(Number.isInteger(L.zoom) && L.zoom >= 1 && L.zoom <= 4)) throw bad('arena.zoom', L.zoom, 'must be a whole number from 1 to 4');
+  if (L.panels !== undefined) {
+    if (!L.panels || typeof L.panels !== 'object' || Array.isArray(L.panels)) throw bad('arena.panels', L.panels, 'must be an object');
+    for (const side of ['hero', 'foe']) {
+      const P = L.panels[side];
+      if (P === undefined) continue;
+      if (!P || typeof P !== 'object' || Array.isArray(P)) throw bad('arena.panels.' + side, P, 'must be an object');
+      rect(P.panel, `arena.panels.${side}.panel`);
+      spot(P.name, `arena.panels.${side}.name`);
+      if (side === 'hero') spot(P.hp, 'arena.panels.hero.hp');
+    }
+  }
+}
+
 function _checkArena(game, battle, battlePath, backdrops, backdropsPath) {
   const mode = game.battle === undefined ? 'menu' : game.battle;
   if (mode !== 'menu' && mode !== 'arena') {
@@ -196,6 +229,8 @@
           const list = F[k];
           if (!Array.isArray(list) || !list.length || !list.every((n) => Number.isInteger(n) && n >= 0)) throw bad(battlePath, `${at}.frames.${k}`, list, 'must be a list of frame numbers');
         }
+        // the way the frames are drawn: the arena mirrors them to face Rowan (addendum A, step 967)
+        if (F.faces !== undefined && F.faces !== 'left' && F.faces !== 'right') throw bad(battlePath, at + '.frames.faces', F.faces, 'must be "left" or "right"');
       }
     }
   }
```
