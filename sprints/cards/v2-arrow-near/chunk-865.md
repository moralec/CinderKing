# Step 865: systems/walk.js, A uses what is beside Rowan

Change `systems/walk.js` only.

With step 864 the arrow shows for a person or thing beside Rowan even when he is not facing it, so A must use it. In the `action === 'a'`
branch, after the counter search (`if (best) o = best; }`) and before `if (!o) return;`: when nothing was found and the faced cell is not
a counter cell, look at the cells up, right, down, left of Rowan; the first holding a person (not Rowan) or a thing with something to say
now (`entryFor(...)` not null, as in step 864; `entryFor` is already imported) is used: turn Rowan to it with
`engine.actors.face('rowan', dir)` and set `o` to it, so the code below uses it as if he had faced it.

The reference:

```diff
--- /home/moralec/Work/CinderKing/game-v2/systems/walk.js	2026-11-28 17:24:34.401346895 +0100
+++ /tmp/claude-1000/-home-moralec-Work-CinderKing/571296d7-a4ac-4d8f-861b-58e527e637f6/scratchpad/h864/systems/walk.js	2026-11-28 19:58:45.147294510 +0100
@@ -207,6 +207,20 @@
           }
           if (best) o = best;
         }
+        // Nothing faced: a person or a thing with something to say beside him; he turns to it (step 865)
+        if (!o && !counterAt(engine.map.current(), tx, ty)) {
+          for (const [d, [ax, ay]] of [['up', [0, -1]], ['right', [1, 0]], ['down', [0, 1]], ['left', [-1, 0]]]) {
+            const n = engine.actors.at(rowan.x + ax, rowan.y + ay);
+            if (!n || n.id === 'rowan') continue;
+            if (n.kind === 'thing') {
+              const t = engine.content.pack.things.find((k) => k.id === n.id);
+              if (!t || !entryFor(t, engine.state, engine.content.pack.quests)) continue;
+            } else if (n.kind !== 'person') continue;
+            engine.actors.face('rowan', d);
+            o = n;
+            break;
+          }
+        }
         if (!o) return;
         if (o.kind === 'person') {
           // A on a person: run their talk
```

## Test

`node plans/v2-arrow-near/tests/step-865.mjs` (from the build folder). Exit 0 = pass.
