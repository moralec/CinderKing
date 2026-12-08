# Step 965: hook.js: arenaStep and battle.arena

Change `hook.js` only.

**Why:** design action-battle, "Fixed steps, the frame loop and the tests": play-throughs, the auto-fight helper and the balance test
step an arena fight only through the hook, with keys per step, so their results never depend on the frame rate.

**What to do:**

1.  The `battle` getter adds `arena`, a copy of `engine.battle.view().arena`, only when that is set (an arena fight has opened);
    otherwise it returns the same four members as before (step 702 checks them exactly).
2.  `actions.arenaStep(n, keys)`: `{ok: false, why: 'no arena fight is open'}` when `engine.arena` is missing or not active; else
    `engine.arena.stepN(n, keys || {})` inside try: `{ok: true, events, arena: engine.arena.view()}`; a throw gives
    `{ok: false, why: <its message>}`. Comment it (what the keys do, what is refused).
3.  Add `battle.arena` and `actions.arenaStep` (step 965) to the header's list of members.

**Not changed:** every other member.

Test: `node plans/v2-arena-menu/tests/step-965.mjs`

Reference:

```diff
--- a/hook.js
+++ b/hook.js
@@ -2,6 +2,7 @@
 // part 2 (step 702): player, party, inventory, gold, battle, menuOpen, menuOptions,
 //   dialogueOpen, quests, start, places, flags, credits, blocked, actions.
 // set-ups (V2-TRIAGE): party[0].cls/stats/equipment, actions.setHp, actions.winBattle (systems/battle.js win()).
+// step 965: battle.arena, actions.arenaStep (design action-battle).
 
 /**
  * Install window.__game so the test suite can read engine state without
@@ -129,7 +130,11 @@
     get: function () {
       if (!engine.battle) return { active: false, log: [], lastRoll: null, result: null };
       var v = engine.battle.view();
-      return { active: v.active, log: v.log.slice(), lastRoll: v.lastRoll, result: v.result };
+      var out = { active: v.active, log: v.log.slice(), lastRoll: v.lastRoll, result: v.result };
+      // arena: a copy of the arena's view() once an arena fight has opened (design action-battle, step 965); absent before, so
+      // a game on the menu battle sees the same four members as before
+      if (v.arena) out.arena = JSON.parse(JSON.stringify(v.arena));
+      return out;
     },
     configurable: true,
   });
@@ -352,6 +357,20 @@
       return engine.battle.win() === true;
     },
 
+    // Step the open arena fight n steps (design action-battle, step 965): from the first call on, the frames no longer step it.
+    // keys {dx, dy, a, drink, run}: dx and dy (-1, 0, 1) hold for all n steps; a, drink (an item id from the bag) and run go to the
+    // first step only. Stops at the end of the fight. {ok: true, events, arena} or, when nothing was stepped, {ok: false, why}:
+    // no arena fight, the (i) help or the B menu open, drink or run when the rules allow no pause, not a draught in the bag.
+    arenaStep: function (n, keys) {
+      if (!engine.arena || !engine.arena.active()) return { ok: false, why: 'no arena fight is open' };
+      try {
+        var events = engine.arena.stepN(n, keys || {});
+        return { ok: true, events: events, arena: engine.arena.view() };
+      } catch (e) {
+        return { ok: false, why: e.message };
+      }
+    },
+
     // Set a flag.
     setFlag: function (flag) {
       setFlag(engine.state, flag);
```
