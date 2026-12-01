# Step 917: systems/actors.js: the hero's id from the cast

Change `systems/actors.js` only.

**Why:** the engine rework (docs/designs/engine-rework/design.md, Phase 1.1, approved 30 Nov) takes CinderKing's names out of the engine, so a second game with another hero runs on the same code. The actors knew the hero as `'rowan'`; the sample game's hero is `tamsin`, and `actors.put('tamsin', ...)` threw "tamsin is not in the cast".

**What to do:** in `createActors`, right after `const things = new Map();`, add `const heroId = cast.hero.id;` (the cast is the one
`createActors` already reads). Then:

- every `'rowan'` in the code becomes `heroId` (in `getSheetKey`, `getSheetUrl`, `isPersonInCast`, `put`, `setPlaces`, `step`'s `drawAt`
  and `setOutfit`);
- `at()` returns `id` as it is: `{ kind: 'person', id: id, solid: true }` (it turned `'rowan'` into `'rowan'`);
- the variable `rowanOutfit` is renamed `heroOutfit` everywhere.

Comments may say "the hero" for "Rowan". Nothing else changes: CinderKing's hero id is `rowan`, so CinderKing plays as before.

Test: `node plans/v2-hero-actors/tests/step-917.mjs`

Reference:

```diff
--- a/systems/actors.js
+++ b/systems/actors.js
@@ -1,5 +1,5 @@
-// systems/actors.js part 1: people, Rowan and things on the map (createActors)
-// Draws Rowan, the people and the things. Never decides what anyone says or steps.
+// systems/actors.js part 1: people, the hero and things on the map (createActors)
+// Draws the hero, the people and the things. Never decides what anyone says or steps.
 // Uses only engine.map, engine.screen, engine.draw, engine.content.cast, engine.config.TILE.
 
 export function createActors(engine) {
@@ -12,29 +12,32 @@
   // Things: id -> {x, y, sprite, solid, handle}
   const things = new Map();
 
-  // Rowan's current outfit key (first key of cast.hero.sheets until setOutfit)
-  let rowanOutfit = Object.keys(cast.hero.sheets)[0];
+  // The hero's id (step 917): the cast's, never a game's name
+  const heroId = cast.hero.id;
+
+  // The hero's current outfit key (first key of cast.hero.sheets until setOutfit)
+  let heroOutfit = Object.keys(cast.hero.sheets)[0];
 
   function getStandingFrame(facing) {
     return cast.frame.stand[facing] ?? cast.frame.stand.down;
   }
 
   function getSheetKey(who) {
-    if (who === 'rowan') {
-      return 'sheet:' + rowanOutfit;
+    if (who === heroId) {
+      return 'sheet:' + heroOutfit;
     }
     return 'sheet:' + who;
   }
 
   function getSheetUrl(who) {
-    if (who === 'rowan') {
-      return cast.hero.sheets[rowanOutfit];
+    if (who === heroId) {
+      return cast.hero.sheets[heroOutfit];
     }
     return cast.people[who].sheet;
   }
 
   function isPersonInCast(who) {
-    if (who === 'rowan') return true;
+    if (who === heroId) return true;
     return !!cast.people[who];
   }
 
@@ -110,18 +113,18 @@
 
     people.set(who, { x, y, facing, pose, sprite, ox: 0, oy: 0 });
 
-    // When Rowan is put or moves, look at his tile centre then reposition all
-    if (who === 'rowan') {
+    // When the hero is put or moves, look at his tile centre then reposition all
+    if (who === heroId) {
       engine.map.lookAt(x * TILE + TILE / 2, y * TILE + TILE / 2);
       repositionAll();
     }
   }
 
-  // Set places for a list of people; others leave (except Rowan)
+  // Set places for a list of people; others leave (except the hero)
   async function setPlaces(list) {
-    // Remove people not in the list (except Rowan)
+    // Remove people not in the list (except the hero)
     for (const [id, p] of people) {
-      if (id === 'rowan') continue;
+      if (id === heroId) continue;
       const inList = list.some((e) => e.who === id);
       if (!inList) {
         p.sprite.destroy();
@@ -201,7 +204,7 @@
     const drawAt = (k) => {
       const back = Math.round(k * TILE) - TILE;
       p.ox = ux * back; p.oy = uy * back;
-      if (who === 'rowan') {
+      if (who === heroId) {
         engine.map.lookAt(p.x * TILE + TILE / 2 + p.ox, p.y * TILE + TILE / 2 + p.oy);
         repositionAll();
       } else {
@@ -225,7 +228,7 @@
     // Check people first
     for (const [id, p] of people) {
       if (p.x === x && p.y === y) {
-        return { kind: 'person', id: id === 'rowan' ? 'rowan' : id, solid: true };
+        return { kind: 'person', id: id, solid: true };
       }
     }
     // Check things
@@ -313,24 +316,24 @@
     }
   }
 
-  // Change Rowan's outfit
+  // Change the hero's outfit
   async function setOutfit(key) {
     if (!cast.hero.sheets[key]) {
       throw new Error(key + ' is not a valid outfit');
     }
-    const oldOutfit = rowanOutfit;
-    rowanOutfit = key;
+    const oldOutfit = heroOutfit;
+    heroOutfit = key;
 
-    if (people.has('rowan')) {
-      const p = people.get('rowan');
+    if (people.has(heroId)) {
+      const p = people.get(heroId);
       // Load new sheet
-      await engine.screen.loadSheet(getSheetKey('rowan'), getSheetUrl('rowan'), frame.w, frame.h);
+      await engine.screen.loadSheet(getSheetKey(heroId), getSheetUrl(heroId), frame.w, frame.h);
       // Destroy old sprite
       p.sprite.destroy();
       // Create new sprite at same position and facing
       const pos = personSpritePos(p.x, p.y, p.ox, p.oy);
       const standingFrame = getStandingFrame(p.facing);
-      p.sprite = engine.draw.sprite('actors', getSheetKey('rowan'), standingFrame, pos.x, pos.y);
+      p.sprite = engine.draw.sprite('actors', getSheetKey(heroId), standingFrame, pos.x, pos.y);
       p.sprite.depth(pos.depth);
     }
   }
```
