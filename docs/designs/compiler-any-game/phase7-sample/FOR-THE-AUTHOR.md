# The sample game's pack: hand-written today, compiled after (for the author to see)

Design docs/designs/compiler-any-game/design.md, decision D5 and rows 7.5 to 7.7: where the compiled sample pack differs from
Half 1's hand-written one, the compiled one replaces it **after one diff the author sees**. This is that diff. Nothing here is
applied yet: `game-v2/test/sample-game/data/story/S.json` in the repository is still the hand-written pack.

Rows 7.1 to 7.4 of phase 7 (thing kinds) are committed (037246d). Rows 7.5 to 7.7 are ready and tested, as one patch beside this
file, `rows-7.5-7.7.patch`. It is one commit by the design (the three rows cannot pass apart).

## What changes for someone playing the sample game

The four differences the design names, as they came out:

| Hand-written today | Compiled |
|---|---|
| The keeper's first talk turns the errand on | The start script turns it on; her first talk hands it over (it moves the errand on), as Orwyn's does |
| The parcel is an item in the yard chest; emptying the chest moves the errand on | The parcel is a thing of its own on a new spot of the yard (`sample-yard#parcel`, cell 10,5), picked up with A; that moves the errand on. The chest is a plain loot chest with one rule item in it, a torch, and does not move the errand |
| The keeper takes the parcel from the bag | Nothing is taken (the parcel is never an item in the bag) |
| The chest has a second entry, "Empty now." | A loot chest has one entry |

And four smaller ones, which the design did not list:

*   Three of the keeper's lines and one journal line no longer say the parcel is in the chest: "they left it in the yard chest"
    is "they left it out in the yard"; "The chest is out in the yard, through the door behind you." is "The parcel is out in the
    yard, ..."; the journal's "Keeper Wren's parcel is in the chest in the yard." is "... is somewhere out in the yard."
*   The parcel has a line when it is picked up: "A small parcel, tied twice with string. Wren's name is on it."
*   The hero's look at the chest is "The yard chest. Someone left a torch in it." (it was "... The keeper's parcel is inside.").
*   The pack's `from` names the sheet and the script it was compiled from (it was two nulls).

The reward is the same (20 XP, 5 gold on the last talk), the fights in the yard are the same (the rug, one step in five, a rat), and
the keeper stands where she stood.

## What else the patch changes

*   `game-v2/test/sample-game/data/maps/sample-yard.tmj`: one spot more, `parcel`, at cell 10,5 (off the way between the door
    and the rug, so that fetching it starts no fight by chance).
*   `tests/lift.mjs`: the new test `lift.sample.compile` (the sample compiles to its committed pack, byte for byte), and two of
    the seven steps of `lift.sample.play`: step 5 also presses A on the parcel; step 6 no longer asks that the bag lost an item.
    The play finds the chest and the parcel by what they do, not by their place in the list.
*   The sample's sources (`tools/story/tests/sample-game/story/`): the filled-out `staging`, `drafts/YARD.md`, `kinds.json` with
    the kind `chest` (which CinderKing does not have: goal G8), and `find` and `pays_gold` in `quests.json`.
*   `tools/story/emit_engine.py`, two small generalisations the sample needs: the setup's `events.encounters` may say its own
    `when` (`null`: fights whether the hero wears a weapon or not; without the key it is `armed`, as the Prologue has it); and a
    last talk step whose sheet entry has `"gives": []` pays its reward with no item. The Prologue's pack is the same bytes.
*   `tools/story/tests/test_any_chapter.py`, `test_names.py`: two cases follow the fuller sample sheet.

## How it was tested (1 Dec, on a scratch copy of the tree with the patch applied)

*   `lift.sample.compile`, `lift.sample.data`: pass. `lift.sample.play`: 7 steps, passed three times in a row.
*   The compiler's unit tests: 202, all pass. The byte gate: `P.json` and `items.P.json` are the same bytes.
*   The data checker on the sample game: all good.
*   The eleven landed step tests that use the sample game (917 to 927), run as the card pipeline runs them: all pass.
*   Not run on the patched tree: the whole `--only story,lift` sweep (the parts that do not touch the sample are unchanged from the
    run on 037246d, 23 pass).

## To apply, once the author has seen this

```text
git apply docs/designs/compiler-any-game/phase7-sample/rows-7.5-7.7.patch
cd tools/story/tests && python3 -m unittest
node tests/run.mjs --v2 --game game-v2 --only story,lift
```

Then one commit of those files, three lines under "Amendments after approval" in the record (the parcel's cell and why; the two
generalisations in the emitter; the play finds the chest and the parcel by what they do), and this folder can go.

## The diff of the pack

```diff
--- S.json (hand-written, Half 1)
+++ S.json (compiled from tools/story/tests/sample-game)
@@ -4,6 +4,6 @@
  "title": "The Sample Road",
  "from": {
-  "sheet": null,
-  "script": null,
+  "sheet": "story/sheets/S.json",
+  "script": "story/SAMPLE-SCRIPT.md",
   "vocab": 1
  },
@@ -12,4 +12,8 @@
  ],
  "start": [
+  {
+   "quest": "sample-errand",
+   "to": "on"
+  },
   {
    "say": [
@@ -30,10 +34,4 @@
   "keeper-wren": [
    {
-    "when": "done:sample-errand",
-    "greet": [
-     "The hall is quiet again. Thank you, Tamsin."
-    ]
-   },
-   {
     "when": "stage:sample-errand:2",
     "greet": [
@@ -42,9 +40,4 @@
     ],
     "do": [
-     {
-      "take": [
-       "wren-parcel"
-      ]
-     },
      {
       "give": [],
@@ -59,13 +52,7 @@
    },
    {
-    "when": "stage:sample-errand:1",
+    "when": "stage:sample-errand:0",
     "greet": [
-     "The chest is out in the yard, through the door behind you."
-    ]
-   },
-   {
-    "when": "not:active:sample-errand",
-    "greet": [
-     "Tamsin. A parcel came for me and they left it in the yard chest.",
+     "Tamsin. A parcel came for me and they left it out in the yard.",
      "Fetch it for me? The rats are bold out there."
     ],
@@ -73,10 +60,18 @@
      {
       "quest": "sample-errand",
-      "to": "on"
-     },
-     {
-      "quest": "sample-errand",
       "to": "advance"
      }
+    ]
+   },
+   {
+    "when": "stage:sample-errand:1",
+    "greet": [
+     "The parcel is out in the yard, through the door behind you."
+    ]
+   },
+   {
+    "when": "done:sample-errand",
+    "greet": [
+     "The hall is quiet again. Thank you, Tamsin."
     ]
    }
@@ -84,4 +79,30 @@
  },
  "things": [
+  {
+   "id": "sample-parcel",
+   "at": "sample-yard#parcel",
+   "sprite": "ui:note",
+   "show": [
+    "stage:sample-errand:1-1",
+    "not:used:sample-parcel"
+   ],
+   "says": [
+    {
+     "when": "stage:sample-errand:1-1",
+     "once": true,
+     "pages": [
+      {
+       "text": "A small parcel, tied twice with string. Wren's name is on it."
+      }
+     ],
+     "do": [
+      {
+       "quest": "sample-errand",
+       "to": "advance"
+      }
+     ]
+    }
+   ]
+  },
   {
    "id": "sample-chest",
@@ -102,5 +123,5 @@
         {
          "say": [
-          "The yard chest. The keeper's parcel is inside."
+          "The yard chest. Someone left a torch in it."
          ],
          "who": "tamsin",
@@ -118,31 +139,7 @@
         "title": "THE CHEST",
         "items": [
-         "wren-parcel"
+         "torch"
         ]
        }
-      },
-      {
-       "if": [
-        "used:sample-chest",
-        "stage:sample-errand:1"
-       ],
-       "do": [
-        {
-         "quest": "sample-errand",
-         "to": "advance"
-        }
-       ]
-      }
-     ]
-    },
-    {
-     "when": null,
-     "do": [
-      {
-       "say": [
-        "Empty now."
-       ],
-       "who": "tamsin",
-       "mood": "calm"
       }
      ]
@@ -175,5 +172,5 @@
    "when": "stage:sample-errand:1",
    "quest": "sample-errand",
-   "text": "Keeper Wren's parcel is in the chest in the yard."
+   "text": "Keeper Wren's parcel is somewhere out in the yard."
   }
  ],
```
