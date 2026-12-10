# Step 988: view() names `help` again

Change `systems/arena.js` only.

**The test's set-up (not to change):** it runs step-963 and step-980 from the game's card folder when `plans/` lacks them. Both are there and work; a failure is in `systems/arena.js`. Do not write files under `plans/`.

**Why:** card V2AB (step 980) rewrote the `return` of `view()` to add `bar`, and left out `help: helping`. The older test
plans/v2-arena-menu/tests/step-963.mjs reads `view().help` and now fails ("the next arena fight: no help").

**What to do:** in `view()`, put `help: helping,` back after `menu: !!menu,` in the returned object. Nothing else.

**Test:** `node plans/v2-arena-bar-fix/tests/step-988.mjs` (runs step-963 and step-980; both must pass)

## Reference diff

```diff
--- a/systems/arena.js
+++ b/systems/arena.js
@@
-    return { steps: a.steps, hold: a.hold, over: a.over, canPause: canPause(a), boss: a.boss, menu: !!menu,
+    return { steps: a.steps, hold: a.hold, over: a.over, canPause: canPause(a), boss: a.boss, menu: !!menu, help: helping,
       bar: menu && menu.bar ? { index: menu.bar.index, ids: [...menu.bar.ids] } : null,
```
