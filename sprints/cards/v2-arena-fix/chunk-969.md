# Step 969: systems/arena.js: nothing steps while the fight opens; the panels' words in their own ink

Change `systems/arena.js` only.

**Why:** (1) and (2) found on the first arena build of CinderKing (7 Dec, in a browser). (1) `open()` waits for the fight's pictures to load,
and on a real screen that takes several frames; meanwhile main.js calls `update()` every frame, the rules step, and `draw()`
reads Rowan's sprite before it is made: a TypeError on every frame, and the screen never draws. The step tests' stand-in screen
loads at once, so they never saw it. (2) The HP panels' words were written in the pages' ink (`layouts.parts.ink`), which is
made for the pages' light panels and is the same dark green as the arena's panels, so the words could not be seen.

**What to do:**

1.  `update(ms)` does nothing until `open()` has pushed the fight's mode (`h.mode`, the last thing `open()` makes before the
    (i) help): add `!h.mode` to its first check.
2.  `stepN(n, keys)` throws `the arena fight is still opening` when a fight is open but `h.mode` is not set yet (after the
    "no arena fight is open" check).
3.  The panels' three labels (Rowan's name, his HP numbers, the foe's name) pass `ink: L.inks.text` to `parts.label`; with no
    `inks.text` in the layout, `parts.label` keeps its own default, as before.
4.  In `draw()`, remove the line `if (frames && foeFlip() !== h.foe.flipped) h.foe.flip(foeFlip());` (added with V2ST beyond its
    reference): the line above it already mirrors a foe whose frames give `faces`, `flipped` is never set on a handle so it
    called `flip` on every frame, and it broke step 961 (V2AS's stand-in draw has no `flip`).

**Not changed:** every other file.

Test: `node plans/v2-arena-fix/tests/step-969.mjs`

Reference:

```diff
--- a/systems/arena.js
+++ b/systems/arena.js
@@ -122,12 +122,13 @@
     const PN = L.panels || {};
     if (PN.hero) {
       h.heroPanel = parts.panel(engine, PN.hero.panel, { layer });
-      h.heroName = parts.label(engine, PN.hero.name, cast.hero.name, { layer });
-      h.heroHp = parts.label(engine, PN.hero.hp, `${a.hero.hp}/${a.hero.maxHp}`, { layer, right: true });
+      // the panels' words in layouts.arena.inks.text (the pages' own ink is made for their light panels)
+      h.heroName = parts.label(engine, PN.hero.name, cast.hero.name, { layer, ink: L.inks.text });
+      h.heroHp = parts.label(engine, PN.hero.hp, `${a.hero.hp}/${a.hero.maxHp}`, { layer, right: true, ink: L.inks.text });
     }
     if (PN.foe) {
       h.foePanel = parts.panel(engine, PN.foe.panel, { layer });
-      h.foeName = parts.label(engine, PN.foe.name, foeName, { layer });
+      h.foeName = parts.label(engine, PN.foe.name, foeName, { layer, ink: L.inks.text });
     }
     h.heroBar = parts.bar(engine, L.bars.hero, a.hero.hp, a.hero.maxHp, L.inks.hp, { layer });
     h.foeBar = parts.bar(engine, L.bars.foe, a.foe.hp, a.foe.maxHp, L.inks.hp, { layer });
@@ -209,7 +210,8 @@
   }
 
   function update(ms) {
-    if (!a || a.over || manual || helping || menu) return;
+    // nothing steps until open() has drawn the fight (h.mode is pushed last): its pictures load over several frames
+    if (!a || !h.mode || a.over || manual || helping || menu) return;
     if (!Number.isFinite(ms) || ms < 0) throw new Error('bad frame time: ' + JSON.stringify(ms));
     units += Math.round(ms * 60000);
     for (let n = 0; n < MAX_STEPS && units >= STEP_UNITS && !a.over; n++) {
@@ -225,6 +227,7 @@
    *  everything throws while the (i) help or the B menu is open. The events of every step, in order. */
   function stepN(n, keys) {
     if (!a) throw new Error('no arena fight is open');
+    if (!h.mode) throw new Error('the arena fight is still opening');
     if (!Number.isInteger(n) || n < 1) throw new Error('bad step count: ' + JSON.stringify(n));
     if (helping) throw new Error('the (i) help is open');
     if (menu) throw new Error('the B menu is open');
@@ -334,7 +337,6 @@
         const looks = engine.looks || { int: (n) => Math.floor(Math.random() * n) };
         die.face.set(String(looks.int(20) + 1));
       } else { die.face.set(String(die.e.d20)); die.label.set(die.text); }
-      if (frames && foeFlip() !== h.foe.flipped) h.foe.flip(foeFlip());
     }
     // floating numbers rise and go
     for (const f of floats) {
```
