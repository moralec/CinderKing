# Step 941: core/story.js: placesOn passes a place's face and walk, each only when the entry gives it

Change `core/story.js` only: `placesOn` and its comment.

**Why:** design behaviour-pieces D5, D6 and D8 (approved 1 Dec): a place entry may say `face` (`"hero"` or `"keep"`: whether the
person turns to the hero when spoken to; Solarus's NPC subtype) and `walk` (`{"wander": "<zone>"}`; Tuxemon's `char_wander`).
`placesOn` passes them through; `core/story.js` imports nothing new and looks nothing up by name. **Each key is added only when the
entry gives it** (no `face: "hero"` or `walk: null` written by default): landed step 463 compares a place's object whole, as card
V2DU's step 936 found for a door's `until`. The readers take the defaults: `systems/converse.js` (step 942) takes `"hero"` when there
is no `face`, and `systems/people.js` (step 943) treats a place with no `walk` as a standing person. So with today's data (no place
says either) `placesOn` gives exactly what it gave before.

**What to do:**

1.  In the comment above `placesOn`, after "A person whose first true entry has `at: null` is on no map.", say that the entry's `face`
    and `walk` are passed on as written, each only when the entry gives it (step 941, design behaviour-pieces D5, D6), and that
    `systems/converse.js` and `systems/people.js` read them, taking `'hero'` and no walk when they are not there.
2.  In the object pushed for each person, after `pose: p.pose ?? null`, add
    `...(p.face !== undefined ? { face: p.face } : {})` and `...(p.walk !== undefined ? { walk: p.walk } : {})`.

**Not changed:** the order of people, the first-true-entry rule, `at: null`, the `facing` and `pose` defaults, the imports, every
other function of the file.

Test: `node plans/v2-people/tests/step-940.mjs && node plans/v2-people/tests/step-941.mjs`

Reference:

```diff
--- a/core/story.js
+++ b/core/story.js
@@ -106,6 +106,9 @@
  * `spot` is the part after `#` in `at`.
  * `facing` defaults to `'down'`, `pose` defaults to `null`.
  * A person whose first true entry has `at: null` is on no map.
+ * The entry's `face` (`'hero'` or `'keep'`: whether they turn to the hero when spoken to) and `walk` (`{wander: <zone>}`) are
+ * passed on as written, each only when the entry gives it (step 941, design behaviour-pieces D5, D6; systems/converse.js and
+ * systems/people.js read them, and take `'hero'` and no walk when they are not there).
  */
 export function placesOn(pack, mapId, state) {
   const list = pack.places;
@@ -126,7 +129,9 @@
       who: p.who,
       spot: at.slice(hash + 1),
       facing: p.facing ?? 'down',
-      pose: p.pose ?? null
+      pose: p.pose ?? null,
+      ...(p.face !== undefined ? { face: p.face } : {}),
+      ...(p.walk !== undefined ? { walk: p.walk } : {})
     });
   }
   return out;
```
