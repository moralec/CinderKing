# Step 915: systems/walk.js, XP for a first talk and a first look

Change `systems/walk.js` only.

**Why:** the author wants experience "after every fight, interaction"; the approved pop-ups mock-up (30 Nov) has "a first look or
a first talk gives a small gold +5 XP". The amounts are data: `game.json` `xp_first: {person, thing}`.

**What to do:**
1. Above `afterScript`, keep `firstPending` (null, or `{kind, id}`) and an async `firstXp()`: take `firstPending` and clear it;
   read `xp_first[kind]` from `engine.content.game` (missing or not above 0: nothing); keep a list `state.seen.firsts` (make
   `state.seen` / `seen.firsts` if missing); if `kind + ':' + id` is not in it, add it and run `[{give: [], xp: per}]` through
   `engine.runner.run` (the effect shows the +XP pop-up).
2. `afterScript` calls `await firstXp()` first, so the pop-up comes after the words.
3. On A: after `talkFor` finds a talk, `firstPending = {kind: 'person', id: who}`; after `entryFor` finds an entry,
   `firstPending = {kind: 'thing', id: thing.id}`.

Test: `node plans/v2-first-xp/tests/step-915.mjs`

Reference:

```diff
--- a/systems/walk.js	2026-11-30 16:01:20.336153926 +0100
+++ b/systems/walk.js	2026-11-30 16:03:50.099282779 +0100
@@ -101,7 +101,25 @@
   // (the map a script travelled to) run now; places, things, blocks and light are worked out again; the HUD shows what a give or a
   // take changed (a talk can hand over gold or XP as well as a thing); and a script that travelled leaves the screen black (enter
   // does not fade in while a script runs), so it fades in here when it ends, as DESIGN 4.3 says ("or ends").
+  // step 915: the first time Rowan talks to a person or looks at a thing he gains a little XP, once each (game.json xp_first:
+  // {person, thing}; none: no XP). The talk or look names it; afterScript gives it, so the pop-up comes after the words.
+  let firstPending = null;
+  const firstXp = async () => {
+    const f = firstPending;
+    firstPending = null;
+    if (!f) return;
+    const per = ((engine.content.game || {}).xp_first || {})[f.kind];
+    if (!(per > 0)) return;
+    const seen = engine.state.seen || (engine.state.seen = { covers: [], lines: {} });
+    const firsts = seen.firsts || (seen.firsts = []);
+    const key = f.kind + ':' + f.id;
+    if (firsts.includes(key)) return;
+    firsts.push(key);
+    await engine.runner.run([{ give: [], xp: per }]);
+  };
+
   const afterScript = async () => {
+    await firstXp();
     if (engine.triggers && !engine.runner.running() && engine.triggers.waiting() > 0) {
       await engine.triggers.drain();
     }
@@ -261,6 +279,7 @@
           // 2. Their first true talk
           const t = talkFor(pack, who, state);
           if (!t) return;
+          firstPending = { kind: 'person', id: who };
           // 3. Plain lines (turn: true): one page per press
           if (t.turn) {
             const { page, mood, next } = lineFor(t, turn(state, who));
@@ -331,6 +350,7 @@
         if (!thing) return;
         const e = entryFor(thing, engine.state, engine.content.pack.quests);
         if (!e) return;
+        firstPending = { kind: 'thing', id: thing.id };
         // Build one script from the entry.
         const script = [];
         if (e.choice) {
```
