# Step 987: main.js lists the map page; the sample game gets a world

Change `main.js`, `test/sample-game/data/game.json`, `test/sample-game/data/layouts.json` and `test/sample-game/data/world.json` (a new file) only.

**The test's set-up (not to change):** the test runs on the engine's sample game and imports V2M1's helper `_map.mjs` from the game's card folder when `plans/v2-map-m1/` is not in the build. Both are there and work; if the test fails, the failure is in the code you wrote. Do not create `data/` in the build, and do not write files under `plans/`.

**Why:** design map-screen (`docs/designs/map-screen/design.md`, approved 8 Dec 2026: "approved"), "Where": the page is registered in `engine.pages` as `openWorldMap`, so X opens it in any game with a world file. The engine's sample game gets a small one, so the engine is tested without CinderKing. Its pictures are the shore's own ground picture (no new picture in the engine).

**What to do:**

1.  `main.js`: import `{ openWorldMap }` from `./pages/worldmap.js` after the loot page's import; add `openWorldMap` at the end of
    `engine.pages` (on its own line, with the comment `// the map on X (design map-screen)`).
2.  `test/sample-game/data/game.json` `files`: `"world": "data/world.json"` after `srd`.
3.  `test/sample-game/data/world.json` (new): world 1, "The Sample Coast", grid [2, 2], picture and grey both
    `assets/maps/sample-yard.png`, cell [112, 88]; areas `the-shore` at [0, 0] (map sample-yard, rooms sample-hall "door", sample-lamp
    "self"), `the-headland` [1, 0], `the-dunes` [0, 1], `the-reef` [1, 1]; and a note.
4.  `test/sample-game/data/layouts.json`: `worldmap` at the end, the design's look: veil `#0c1420`, title [160, 10] in `#f8f8e8`; area box
    [8, 26, 304, 192], mark 4 px `#f8d048`, blink 0.5, edges `#f8f8e8` on `#0c1420`; world at [48, 26], frame `#f8d048`, cursor and
    name `#f8f8e8`, name at [160, 228].

**Test:** `node plans/v2-map-m2/tests/step-987.mjs` (the sample game's files, data-check, and in the browser X in the keeper's room: the shore with the mark at its door, the world, closed).

## Reference diff

```diff
--- a/main.js
+++ b/main.js
@@ -38,6 +38,7 @@
 import { openBag } from './pages/bag.js';
 import { openBuy, openSell } from './pages/trade.js';
 import { openLoot } from './pages/loot.js';
+import { openWorldMap } from './pages/worldmap.js';
 import { openCover, openBook } from './pages/reader.js';
 import { createHint } from './systems/hint.js';
 import { createAnimals } from './systems/animals.js';
@@ -274,7 +275,9 @@
     looks: makeRng(Math.floor(Math.random() * 2147483647)),
     storage: globalThis.localStorage, ready: false,
     pages: { parts, openTitle, openCredits, openMenu, openJournal, openSave, openItems, openGear,
-      openSheet, openShop, openCover, openBook, openBag, openBuy, openSell, openLoot },
+      openSheet, openShop, openCover, openBook, openBag, openBuy, openSell, openLoot,
+      // the map on X (design map-screen)
+      openWorldMap },
   };
 
   // the `hurt` condition's max HP (card V2HC): asked with the state cond is given, so a loaded save is read as it is
--- a/test/sample-game/data/game.json
+++ b/test/sample-game/data/game.json
@@ -38,7 +38,8 @@
    "rules": "data/srd/rules.json",
    "items": "data/srd/items.json",
    "monsters": "data/srd/monsters.json"
-  }
+  },
+  "world": "data/world.json"
  },
  "maps": [
   "sample-hall",
--- a/test/sample-game/data/layouts.json
+++ b/test/sample-game/data/layouts.json
@@ -1856,5 +1856,40 @@
    ],
    "ink": "#a8b0b8"
   }
+ },
+ "worldmap": {
+  "note": "the map on X (design map-screen): the area page and the world page, screen pixels",
+  "veil": "#0c1420",
+  "title": [
+   160,
+   10
+  ],
+  "title_ink": "#f8f8e8",
+  "area": {
+   "box": [
+    8,
+    26,
+    304,
+    192
+   ],
+   "mark_ink": "#f8d048",
+   "mark": 4,
+   "blink": 0.5,
+   "edge_ink": "#f8f8e8",
+   "edge_back": "#0c1420"
+  },
+  "world": {
+   "at": [
+    48,
+    26
+   ],
+   "frame_ink": "#f8d048",
+   "cursor_ink": "#f8f8e8",
+   "name": [
+    160,
+    228
+   ],
+   "name_ink": "#f8f8e8"
+  }
  }
 }
--- /dev/null
+++ b/test/sample-game/data/world.json
@@ -0,0 +1,50 @@
+{
+ "world": 1,
+ "note": "the sample game's world for the map on X (design map-screen): the shore with its rooms, and three empty cells; the shore's own ground picture stands for the painting, in colour and as the grey (the engine draws the grey whole, then a visited area's cell of the colour picture over it)",
+ "name": "The Sample Coast",
+ "grid": [
+  2,
+  2
+ ],
+ "picture": "assets/maps/sample-yard.png",
+ "grey": "assets/maps/sample-yard.png",
+ "cell": [
+  112,
+  88
+ ],
+ "areas": {
+  "the-shore": {
+   "at": [
+    0,
+    0
+   ],
+   "name": "The Shore",
+   "map": "sample-yard",
+   "rooms": {
+    "sample-hall": "door",
+    "sample-lamp": "self"
+   }
+  },
+  "the-headland": {
+   "at": [
+    1,
+    0
+   ],
+   "name": "The Headland"
+  },
+  "the-dunes": {
+   "at": [
+    0,
+    1
+   ],
+   "name": "The Dunes"
+  },
+  "the-reef": {
+   "at": [
+    1,
+    1
+   ],
+   "name": "The Reef"
+  }
+ }
+}
```
