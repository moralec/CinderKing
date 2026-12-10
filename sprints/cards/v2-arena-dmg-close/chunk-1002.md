# Step 1002: the damage numbers go with the fight

Change `systems/arena.js` only. Cards V2DN and V2DB are in.

**The test's set-up (not to change):** node only, on the arena cards' stage (plans/v2-arena-words/tests/_stage.mjs: the fake text
records each text and whether it is gone). It opens a fight with `layouts.arena.dmg` (a long life, 5 s), steps until someone is
hurt, checks the "-N" shows (the number and its four edges), calls `close()`, and checks no "-N" is left; then a second fight.

**Why:** the suite after V2DB (ui.defeat.price, story.play.P): a damage number still showing when the fight ended stayed on the
screen over the map ("-4" five times: the number and its four edges). `close()` clears the floating numbers (`floats`) but not
the panels' damage numbers (`drops`).

**What to do** (the reference diff is the whole answer): in `close()`, after the floats, destroy every part of every drop and
empty `drops`.

## Reference diff

```diff
--- i/systems/arena.js
+++ w/systems/arena.js
@@ -872,6 +872,8 @@
     prize = [];
     for (const f of floats) f.handle.destroy();
     floats = [];
+    for (const d of drops) d.parts.forEach((q) => q.h.destroy());   // the damage numbers at the panels go with the fight
+    drops = [];
     if (h.chipHero) h.chipHero.destroy();
     if (h.chipFoe) h.chipFoe.destroy();
     if (h.flashHero) h.flashHero.destroy();
```
