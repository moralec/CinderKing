# Step 946: hook.js: where(who), and idle false while a wanderer steps

Change `hook.js` only: the `idle` getter, and one new function after `places`.

**Why:** design behaviour-pieces D10 (approved 1 Dec). `window.__game.places` reports where the story puts people (from the pack);
for a standing person that is the cell they stand on, so it does not change and the suite's sample play is unchanged. A wanderer may
stand elsewhere, so the suite reads live cells through a new read, `where(who)` (the after-card suite test `lift.wander` uses it).
And `idle` ("the game waits for a key and nothing is moving") is false while a wanderer is mid-step. This card's diff is made on the tree
**after card V2SC's step 933** (`hook.js` has `warnings`); the line numbers below are those.

**What to do:**

1.  In the `idle` getter, after the line that returns false when the top mode is busy: `if (engine.people && engine.people.moving())
    return false;` with a comment (step 946, design behaviour-pieces D10: a wanderer mid-step is something moving).
2.  After the `places` property, before `credits`: a comment (step 946, design behaviour-pieces D10: the live cell and facing of a
    person on the map, or null; `places` gives where the story puts people) and
    `window.__game.where = function (who) { var w = engine.actors && engine.actors.where(who); return w ? { x: w.x, y: w.y, facing:
    w.facing } : null; };` (a fresh object each call).

**Not changed:** `places`, `blocked`, `player`, every action and set-up; `idle` on an engine without `engine.people`.

Test: `node plans/v2-people/tests/step-940.mjs && node plans/v2-people/tests/step-941.mjs && node plans/v2-people/tests/step-942.mjs && node plans/v2-people/tests/step-943.mjs && node plans/v2-people/tests/step-944.mjs && node plans/v2-people/tests/step-945.mjs && node plans/v2-people/tests/step-946.mjs`

Reference:

```diff
--- a/hook.js
+++ b/hook.js
@@ -34,6 +34,8 @@
       // HUD is drawn; the suite read that gap as idle and Rowan as still nowhere, at null,null).
       if (!top) return false;
       if (typeof top.busy === 'function' && top.busy()) return false;
+      // a wanderer mid-step is something moving (step 946, design behaviour-pieces D10)
+      if (engine.people && engine.people.moving()) return false;
       return true;
     },
     configurable: true,
@@ -233,6 +235,13 @@
     configurable: true,
   });
 
+  // `where(who)` (step 946, design behaviour-pieces D10) — the live cell and facing of a person on the map, {x, y, facing}, or null
+  // when they are not on it. `places` gives where the story puts people; a wanderer may stand elsewhere.
+  window.__game.where = function (who) {
+    var w = engine.actors && engine.actors.where(who);
+    return w ? { x: w.x, y: w.y, facing: w.facing } : null;
+  };
+
   // `credits` — a copy of engine.content.texts.credits.
   Object.defineProperty(window.__game, 'credits', {
     get: function () {
```
