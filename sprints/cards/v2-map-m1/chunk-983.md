# Step 983: the `map` action: C on the keyboard; the hook's pressMap, visited and worldmap

Change `config.js`, `input.js` and `hook.js` only.

**Why:** design map-screen (`docs/designs/map-screen/design.md`, approved 8 Dec 2026: "approved"), "The button": the X button opens the map. On the keyboard X is already B, so the map is **C**. The handheld's X button number is read on the device first (not in this step: `PAD` is not changed). `input.press` throws on an action it does not know, so `map` must be in ACTIONS; a held map must not repeat.

**What to do:**

1.  `config.js` `KEYS`: add `KeyC: 'map'` after `Escape: 'b'`, with a short comment. Nothing else changes (`PAD` stays as it is).
2.  `input.js`: `ACTIONS` gains `'map'` at the end (its comment: the seven of D35 and `map`); `NO_REPEAT` gains `'map'`.
3.  `hook.js` actions: `pressMap()` after `pressStart()`: `engine.input.press('map'); return true;`.
4.  `hook.js`, before the `dialogueOpen` property, two getters on `window.__game` (Object.defineProperty, configurable, like the others):
    `visited`: a copy of `engine.state.visited` when it is a list, else `[]`; `worldmap`: when the top mode is named `page:worldmap`
    and has a `view` function, `top.view()`, else `null`.

**Test:** `node plans/v2-map-m1/tests/step-983.mjs` (Node: KEYS, input.press; the browser on the build's game: C reaches the walk as `map`, the hook's three parts).

## Reference diff

```diff
--- a/config.js
+++ b/config.js
@@ -26,6 +26,7 @@
   Space: 'a',
   KeyX: 'b',
   Escape: 'b',
+  KeyC: 'map',     // the map on X (design map-screen): C on the keyboard, where X is already B
   Enter: 'start',
 });
 
--- a/input.js
+++ b/input.js
@@ -1,11 +1,11 @@
 // input.js part 1+2: the stack of modes, keys, and held-arrow repeat (page D35).
 // No imports; config is passed in. Works in Node with no window.
 
-/** Seven valid action names the game recognises. */
-const ACTIONS = ['up', 'down', 'left', 'right', 'a', 'b', 'start'];
+/** The action names the game recognises: the seven of D35 and `map` (design map-screen: the map on X). */
+const ACTIONS = ['up', 'down', 'left', 'right', 'a', 'b', 'start', 'map'];
 
 /** Non-direction actions that never repeat when held. */
-const NO_REPEAT = new Set(['a', 'b', 'start']);
+const NO_REPEAT = new Set(['a', 'b', 'start', 'map']);
 
 /**
  * createInput(config) — returns the input API object.
--- a/hook.js
+++ b/hook.js
@@ -173,6 +173,25 @@
     configurable: true,
   });
 
+  // `visited` (design map-screen) — a fresh copy of the maps Rowan has stood on, in the order first entered ([] when none).
+  Object.defineProperty(window.__game, 'visited', {
+    get: function () {
+      return Array.isArray(engine.state.visited) ? engine.state.visited.slice() : [];
+    },
+    configurable: true,
+  });
+
+  // `worldmap` (design map-screen) — while the map page is the top mode, what it shows: {view: 'area'|'world', cursor: [x, y]|null};
+  // else null.
+  Object.defineProperty(window.__game, 'worldmap', {
+    get: function () {
+      var top = engine.input.top();
+      if (!top || top.name !== 'page:worldmap' || typeof top.view !== 'function') return null;
+      return top.view();
+    },
+    configurable: true,
+  });
+
   // `dialogueOpen` — true while the conversation box is open.
   Object.defineProperty(window.__game, 'dialogueOpen', {
     get: function () {
@@ -288,6 +307,11 @@
       engine.input.press('start');
       return true;
     },
+    // the map on X (design map-screen): the `map` action, as the X button gives it
+    pressMap: function () {
+      engine.input.press('map');
+      return true;
+    },
 
     // Add items to the bag.
     addItem: function (id, n) {
```
