# Step 945: main.js: engine.people, made before the walk

Change `main.js` only: one import, the comment of step 8 in `start()`, and one line before the walk is made.

**Why:** design behaviour-pieces D7 (approved 1 Dec): the real game gets its people system. It is made after the actors and the runner
and before the walk, whose `refresh` hands it the places (step 944); it reads `engine.walk`, `engine.runner` and `engine.input` only when
a wanderer is about to step, so it may exist before the walk. This card's diff is made on the tree **after card V2SC's step 932**
(`main.js` imports `core/schema-check.js` and the schema); the line numbers below are those.

**What to do:**

1.  After `import { createWalk } from './systems/walk.js';` add `import { createPeople } from './systems/people.js';`.
2.  The comment "8. Create the systems in order: ..." names `people` between `triggers` and `walk`.
3.  Between `engine.triggers = createTriggers(engine);` and `engine.walk = createWalk(engine);` add a comment (step 945, design
    behaviour-pieces D7: made before the walk, whose refresh hands them the places) and `engine.people = createPeople(engine);`.

**Not changed:** everything else in `main.js`: the handlers, `contentOptions`, the boot order of the other systems, New game and
Continue (both enter the map through the walk, which now puts the people through `engine.people`).

Test: `node plans/v2-people/tests/step-940.mjs && node plans/v2-people/tests/step-941.mjs && node plans/v2-people/tests/step-942.mjs && node plans/v2-people/tests/step-943.mjs && node plans/v2-people/tests/step-944.mjs && node plans/v2-people/tests/step-945.mjs`

Reference:

```diff
--- a/main.js
+++ b/main.js
@@ -19,6 +19,7 @@
 import { createTalk } from './systems/talk.js';
 import { createTriggers } from './systems/triggers.js';
 import { createWalk } from './systems/walk.js';
+import { createPeople } from './systems/people.js';
 import { createBattle } from './systems/battle.js';
 import { createDefeat } from './systems/defeat.js';
 import { createRunner } from './systems/runner.js';
@@ -269,7 +270,7 @@
   // the `hurt` condition's max HP (card V2HC): asked with the state cond is given, so a loaded save is read as it is
   setHeroMax((s) => derive(s.hero, engine.content.items, engine.content.srd.rules).maxHp);
 
-  // 8. Create the systems in order: audio, map, actors, talk, runner, triggers, walk, battle, defeat, hud.
+  // 8. Create the systems in order: audio, map, actors, talk, runner, triggers, people, walk, battle, defeat, hud.
   engine.audio = createAudio(screen, content.audio);
   engine.map = createMap(engine);
   engine.actors = createActors(engine);
@@ -291,6 +292,8 @@
   }
   engine.runner = createRunner(buildHandlers(engine), (when) => cond(when, engine.state, engine.content.pack.quests), input);
   engine.triggers = createTriggers(engine);
+  // the people of the map (step 945, design behaviour-pieces D7): made before the walk, whose refresh hands them the places
+  engine.people = createPeople(engine);
   engine.walk = createWalk(engine);
   engine.battle = createBattle(engine);
   engine.defeat = createDefeat(engine);
```
