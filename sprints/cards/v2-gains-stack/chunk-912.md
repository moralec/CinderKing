# Step 912: systems/gains.js, a second gain stands above the first

Change `systems/gains.js` only.

**Why:** two gains close together (two fights in a row) were drawn on top of each other.

**What to do:** in `show(list)`, before the loop, count what still shows (the `pops` list): `lift.hp` = the HP pops x `L.stack`;
`lift.xp` and `lift.gold` = the XP and gold pops together x `L.stack` (they share the right column); `lift.item` = the item pops x
`L.item.stack`. Pass the kind's lift to `addNumber(kind, n, at, lift)` and `addItem(id, at, lift)`, which draw and keep the pop at
`dy = P.dy - lift` instead of `P.dy` (the gold's coin too). Nothing else changes.

Test: `node plans/v2-gains-stack/tests/step-912.mjs`

Reference:

```diff
--- a/systems/gains.js	2026-11-30 15:26:48.747475683 +0100
+++ systems/gains.js	2026-11-30 15:28:01.275596918 +0100
@@ -44,15 +44,16 @@
     }
   }
 
-  function addNumber(kind, n, at) {
+  function addNumber(kind, n, at, lift) {
     const P = L[kind];
     const text = fill(T[kind], {n});
-    const handle = engine.text.write(L.layer, at.x + P.dx, at.y + P.dy, text, {ink: ink(P.ink), right: !!P.right});
-    const pop = {kind, handle, img: null, t0: engine.clock.now(), dx: P.dx, dy: P.dy, right: !!P.right};
+    const dy = P.dy - lift;
+    const handle = engine.text.write(L.layer, at.x + P.dx, at.y + dy, text, {ink: ink(P.ink), right: !!P.right});
+    const pop = {kind, handle, img: null, t0: engine.clock.now(), dx: P.dx, dy, right: !!P.right};
     if (kind === 'gold' && P.icon) {
       pop.textDx = P.dx + P.icon_w + P.gap;
       handle.move(at.x + pop.textDx, at.y + P.dy);
-      loadIcon(P.icon).then((key) => { if (key && pops.includes(pop)) { pop.img = engine.draw.image(L.layer, key, at.x + P.dx, at.y + P.dy - 1); place(pop, anchor()); } });
+      loadIcon(P.icon).then((key) => { if (key && pops.includes(pop)) { pop.img = engine.draw.image(L.layer, key, at.x + P.dx, at.y + dy - 1); place(pop, anchor()); } });
     }
     pops.push(pop);
   }
@@ -64,13 +65,14 @@
     try { await engine.screen.loadImage(icon, url); return icon; } catch (e) { return null; }
   }
 
-  function addItem(id, at) {
+  function addItem(id, at, lift) {
     const item = engine.content.items[id];
     if (!item || typeof item.icon !== 'string') return;
     const P = L.item;
-    const pop = {kind: 'item', handle: null, img: null, t0: engine.clock.now(), dx: P.dx, dy: P.dy, right: false};
+    const dy = P.dy - lift;
+    const pop = {kind: 'item', handle: null, img: null, t0: engine.clock.now(), dx: P.dx, dy, right: false};
     pops.push(pop);
-    loadIcon(item.icon).then((key) => { if (key && pops.includes(pop)) { pop.img = engine.draw.image(L.layer, key, at.x + P.dx, at.y + P.dy); place(pop, anchor()); } });
+    loadIcon(item.icon).then((key) => { if (key && pops.includes(pop)) { pop.img = engine.draw.image(L.layer, key, at.x + P.dx, at.y + dy); place(pop, anchor()); } });
   }
 
   // where a pop stands now: slides in from the side over `slide` ms, holds, rises `rise_px` over its last 300 ms
@@ -88,15 +90,20 @@
   function show(list) {
     const at = anchor();
     if (!at || !Array.isArray(list)) return;
+    // step 912: what still shows from an earlier gain lifts this one, per column, so nothing is drawn on top of it: the left (HP)
+    // by L.stack a row; the right (XP, gold) by L.stack for each of its rows; the things over him by L.item.stack an icon
+    const live = (kinds) => pops.filter((p) => kinds.includes(p.kind)).length;
+    const lift = {hp: live(['hp']) * L.stack, xp: live(['xp', 'gold']) * L.stack, gold: live(['xp', 'gold']) * L.stack,
+      item: live(['item']) * L.item.stack};
     for (const g of list) {
       if (!g) continue;
       if (g.kind === 'hp' || g.kind === 'xp' || g.kind === 'gold') {
         if (!(g.n > 0)) continue;
-        addNumber(g.kind, g.n, at);
+        addNumber(g.kind, g.n, at, lift[g.kind]);
         if (g.kind === 'hp') addSpecks(L.specks.hp, at);
         if (g.kind === 'xp') addSpecks(L.specks.xp, at);
       } else if (g.kind === 'item') {
-        addItem(g.id, at);
+        addItem(g.id, at, lift.item);
       } else if (g.kind === 'magic') {
         for (const look of L.specks.magic) addSpecks(look, at);
       }
```
