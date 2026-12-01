# Step 918: systems/walk.js: the hero's id from the cast

Change `systems/walk.js` only.

**Why:** the engine rework (docs/designs/engine-rework/design.md, Phase 1.1, approved 30 Nov) takes CinderKing's names out of the engine. The walking mode moved, put and turned `'rowan'`; on the sample game (hero `tamsin`) New game stopped with "rowan is not in the cast".

**What to do:** in `createWalk`, just before `stepRowan`, add `const heroId = () => engine.content.cast.hero.id;` (read when it is
used: some tests swap the content after the walk is made). Then, in the code only:

- `stepRowan` is renamed `stepHero` (its definition and its four calls);
- every `'rowan'` becomes `heroId()` (`actors.step`, `actors.put` in `enter`, the `actors.face` calls, `actors.where`, and the
  counter's `p.id !== 'rowan'`);
- every variable `rowan` (`const rowan = engine.actors.where(...)` and its uses: `rowan.x`, `rowan.y`, `rowan.facing`) is renamed `hero`.

Do not change the comments that mention `'brindlemere#rowan'` or Rowan (the test reads the code only). Nothing else changes.

Test: `node plans/v2-hero-walk/tests/step-918.mjs`

Reference:

```diff
--- a/systems/walk.js
+++ b/systems/walk.js
@@ -32,11 +32,13 @@
   // B held on the map: run (twice the walking speed, WALK_MS / 2). No input or no down(): walking pace. engine.input is optional
   // here: the walk's own engine contract (map, actors, fx, content, state, runner) does not include it (the step and review fixtures).
   const held = (k) => !!(engine.input && engine.input.down && engine.input.down(k));
-  const stepRowan = async (dir) => {
+  // The hero's id (step 918): the cast's, read when it is used, never a game's name
+  const heroId = () => engine.content.cast.hero.id;
+  const stepHero = async (dir) => {
     const isRun = held('b');
     const t = isRun ? engine.config.WALK_MS / 2 : undefined;
     stepping = true;
-    try { await engine.actors.step('rowan', dir, t); return true; } finally { stepping = false; }
+    try { await engine.actors.step(heroId(), dir, t); return true; } finally { stepping = false; }
   };
 
   // Through a door (steps 891, 892): its lock line, or, when it leads somewhere, a step onto it (`stepDir`, when he stands next to it
@@ -49,7 +51,7 @@
       return;
     }
     if (d.to) {
-      if (stepDir) await stepRowan(stepDir);
+      if (stepDir) await stepHero(stepDir);
       await enter(d.to, m.id);
     }
   };
@@ -166,8 +168,8 @@
       // Refresh: set blocks, places, things, light.
       await refresh();
 
-      // Put Rowan on the map.
-      await engine.actors.put('rowan', p.x, p.y, p.facing);
+      // Put the hero on the map.
+      await engine.actors.put(heroId(), p.x, p.y, p.facing);
 
       // Update the game state.
       setAt(engine.state, mapName, p.x, p.y, p.facing);
@@ -222,26 +224,26 @@
     if (action === 'a') {
       _busy = true;
       try {
-        const rowan = engine.actors.where('rowan');
-        if (!rowan) return;
+        const hero = engine.actors.where(heroId());
+        if (!hero) return;
         const target = reachTarget(engine);
         if (!target) return;
         // A door: through it as walking into it would (its lock line, else in); a door next to him in a straight line is stepped onto
         if (target.kind === 'door') {
-          const way = facingToward(rowan, target.x, target.y);
+          const way = facingToward(hero, target.x, target.y);
           const m = engine.map.current();
-          const next = Math.abs(target.x - rowan.x) + Math.abs(target.y - rowan.y) === 1;
-          engine.actors.face('rowan', way);
+          const next = Math.abs(target.x - hero.x) + Math.abs(target.y - hero.y) === 1;
+          engine.actors.face(heroId(), way);
           await throughDoor(m, target.name, next ? way : null);
           return;
         }
         // He turns toward it (two cells off or on a diagonal: the larger axis)
-        const way = facingToward(rowan, target.x, target.y);
-        if (way !== rowan.facing) engine.actors.face('rowan', way);
+        const way = facingToward(hero, target.x, target.y);
+        if (way !== hero.facing) engine.actors.face(heroId(), way);
         const dx = { left: -1, right: 1, up: 0, down: 0 }[way];
         const dy = { up: -1, down: 1, left: 0, right: 0 }[way];
-        const tx = rowan.x + dx;
-        const ty = rowan.y + dy;
+        const tx = hero.x + dx;
+        const ty = hero.y + dy;
         let o = target.kind === 'counter' ? null : engine.actors.at(target.x, target.y);
         // Nothing on a counter cell: the person behind that counter anywhere along it is talked to (A2, 27 Nov: "anywhere standing
         // next to the bar"). The counter is the connected run of counter cells holding the faced cell; the keeper stands on a cell next
@@ -263,7 +265,7 @@
             if (run.has(`${fx},${fy}`)) continue;
             const p = engine.actors.at(fx, fy);
             const d = Math.abs(fx - tx) + Math.abs(fy - ty);
-            if (p && p.kind === 'person' && p.id !== 'rowan' && d < bestD) { best = p; bestD = d; }
+            if (p && p.kind === 'person' && p.id !== heroId() && d < bestD) { best = p; bestD = d; }
           }
           if (best) o = best;
         }
@@ -273,9 +275,9 @@
           const who = o.id;
           const pack = engine.content.pack;
           const state = engine.state;
-          // 1. Turn to face Rowan (opposite of Rowan's facing)
-          const rowan = engine.actors.where('rowan');
-          const opposite = { up: 'down', down: 'up', left: 'right', right: 'left' }[rowan.facing];
+          // 1. Turn to face the hero (opposite of his facing)
+          const hero = engine.actors.where(heroId());
+          const opposite = { up: 'down', down: 'up', left: 'right', right: 'left' }[hero.facing];
           engine.actors.face(who, opposite);
           // 2. Their first true talk
           const t = talkFor(pack, who, state);
@@ -410,17 +412,17 @@
       const m = engine.map.current();
       const pack = engine.content.pack;
       const state = engine.state;
-      const rowan = engine.actors.where('rowan');
-      if (!rowan) return;
+      const hero = engine.actors.where(heroId());
+      if (!hero) return;
 
       const dx = { left: -1, right: 1, up: 0, down: 0 }[dir];
       const dy = { up: -1, down: 1, left: 0, right: 0 }[dir];
-      const tx = rowan.x + dx;
-      const ty = rowan.y + dy;
+      const tx = hero.x + dx;
+      const ty = hero.y + dy;
 
-      // 1. Turn Rowan to face the direction.
-      engine.actors.face('rowan', dir);
-      setAt(state, m.id, rowan.x, rowan.y, dir);
+      // 1. Turn the hero to face the direction.
+      engine.actors.face(heroId(), dir);
+      setAt(state, m.id, hero.x, hero.y, dir);
 
       // 2. Door on the next cell?
       const doorName = doorAt(m, tx, ty);
@@ -436,7 +438,7 @@
         }
         // Door has a to: step onto it, then travel.
         if (d.to) {
-          await stepRowan(dir);
+          await stepHero(dir);
           await enter(d.to, m.id);
           return;
         }
@@ -458,7 +460,7 @@
         if (!gate || !gate.to) {
           throw new Error('exit leads nowhere: "' + m.id + '#' + exitName + '"');
         }
-        await stepRowan(dir);
+        await stepHero(dir);
         await enter(gate.to, m.id);
         return;
       }
@@ -499,7 +501,7 @@
 
       // 6. Free cell: step and update state.
       fought = false;
-      onFreeCell = await stepRowan(dir);
+      onFreeCell = await stepHero(dir);
       setAt(state, m.id, tx, ty, dir);
 
       // 7. Encounter check (encounters after a step in a zone).
```
