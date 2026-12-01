# Step 927: core/content.js: later packs first in the first-true lists

Change `core/content.js` only: the function `_mergePacks` and its comment.

**Why:** a game lists one pack for each chapter (`packs` in `data/game.json`), and `_mergePacks` joins them into `content.pack` with
a later pack's entries after the earlier pack's. But `core/story.js` takes the FIRST entry whose condition holds from six lists: a
person's `talks`, and `places`, `journal`, `locks`, `lights`, `encounters`. So a later chapter's talk or place for a person the
earlier chapter already has is never reached. From this step the later pack's entries go AHEAD in those six lists: the later
chapter's entry answers while its condition holds, and the earlier chapter's entry is the fallback. Every other list stays as it is.

**What to do:**

1.  **Change 1.** Above `_mergePacks`, add a list: `const FIRST_TRUE = ['places', 'journal', 'locks', 'lights', 'encounters'];`.
    In the branch under the comment `// Other lists: join, but check for duplicate ids` (`:156-166`): for a `key` that is in
    `FIRST_TRUE`, the later pack's entries go ahead of what is joined so far, in their own order (collect them in a new list, then
    `merged[key] = ahead.concat(merged[key])`). For every other key (`things`, `triggers`, `gates`, `patches`, any new key) join as
    today: each entry is pushed to the end. The duplicate-id check stays, for every key, with the same error.
2.  **Change 2.** In the branch under the comment `// talks: join the lists` (`:175-185`): when the person is already in
    `merged.talks`, the later pack's talks go ahead of the joined ones:
    `merged[key][person] = <copy of laterVal[person]>.concat(merged[key][person])`.
3.  Update the comment above `_mergePacks` to say so.

**Not changed:** the branch `// flags: skip duplicates` (`:147-155`); the repeated-id errors and their words; the branch
`// Other objects: merge by key, error on duplicate` (`:186-193`), and so how `scenes`, `quests`, `texts`, `doors` and `from` are
joined; `start` and the plain values (the first pack's only); the copy-before-join rule (`JSON.parse(JSON.stringify(...))`: what
`getJson` gave is never changed); `loadContent`. A `packs` entry's `begins` is not read. With one pack the function does nothing,
as today. With three packs the order in a first-true list is third, second, first: each later pack goes ahead in turn.

Test: `node plans/v2-later-first/tests/step-927.mjs`

Reference:

```diff
--- a/core/content.js
+++ b/core/content.js
@@ -109,11 +109,18 @@
   };
 }
 
+// The lists the engine reads first-true (core/story.js takes the first entry whose condition holds). In these, and in a person's
+// talks, a later pack's entries go AHEAD of the earlier packs' (step 927): the later chapter's entry wins while its condition holds,
+// and the earlier one's is the fallback. Every other list keeps pack order.
+const FIRST_TRUE = ['places', 'journal', 'locks', 'lights', 'encounters'];
+
 /**
  * Merge every pack into one. Start with a copy of the first pack, then each later pack in order.
  * Scalar keys (start, pack, chapter, title, ...): first pack wins.
- * Lists: concatenate. For flags, skip duplicates. For other lists with id, error on duplicate.
- * Plain objects (talks, quests, texts, ...): merge by key. For talks, join the lists. For others, error on duplicate key.
+ * Lists: concatenate, the later pack last; in a FIRST_TRUE list the later pack first. For flags, skip duplicates.
+ * For other lists with id, error on duplicate.
+ * Plain objects (talks, quests, texts, ...): merge by key. For talks, join the lists, the later pack's talks first.
+ * For others, error on duplicate key.
  * Keys only in later packs: take as-is.
  * @param {Array<Object>} packs
  * @param {Array<Object>} packMeta
@@ -154,15 +161,20 @@
           continue;
         }
         // Other lists: join, but check for duplicate ids
+        // A first-true list (step 927): the later pack's entries go ahead of what is joined so far, in their own order,
+        // so that a later chapter's entry is tried first and the earlier one's is the fallback.
+        const ahead = [];
         for (const item of laterVal) {
           if (item && typeof item === 'object' && item.id !== undefined) {
-            const found = merged[key].find((m) => m && m.id === item.id);
+            const found = merged[key].find((m) => m && m.id === item.id) || ahead.find((m) => m && m.id === item.id);
             if (found) {
               throw ContentError(`${laterPath}: ${key} has the id "${item.id}", already in an earlier pack`, laterPath, key);
             }
           }
-          merged[key].push(JSON.parse(JSON.stringify(item)));
+          if (FIRST_TRUE.includes(key)) ahead.push(JSON.parse(JSON.stringify(item)));
+          else merged[key].push(JSON.parse(JSON.stringify(item)));
         }
+        if (ahead.length) merged[key] = ahead.concat(merged[key]);
         continue;
       }
 
@@ -172,13 +184,13 @@
           merged[key] = JSON.parse(JSON.stringify(laterVal));
           continue;
         }
-        // talks: join the lists
+        // talks: join the lists, a person's talks from the later pack ahead of the joined ones (step 927: first-true)
         if (key === 'talks') {
           for (const person of Object.keys(laterVal)) {
             if (!merged[key].hasOwnProperty(person)) {
               merged[key][person] = JSON.parse(JSON.stringify(laterVal[person]));
             } else {
-              merged[key][person] = merged[key][person].concat(JSON.parse(JSON.stringify(laterVal[person])));
+              merged[key][person] = JSON.parse(JSON.stringify(laterVal[person])).concat(merged[key][person]);
             }
           }
           continue;
```
