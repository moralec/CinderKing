# Step 920: systems/hint.js, systems/gains.js: the hero by the cast's id

Change `systems/hint.js` and `systems/gains.js` only.

**Why:** the engine rework (docs/designs/engine-rework/design.md, Phase 1.1, approved 30 Nov) takes CinderKing's names out of the engine. The yellow arrow and the gain pop-ups found the hero by `actors.where('rowan')`; on the sample game (hero `tamsin`) neither was drawn.

**What to do:** in `systems/hint.js` `update()`, `engine.actors.where('rowan')` becomes
`engine.actors.where(engine.content.cast.hero.id)`. In `systems/gains.js` `anchor()`, the same: `engine.actors.where('rowan')` becomes
`engine.actors.where(engine.content.cast.hero.id)`. Comments may say "the hero". Nothing else changes.

Test: `node plans/v2-hero-rest/tests/step-920.mjs`

Reference:

```diff
--- a/systems/hint.js
+++ b/systems/hint.js
@@ -19,11 +19,11 @@
       return;
     }
 
-    // 2. Get Rowan
-    const p = engine.actors.where('rowan');
+    // 2. Get the hero (step 920: by the cast's id)
+    const p = engine.actors.where(engine.content.cast.hero.id);
     if (!p) { hide(); return; }
 
-    // 3. The target (steps 864, 876, 890): the one thing Rowan can reach (systems/reach.js), which A acts on too
+    // 3. The target (steps 864, 876, 890): the one thing the hero can reach (systems/reach.js), which A acts on too
     const target = reachTarget(engine);
     if (!target) { hide(); return; }
     const T = engine.config.TILE;
--- a/systems/gains.js
+++ b/systems/gains.js
@@ -21,9 +21,9 @@
   let pops = [];     // {kind, handle, img?, t0, dx, dy, right, from}
   let specks = [];   // {handle, t0, life, ox, oy}
 
-  /** Rowan's cell's top middle on the screen, or null when he is not on a map. */
+  /** The hero's cell's top middle on the screen, or null when he is not on a map (step 920: the hero by the cast's id). */
   function anchor() {
-    const p = engine.actors && engine.actors.where('rowan');
+    const p = engine.actors && engine.actors.where(engine.content.cast.hero.id);
     if (!p) return null;
     return engine.map.toScreen(p.x * TILE + TILE / 2, p.y * TILE);
   }
```
