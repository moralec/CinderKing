# Step 990: messages after an action go by themselves

Change `systems/talk.js`, `pages/menu.js`, `main.js` and `systems/battle.js` only.

**The test's set-up (not to change):** it builds a stand-in engine from `plans/v2-talk-auto/tests/fakes.mjs` and reads the game's data
from CinderKing's folder (the build has no `data/`). Both are there and work; a failure is in the four files. Do not create `data/`
and do not write files under `plans/`.

**Why:** play notes 7 Dec #7, the author: messages after an action, like "Game saved", "should not wait for another A before they
disband". The game's data says how long they stay: `layouts.talk.game.auto_ms`.

**What to do:**

1. `systems/talk.js` `say(pages, who, mood, opts)`: `opts.auto`, a number of ms above 0, with `engine.clock` there: after each page is
   drawn, `engine.clock.after(auto)` turns the page if A (or B) has not turned it already (`turn` is still that page's resolver).
   A turns it at once as before. No number, or no clock: A only. A timer that fires after its page was turned does nothing.
2. `pages/menu.js`: "Game saved." passes `{ auto: layouts.talk.game.auto_ms }`; the failure passes nothing (it waits for A).
3. `main.js` (the `effect` step): the quest-added line passes the same auto; the other lines nothing.
4. `systems/battle.js`: the level-up line passes the same auto.

**Test:** `node plans/v2-talk-auto/tests/step-990.mjs`

## Reference diff

```diff
--- i/main.js
+++ w/main.js
@@ -76,8 +76,11 @@ export function buildHandlers(engine) {
     // what Rowan gains shows as pop-ups by him (card V2GP; the author, 30 Nov: "way too many text"), with the HUD moving at once
     if (engine.hud) await engine.hud.refresh();
     if (engine.gains && Array.isArray(r.gains) && r.gains.length) engine.gains.show(r.gains);
+    // the quest-added line goes by itself (layouts.talk.game.auto_ms; play notes 7 Dec #7); the other lines wait for A
+    const autoMs = ((engine.content.layouts.talk || {}).game || {}).auto_ms;
     for (const line of lines) {
-      await engine.talk.say([{ text: line }], null, null);
+      const added = r.questAdded && line === lines[lines.length - 1];
+      await engine.talk.say([{ text: line }], null, null, added ? { auto: autoMs } : {});
     }
   };
   // Rowan placed, walked or turned by a script (the night scene's bed and bedside) is where the game is: the state (a save, the
--- i/pages/menu.js
+++ w/pages/menu.js
@@ -329,7 +329,9 @@ export async function openSave(engine, args) {
   }
 
   // 4. Tell the result via the conversation box.
-  await engine.talk.say([{ text: ok ? texts.saved : texts.save.failed }], null, null);
+  // "Game saved." goes by itself (layouts.talk.game.auto_ms; play notes 7 Dec #7); the failure waits for A
+  const autoMs = ((engine.content.layouts.talk || {}).game || {}).auto_ms;
+  await engine.talk.say([{ text: ok ? texts.saved : texts.save.failed }], null, null, ok ? { auto: autoMs } : {});
 
   // 5. Close: pop the mode, show HUD if walk is back on top.
   engine.input.pop(mode);
--- i/systems/battle.js
+++ w/systems/battle.js
@@ -496,7 +496,9 @@ export function createBattle(engine) {
     winNow = null;
     if (shown && engine.fx && engine.fx.isBlack()) await engine.fx.fade('in');
     const r = await finish(engine, result, shown ? null : end.gains);
-    if (end.levels > 0) await engine.talk.say([content.texts.level_up.replace('{level}', String(engine.state.hero.level))]);
+    // the level-up line goes by itself (layouts.talk.game.auto_ms; play notes 7 Dec #7)
+    if (end.levels > 0) await engine.talk.say([content.texts.level_up.replace('{level}', String(engine.state.hero.level))], null, null,
+      { auto: ((content.layouts.talk || {}).game || {}).auto_ms });
     return r;
   }
 
--- i/systems/talk.js
+++ w/systems/talk.js
@@ -230,7 +230,9 @@ export function createTalk(engine) {
   }
 
   /** Show a list of pages. Resolves true when every page is turned with A (or pages is empty).
-      With opts.skip true, a B press on a drawn page closes the box and resolves false. */
+      With opts.skip true, a B press on a drawn page closes the box and resolves false.
+      With opts.auto a number of ms (a message after an action: "Game saved."; play notes 7 Dec #7), each drawn page also turns by
+      itself once that long has passed on the game's clock; A still turns it at once. No number, or no clock: A only. */
   async function say(pages, who, mood, opts = {}) {
     claim();
     // A string here would be shown one letter a page.
@@ -238,6 +240,7 @@ export function createTalk(engine) {
     if (pages.length === 0) return true;
 
     const skip = !!opts.skip;
+    const auto = typeof opts.auto === 'number' && opts.auto > 0 && engine.clock ? opts.auto : null;
     const help = opts.help || null;
     if (help) for (const r of help) if (String(r).length > layout.help.cols) throw new Error('help row too long: "' + r + '"');
 
@@ -275,7 +278,11 @@ export function createTalk(engine) {
       for (const page of pages) {
         if (left) throw new Error('left');
         await drawPage(page, who, mood, [], help);
-        await new Promise((resolve) => { turn = resolve; });
+        await new Promise((resolve) => {
+          turn = resolve;
+          // the page turns by itself after `auto` ms unless A (or B) turned it first
+          if (auto != null) engine.clock.after(auto).then(() => { if (turn === resolve) { turn = null; resolve(); } });
+        });
         destroyAll();
       }
       resolveFn(true);
```
