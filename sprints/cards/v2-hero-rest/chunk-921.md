# Step 921: systems/animals.js, hook.js: the hero by the cast's id

Change `systems/animals.js` and `hook.js` only, on top of step 920.

**Why:** the animals and the test hook found the hero by `'rowan'`, and the hook named him `'Rowan'` when the state had no name. On the sample game (hero `tamsin`) `blocked()` said his own cell was blocked.

**What to do:**

- `systems/animals.js` `update()`: `engine.actors.where('rowan')` becomes `engine.actors.where(engine.content.cast.hero.id)`.
- `hook.js`, the `party` getter: `name: hero.name || 'Rowan',` becomes `name: hero.name,` (the name is always there: `start.hero.name`
  is a required field of `data/game.json`).
- `hook.js`, `blocked(x, y)`: `actor.id !== 'rowan'` becomes `actor.id !== engine.content.cast.hero.id`.

Nothing else changes.

Test: `node plans/v2-hero-rest/tests/step-921.mjs`

Reference:

```diff
--- a/systems/animals.js
+++ b/systems/animals.js
@@ -69,7 +69,7 @@
     const dt = Math.min(100, now - last);
     last = now;
 
-    const p = engine.actors.where('rowan');
+    const p = engine.actors.where(engine.content.cast.hero.id);
     const hero = p ? { x: p.x * 16 + 8, y: p.y * 16 + 8 } : null;
 
     for (const herd of herds) {
--- a/hook.js
+++ b/hook.js
@@ -67,13 +67,13 @@
     return result;
   };
 
-  // `party` — a list of one: Rowan, with combat stats from hero.derive.
+  // `party` — a list of one: the hero, with combat stats from hero.derive.
   Object.defineProperty(window.__game, 'party', {
     get: function () {
       var hero = engine.state.hero;
       var d = derive(hero, engine.content.items, engine.content.srd.rules);
       return [{
-        name: hero.name || 'Rowan',
+        name: hero.name,
         level: hero.level,
         xp: hero.xp,
         hp: hero.hp !== null ? hero.hp : d.maxHp,
@@ -231,12 +231,12 @@
     configurable: true,
   });
 
-  // `blocked(x, y)` — true when Rowan cannot step onto that cell.
+  // `blocked(x, y)` — true when the hero cannot step onto that cell (step 921: the hero by the cast's id).
   window.__game.blocked = function (x, y) {
     if (engine.map && engine.map.solid(x, y)) return true;
     if (engine.actors) {
       var actor = engine.actors.at(x, y);
-      if (actor && actor.solid && actor.id !== 'rowan') return true;
+      if (actor && actor.solid && actor.id !== engine.content.cast.hero.id) return true;
     }
     return false;
   };
```
