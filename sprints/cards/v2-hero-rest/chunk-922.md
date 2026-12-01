# Step 922: pages/gear.js: the hero at layouts.gear.hero

Change `pages/gear.js` only, on top of step 921.

**Why:** the Gear page read the hero's place from `layouts.gear.rowan` and `layouts.gear.rowan_scale`. Both games' data already have `gear.hero` and `gear.hero_scale` (same values); Claude takes the old keys out after this card.

**What to do:** in `drawMan()`, `sprite(engine, L.rowan, sheet, C.cast.frame.stand.down, L.rowan_scale)` becomes
`sprite(engine, L.hero, sheet, C.cast.frame.stand.down, L.hero_scale)`. Nothing else changes.

Test: `node plans/v2-hero-rest/tests/step-922.mjs`

Reference:

```diff
--- a/pages/gear.js
+++ b/pages/gear.js
@@ -76,12 +76,12 @@
     if (on) ring(x, y, L.slot, L.slot);
   }
 
-  // Rowan at 2x in the middle, in the sheet his clothes give (drawn again after a change)
+  // The hero at 2x in the middle, in the sheet his clothes give (drawn again after a change; step 922: layouts.gear.hero)
   function drawMan() {
     man.destroy(); man = group(); g.add(man);
     const id = ++manId;
     const sheet = C.cast.hero.sheets[outfit(S.hero, items, C.cast)];
-    sprite(engine, L.rowan, sheet, C.cast.frame.stand.down, L.rowan_scale)
+    sprite(engine, L.hero, sheet, C.cast.frame.stand.down, L.hero_scale)
       .then((h) => { if (id === manId && !shut) man.add(h); else h.destroy(); }).catch(() => {});
   }
```
