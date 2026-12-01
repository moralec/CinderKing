# Step 944: systems/walk.js: the places through engine.people; A on a person settles, then talkTo

Change `systems/walk.js` only: its imports, `refresh` (its first line and step 2), the `refresh` call in `enter`, and the person
branch of the A handler.

**Why:** design behaviour-pieces D5 and D7 (approved 1 Dec). From step 943 `systems/people.js` decides who is put where (a place is a
spawn point: a wanderer keeps its live cell), and from step 942 `systems/converse.js` holds the talk. The walk hands them the work:
`refresh` gives the places to `engine.people.apply`, saying when the map was just entered; A on a person first waits for a wanderer's
step in progress to end (`engine.people.settle`), then calls `talkTo`. **A test's stand-in engine has no `engine.people`** (review r17
and r21, card V2WB's walk fixture, card V2DU's `_ways.mjs`): there the walk puts everyone through `actors.setPlaces` and talks at once,
as before, the same way step 916 kept a stand-in map without `setPatches` walking.
This card's diff is made on the tree **after card V2DU's step 939** (`systems/walk.js` asks `core/passage.js` for doors, exits and
blocks); the line numbers below are those.

**What to do:**

1.  The import from `../core/story.js` loses `talkFor`, `lineFor` and `repliesFor`; the import from `../core/state.js` keeps only
    `setAt, markUsed`. Add, after the import from `./reach.js`: `import { talkTo } from './converse.js';`.
2.  `refresh` takes `entering = false`; its comment says that `entering` (step 944) means the map was just entered, so `engine.people`
    puts every wanderer back on its spot (design behaviour-pieces D7).
3.  `refresh`, step 2: build the list of `{who, x, y, facing, pose}` as today (`list`). With `engine.people`:
    `await engine.people.apply(places.map((p, i) => (p.walk ? { ...list[i], walk: p.walk } : list[i])), entering === true);` else
    `await engine.actors.setPlaces(list);`. Its comment says both.
4.  `enter`: `await refresh(true);` (its comment: entering, wanderers back on their spots). The second `refresh()` (after the enter
    trigger drained) stays without the argument.
5.  The A handler, `if (o.kind === 'person') { ... }`: its whole body (the talk, lines 272-347) becomes
    `if (engine.people) await engine.people.settle(o.id);` then
    `await talkTo(engine, o.id, { afterScript, first: (kind, id) => { firstPending = { kind, id }; } });` and `return;`, with a
    comment naming step 944, `systems/converse.js` and design behaviour-pieces D5.

**Not changed:** `afterScript`, `firstXp` and `firstPending` (the walk still gives the first talk's XP); `enter` but its `refresh`
argument; the press paths for doors, exits, blocks, counters, things, the menu, running and encounters; the order of `refresh`'s steps.
On CinderKing, whose places say neither `face` nor `walk`, every place is put as before on every refresh and every talk makes the same
calls.

**Tested here, and by the pipeline:** the step test checks the walk on its own stand-ins (this folder's `tests/_people.mjs`): with
`engine.people`, the places go through `apply` and A on a wanderer mid-step talks only after the step ends; without it, the places go
through `actors.setPlaces` and the talk is at once. The runner's build folder holds only this card's `plans/`, so the walk's older
tests, review r17 (`r17-walk-feel`) and r21 (`r21-walk-after-script`) and card V2WB's step 540, are not run by the step test: they
need other cards' fixtures. `sprints/v2pipe.sh` runs them after landing, with every landed card's tests and the review tests (they pass
in the laid-out run before and after this card).

Test: `node plans/v2-people/tests/step-940.mjs && node plans/v2-people/tests/step-941.mjs && node plans/v2-people/tests/step-942.mjs && node plans/v2-people/tests/step-943.mjs && node plans/v2-people/tests/step-944.mjs`

Reference:

```diff
--- a/systems/walk.js
+++ b/systems/walk.js
@@ -1,12 +1,13 @@
 /** systems/walk.js – the walking mode (step 540: enter, refresh, busy, mode). */
 
-import { placesOn, thingsOn, patchesOn, lightFor, entryFor, talkFor, lineFor, repliesFor, encounterFor } from '../core/story.js';
+import { placesOn, thingsOn, patchesOn, lightFor, entryFor, encounterFor } from '../core/story.js';
 import { derive } from '../core/hero.js';
 import { doorAt, exitAt, zonesAt, counterAt } from '../core/tiled.js';
 import { resolve } from '../core/content.js';
 import { shutBy, closedOn, exitTo } from '../core/passage.js';
 import { reachTarget, facingToward } from './reach.js';
-import { setAt, markUsed, turn, setTurn, markAsked } from '../core/state.js';
+import { talkTo } from './converse.js';
+import { setAt, markUsed } from '../core/state.js';
 
 // Whether a door, an exit or a block lets the hero through, and what is said when it does not, is core/passage.js's (step 939, design
 // door-conditions D3): the story's locks and gates first (a closed gate's `do`, else its line, said by its `who`), then the map
@@ -54,8 +55,9 @@
     }
   };
 
-  // Refresh function defined outside the return object so `enter` can call it.
-  const refresh = async () => {
+  // Refresh function defined outside the return object so `enter` can call it. `entering` (step 944): the map was just entered, so
+  // engine.people puts every wanderer back on their spot (design behaviour-pieces D7).
+  const refresh = async (entering = false) => {
     const pack = engine.content.pack;
     const state = engine.state;
     const map = engine.map.current();
@@ -67,14 +69,19 @@
     // (step 916) only where the map has patches: a test's stand-in map without setPatches walks on as before
     if (typeof engine.map.setPatches === 'function') await engine.map.setPatches(patchesOn(pack, map.id, state));
 
-    // 2. Place people from the story.
+    // 2. Place people from the story. With engine.people (step 944, design behaviour-pieces D7) a place is a spawn point: standing
+    // people are put as before, a wanderer keeps their live cell (systems/people.js). A test's stand-in engine without it puts
+    // everyone through actors.setPlaces, as before.
     const places = placesOn(pack, map.id, state);
-    await engine.actors.setPlaces(
-      places.map(({ who, spot, facing, pose }) => {
-        const cell = resolve(engine.content, map.id + '#' + spot);
-        return { who, x: cell.x, y: cell.y, facing, pose };
-      })
-    );
+    const list = places.map(({ who, spot, facing, pose }) => {
+      const cell = resolve(engine.content, map.id + '#' + spot);
+      return { who, x: cell.x, y: cell.y, facing, pose };
+    });
+    if (engine.people) {
+      await engine.people.apply(places.map((p, i) => (p.walk ? { ...list[i], walk: p.walk } : list[i])), entering === true);
+    } else {
+      await engine.actors.setPlaces(list);
+    }
 
     // 3. Place things from the story.
     const things = thingsOn(pack, map.id, state);
@@ -163,8 +170,8 @@
         p = resolve(engine.content, ref);
       }
 
-      // Refresh: set blocks, places, things, light.
-      await refresh();
+      // Refresh: set blocks, places, things, light (entering: wanderers back on their spots, step 944).
+      await refresh(true);
 
       // Put the hero on the map.
       await engine.actors.put(heroId(), p.x, p.y, p.facing);
@@ -269,81 +276,11 @@
         }
         if (!o) return;
         if (o.kind === 'person') {
-          // A on a person: run their talk
-          const who = o.id;
-          const pack = engine.content.pack;
-          const state = engine.state;
-          // 1. Turn to face the hero (opposite of his facing)
-          const hero = engine.actors.where(heroId());
-          const opposite = { up: 'down', down: 'up', left: 'right', right: 'left' }[hero.facing];
-          engine.actors.face(who, opposite);
-          // 2. Their first true talk
-          const t = talkFor(pack, who, state);
-          if (!t) return;
-          firstPending = { kind: 'person', id: who };
-          // 3. Plain lines (turn: true): one page per press
-          if (t.turn) {
-            const { page, mood, next } = lineFor(t, turn(state, who));
-            setTurn(state, who, next);
-            await engine.runner.run([{ say: [page], who, mood }]);
-            await afterScript();
-            return;
-          }
-          // 4. No replies: greeting + do
-          if (!t.replies || t.replies.length === 0) {
-            const script = [{ say: t.greet, who, mood: t.mood ?? null }];
-            if (t.do) { script.push(...t.do); }
-            await engine.runner.run(script);
-            await afterScript();
-            return;
-          }
-          // 5. Replies: loop until leave or no shown replies
-          let pages = t.greet;
-          let mood = t.mood ?? null;
-          while (true) {
-            const shown = repliesFor(t, state, pack.quests);
-            if (shown.length === 0) {
-              await engine.talk.say(pages, who, mood);
-              break;
-            }
-            if (pages.length > 1) {
-              await engine.talk.say(pages.slice(0, -1), who, mood);
-            }
-            const ask = pages.length > 0 ? pages[pages.length - 1] : null;
-            const i = await engine.talk.choose(ask, shown.map((r) => r.say), who, mood);
-            const r = shown[i];
-            // Mark the reply asked if it has an id and once or then (step 823).
-            if (typeof r.id === 'string' && (r.once || r.then)) {
-              markAsked(state, r.id);
-            }
-            if (r.leave || r.do) {
-              let sayResult;
-              if (r.pages && r.pages.length > 0) {
-                sayResult = r.skip
-                  ? await engine.talk.say(r.pages, who, r.mood ?? null, {skip: true})
-                  : await engine.talk.say(r.pages, who, r.mood ?? null);
-              }
-              if (r.skip && sayResult === false) {
-                break;
-              }
-              if (r.do) {
-                await engine.runner.run(r.do);
-                await afterScript();
-              }
-              if (r.leave) break;
-              pages = [t.greet[t.greet.length - 1]];
-              mood = t.mood ?? null;
-            } else {
-              if (r.pages && r.pages.length > 0) {
-                pages = r.pages;
-                mood = r.mood ?? null;
-              } else {
-                pages = [t.greet[t.greet.length - 1]];
-                mood = t.mood ?? null;
-              }
-            }
-          }
-          await afterScript();
+          // A on a person (step 944): a wanderer first ends the step in progress (engine.people.settle), then the talk
+          // (systems/converse.js, design behaviour-pieces D5): they turn to the hero unless their place keeps their facing; the
+          // first talk is named here, and its XP given in afterScript (step 915).
+          if (engine.people) await engine.people.settle(o.id);
+          await talkTo(engine, o.id, { afterScript, first: (kind, id) => { firstPending = { kind, id }; } });
           return;
         }
         // o.kind === 'thing'
```
