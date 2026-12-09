# Step 993: the help line on the talk that gives a quest

Change `systems/converse.js` only.

**The test's set-up (not to change):** it opens CinderKing's own folder as the game over this build's engine, and reads V2M1's helper
from the card folder when `plans/v2-map-m1` is absent (the build has no `data/`). Both are there and work; a failure is in
`systems/converse.js`. Do not create `data/` and do not write files under `plans/`.

**Why:** play notes #5: a person asking for help says so ("Rowan, help me!") instead of their greeting.

**What to do:** `greet(engine, who)` takes the talk as a third argument, `greet(engine, who, t)`, and `talkTo` passes it (`greet(engine,
who, t)`). In `greet`, the line is the person's `help` (from `engine.content.pack.spoken[who]`) when they have one and `t.do` has a step
with `quest` and `to === "advance"` whose quest is not yet given: `engine.state.quests[id]` missing, or `stage === 0` and not `done`.
Otherwise hello or again exactly as now. The person still counts as greeted on this visit after a help line. Nothing else changes.

**Test:** `node plans/v2-help-line/tests/step-993.mjs`

## Reference diff

```diff
--- i/systems/converse.js
+++ w/systems/converse.js
@@ -25,14 +25,18 @@
 /**
  * The person's spoken greeting, or their short line if they have greeted on this visit (docs/designs/narration, approved 3 Dec:
  * "It uses it every time we interact" and "a secondary shorter stub per character"). Heard, not shown; not waited for.
+ * Their help line instead, when they have one and the talk `t` gives a quest not yet given (play notes #5, 9 Dec).
  */
-export function greet(engine, who) {
+export function greet(engine, who, t) {
   const d = engine.content.pack.spoken && engine.content.pack.spoken[who];
   const person = d && engine.content.cast && engine.content.cast.people && engine.content.cast.people[who];
   if (!person || !engine.audio || !engine.audio.voiceFor) return;
   let g = _greeted.get(engine);
   if (!g || g.visit !== engine.visit) { g = { visit: engine.visit, who: new Set() }; _greeted.set(engine, g); }
-  const id = engine.audio.voiceFor(person.voice, g.who.has(who) ? d.again : d.hello);
+  const quests = engine.state.quests || {};
+  const asks = Boolean(d.help) && Boolean(t) && (t.do || []).some((s) => s && s.quest && s.to === 'advance' &&
+    (!quests[s.quest] || (!quests[s.quest].done && quests[s.quest].stage === 0)));
+  const id = engine.audio.voiceFor(person.voice, asks ? d.help : g.who.has(who) ? d.again : d.hello);
   g.who.add(who);
   if (id) engine.audio.voice(id);
 }
@@ -56,7 +60,7 @@
   const t = talkFor(pack, who, state);
   if (!t) return;
   first('person', who);
-  greet(engine, who);
+  greet(engine, who, t);
   // 3. Plain lines (turn: true): one page per press
   if (t.turn) {
     const { page, mood, next } = lineFor(t, turn(state, who));
```
