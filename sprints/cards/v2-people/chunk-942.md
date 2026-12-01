# Step 942: systems/converse.js (new): the talk with a person, moved out of the walk, and a place's face

Create `systems/converse.js`. No other file changes (the walk calls it from step 944).

**Why:** design behaviour-pieces D5 (approved 1 Dec). The whole talk with a person is 75 lines inside the walk's A handler
(`systems/walk.js`, from "A on a person: run their talk", lines 272-347 today, to the `return` after the last `afterScript`). It moves,
unchanged, to its own file, as `talkTo(engine, who, {afterScript, first})`, with one addition: a place entry with `face: "keep"` does
not turn to the hero (Solarus's NPC subtype 0, a thing that does not turn; `"hero"`, the default, is subtype 1, a person who turns,
solarus.md:258). The name keeps it apart from `systems/talk.js`, which is the talk box.
`afterScript` is the walk's own function, called exactly where the moved code calls it today; `first(kind, id)` replaces the walk's
`firstPending = { kind: 'person', id: who }` (step 915: the walk gives the first talk's XP in `afterScript`).

**What to do:**

1.  The file starts with a comment: what it is (step 942, design behaviour-pieces D5), that the code is the walk's A handler's talk
    moved unchanged, plus `face` (Solarus's NPC subtype), that it is not `systems/talk.js`, and what `afterScript` and `first` are.
2.  Imports: `placesOn, talkFor, lineFor, repliesFor` from `../core/story.js`; `turn, setTurn, markAsked` from `../core/state.js`.
3.  `export function faceOf(engine, who)`: with no current map, `'hero'`; else the entry of `placesOn(engine.content.pack,
    map.id, engine.state)` for `who`, its `face` when it has one, else `'hero'`.
4.  `export async function talkTo(engine, who, { afterScript, first })`: the moved code, with these changes only:
    -   the hero's id is `engine.content.cast.hero.id`, read once at the top (the walk's `heroId()`);
    -   step 1 turns the person (`engine.actors.face(who, opposite)`) only when `faceOf(engine, who) !== 'keep'`;
    -   `firstPending = { kind: 'person', id: who };` becomes `first('person', who);`
    -   each `return` stays a `return` (the function ends where the A handler's talk returned).
5.  Named exports only; no drawing, no `window`.

**Not changed:** every other file; the talk's order of calls (`talk.say`, `talk.choose`, `runner.run`, `afterScript`), its moods,
its `skip`, `once`, `then` and `leave` rules, and when the first talk is named. The recorded calls of every talk of CinderKing's
Prologue and of the sample game (the step test) prove it.

Test: `node plans/v2-people/tests/step-940.mjs && node plans/v2-people/tests/step-941.mjs && node plans/v2-people/tests/step-942.mjs`

Reference:

```diff
--- /dev/null
+++ b/systems/converse.js
@@ -0,0 +1,105 @@
+/** systems/converse.js – a talk with a person, after A on them (step 942, design behaviour-pieces D5). */
+
+// The talk flow of the walk's A handler, moved here unchanged (it was systems/walk.js's, steps 540-915), plus the person's `face`:
+// a place entry may say `face: "keep"`, and that person does not turn to the hero (Solarus's NPC subtype 0, solarus.md:258; `"hero"`,
+// the default when the entry says nothing, is subtype 1, who turns). Not systems/talk.js, which is the talk box.
+// talkTo(engine, who, {afterScript, first}): `afterScript` is the walk's own (run after each script and at the end, where the walk ran
+// it); `first(kind, id)` names the first talk to the walk, which gives its XP in afterScript (step 915).
+
+import { placesOn, talkFor, lineFor, repliesFor } from '../core/story.js';
+import { turn, setTurn, markAsked } from '../core/state.js';
+
+/**
+ * How the person stands when spoken to: their place entry's `face` on the current map, else `"hero"`.
+ * @returns {'hero'|'keep'}
+ */
+export function faceOf(engine, who) {
+  const map = engine.map && engine.map.current();
+  if (!map) return 'hero';
+  const entry = placesOn(engine.content.pack, map.id, engine.state).find((p) => p.who === who);
+  return entry && entry.face ? entry.face : 'hero';
+}
+
+/**
+ * Talk to a person: they turn to the hero (unless their place says `face: "keep"`), then their first true talk runs.
+ * @param {object} engine – content, state, actors, talk, runner, map
+ * @param {string} who – the person's id
+ * @param {{afterScript: () => Promise<void>, first: (kind: string, id: string) => void}} hooks
+ * @returns {Promise<void>}
+ */
+export async function talkTo(engine, who, { afterScript, first }) {
+  const heroId = engine.content.cast.hero.id;
+  const pack = engine.content.pack;
+  const state = engine.state;
+  // 1. Turn to face the hero (opposite of his facing), unless the place keeps their facing
+  const hero = engine.actors.where(heroId);
+  const opposite = { up: 'down', down: 'up', left: 'right', right: 'left' }[hero.facing];
+  if (faceOf(engine, who) !== 'keep') engine.actors.face(who, opposite);
+  // 2. Their first true talk
+  const t = talkFor(pack, who, state);
+  if (!t) return;
+  first('person', who);
+  // 3. Plain lines (turn: true): one page per press
+  if (t.turn) {
+    const { page, mood, next } = lineFor(t, turn(state, who));
+    setTurn(state, who, next);
+    await engine.runner.run([{ say: [page], who, mood }]);
+    await afterScript();
+    return;
+  }
+  // 4. No replies: greeting + do
+  if (!t.replies || t.replies.length === 0) {
+    const script = [{ say: t.greet, who, mood: t.mood ?? null }];
+    if (t.do) { script.push(...t.do); }
+    await engine.runner.run(script);
+    await afterScript();
+    return;
+  }
+  // 5. Replies: loop until leave or no shown replies
+  let pages = t.greet;
+  let mood = t.mood ?? null;
+  while (true) {
+    const shown = repliesFor(t, state, pack.quests);
+    if (shown.length === 0) {
+      await engine.talk.say(pages, who, mood);
+      break;
+    }
+    if (pages.length > 1) {
+      await engine.talk.say(pages.slice(0, -1), who, mood);
+    }
+    const ask = pages.length > 0 ? pages[pages.length - 1] : null;
+    const i = await engine.talk.choose(ask, shown.map((r) => r.say), who, mood);
+    const r = shown[i];
+    // Mark the reply asked if it has an id and once or then (step 823).
+    if (typeof r.id === 'string' && (r.once || r.then)) {
+      markAsked(state, r.id);
+    }
+    if (r.leave || r.do) {
+      let sayResult;
+      if (r.pages && r.pages.length > 0) {
+        sayResult = r.skip
+          ? await engine.talk.say(r.pages, who, r.mood ?? null, {skip: true})
+          : await engine.talk.say(r.pages, who, r.mood ?? null);
+      }
+      if (r.skip && sayResult === false) {
+        break;
+      }
+      if (r.do) {
+        await engine.runner.run(r.do);
+        await afterScript();
+      }
+      if (r.leave) break;
+      pages = [t.greet[t.greet.length - 1]];
+      mood = t.mood ?? null;
+    } else {
+      if (r.pages && r.pages.length > 0) {
+        pages = r.pages;
+        mood = r.mood ?? null;
+      } else {
+        pages = [t.greet[t.greet.length - 1]];
+        mood = t.mood ?? null;
+      }
+    }
+  }
+  await afterScript();
+}
```
