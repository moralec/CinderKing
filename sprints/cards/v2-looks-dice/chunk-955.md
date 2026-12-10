# Step 955: main.js and systems/gains.js: looks draw from their own dice

Change `main.js` and `systems/gains.js` only.

**Why:** the world's dice (`engine.rng`) decide encounters, fights and defeat, and a seeded play-through counts on them. Today two
looks also draw from them: the storm's flashes (main.js gives fx `random: () => engine.rng.next()`, which fx's overlay loop calls
on the wall clock to time the next flash) and the gain specks (`rnd()` in systems/gains.js). So a storm room or a pop-up moves the
world's dice by an amount that depends on time, and the fights after it change. After this step looks have their own dice,
`engine.looks`, made at boot from `Math.random` and never saved.

**What to do:**

1.  In `main.js`, in the engine object (step 7, "Assemble the full engine"), add one field after the line with `rng: makeRng(state.rng)`:
    `looks: makeRng(Math.floor(Math.random() * 2147483647)),` with a two-line comment above it (the looks dice, design
    action-battle, step 955: flashes and gain specks draw from these, seeded from Math.random at boot and never saved, so they never
    move the world's dice).
2.  In `main.js`, in the `createFx(...)` call, change `random: () => engine.rng.next()` to `random: () => engine.looks.next()`,
    with a one-line comment above the call.
3.  In `systems/gains.js`, `rnd()` returns `engine.looks.next()` when `engine.looks` has a `next` function, else `Math.random()`.
    Put a one-line comment above `rnd()`. After the step the file does not name `engine.rng` at all, comments included.

**Not changed:** `continueGame` (a loaded save sets `engine.rng` only; the looks dice stay as they are), `core/save.js`, anything
drawn, any key, `systems/battle.js`, `gfx/fx.js`.

Test: `node plans/v2-looks-dice/tests/step-955.mjs`

Reference:

```diff
--- a/main.js
+++ b/main.js
@@ -248,7 +248,8 @@
   let engine;
 
   // 5. Create effects subsystem with extras that read engine at call time.
-  fx = createFx(screen, draw, clock, { random: () => engine.rng.next(), sound: (id) => engine.audio.sound(id),
+  // the flashes' timing draws from the looks dice, never the world's (design action-battle, step 955)
+  fx = createFx(screen, draw, clock, { random: () => engine.looks.next(), sound: (id) => engine.audio.sound(id),
     // a flash `at` a spot lights only that spot's box on the screen (step 907; the author, 30 Nov: the storm flashes at the window)
     flashAreas: (f) => {
       const m = engine.map.current(), s = m && m.spots && m.spots[f.at];
@@ -267,6 +268,9 @@
   // 7. Assemble the full engine (D0).
   engine = {
     config, content, state, clock, rng: makeRng(state.rng), screen, text, draw, fx, input,
+    // the looks dice (design action-battle, step 955): screen flashes and gain specks draw from these, seeded from Math.random at
+    // boot and never saved, so a storm or a pop-up never moves the world's dice (engine.rng) and a seeded play-through repeats
+    looks: makeRng(Math.floor(Math.random() * 2147483647)),
     storage: globalThis.localStorage, ready: false,
     pages: { parts, openTitle, openCredits, openMenu, openJournal, openSave, openItems, openGear,
       openSheet, openShop, openCover, openBook, openBag, openBuy, openSell, openLoot },
--- a/systems/gains.js
+++ b/systems/gains.js
@@ -28,8 +28,9 @@
     return engine.map.toScreen(p.x * TILE + TILE / 2, p.y * TILE);
   }
 
+  // where a speck goes is a look: it draws from the looks dice (main.js, step 955), never from the world's dice
   function rnd() {
-    return engine.rng && typeof engine.rng.next === 'function' ? engine.rng.next() : Math.random();
+    return engine.looks && typeof engine.looks.next === 'function' ? engine.looks.next() : Math.random();
   }
 
   function addSpecks(look, at) {
```
