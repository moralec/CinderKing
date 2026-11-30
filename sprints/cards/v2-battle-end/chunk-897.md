# Step 897: systems/battle.js, the command menu taken down at the end of the fight

Change `systems/battle.js` only. Change nothing else.

**Why:** the author, 30 Nov: "After an enemy is beaten the attack, run etc options should disappear." Today, once the fight is over
(`f.over` is 'won', 'fled' or 'lost'), the log shows the end lines but the command panel (`layouts.battle.menu.panel`) and its rows
Attack / Item / Run with the cursor stay drawn until A closes the screen.

**What to do:**
1. A new closure variable beside `menuList`: `let menuPanel = null;`.
2. Where the command menu is built, keep the panel's handle: `menuPanel = groupHandle.add(engine.pages.parts.panel(...))`
   (`group().add` returns the handle it was given).
3. In `turn()`, inside `if (f.over) { ... }`, after `lines.push(...resultLines());`: `menuList.destroy(); menuPanel.destroy();`.
   Every end of a fight goes through `turn()` (Attack, Item, Run, and the test hook's `winNow`), so this covers won, fled and lost.

Nothing else changes: the keys after the end (only A, which calls `close()`), the log, the spoils, `close()` itself. `close()` still
destroys the whole group; destroying a handle twice is safe (the drawing and text layers return at once on a dead part). The next
fight builds a new panel and list as today.

Rules: named exports only; no Phaser, window or document in systems/battle.js beyond what is there.

Test: `node plans/v2-battle-end/tests/step-897.mjs`

Reference:

```diff
--- a/systems/battle.js
+++ b/systems/battle.js
@@ -67,6 +67,7 @@
   let logLabels = null;
   let groupHandle = null;
   let menuList = null;
+  let menuPanel = null;  // the command menu's panel: taken down with menuList when the fight is over
   let listOpen = false;
   let listHandle = null;
   let potions = [];
@@ -195,7 +196,7 @@
     groupHandle.add(heroHPLabel);
 
     // --- The command menu ---
-    groupHandle.add(engine.pages.parts.panel(engine, menuLayout.panel, { style: layouts.parts.card }));
+    menuPanel = groupHandle.add(engine.pages.parts.panel(engine, menuLayout.panel, { style: layouts.parts.card }));
     menuList = engine.pages.parts.list(
       engine,
       menuLayout.list,
@@ -282,6 +283,10 @@
       if (f.over) {
         resultValue = f.over;
         lines.push(...resultLines());
+        // The fight is over: the command menu (panel and Attack / Item / Run) is taken down while the end lines show; only A,
+        // which closes the screen, is left. close() destroys the group after, which is safe on handles already destroyed.
+        menuList.destroy();
+        menuPanel.destroy();
       }
       // Every line goes to view().log; the rows show the last of this turn's.
       toldLines.push(...lines);
```
