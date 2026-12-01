# Step 928: core/cond.js: no comparison with a new empty list

Change `core/cond.js` only: the first lines of the function `cond`.

**Why:** `cond()` begins with `if (when == null || when === []) return true;`. In JavaScript `when === []` compares `when` with a new
array, so it is never true, and esbuild warns on every build ("Comparison using the "===" operator here is always false"). An empty
list is already true without it: it goes to the list branch, and `[].every(...)` is true.

**What to do:**

1.  Replace `if (when == null || when === []) return true;` with `if (when == null) return true;`.
2.  Change the comment above it from `// null, undefined, or [] → true` to say: null or undefined is true; an empty list is true too,
    through the list branch below (every condition of no conditions holds).

**Not changed:** everything else in the file: `parse`, `evaluate`, `setHeroMax`, the list branch, the string branch.

Test: `node plans/v2-cond-empty/tests/step-928.mjs`

Reference:

```diff
--- a/core/cond.js
+++ b/core/cond.js
@@ -73,5 +73,5 @@
 export function cond(when, state, quests) {
-  // null, undefined, or [] → true
-  if (when == null || when === []) return true;
+  // null or undefined → true; an empty list is true too, through the list branch below (every condition of no conditions holds)
+  if (when == null) return true;
 
   // list of conditions → all must be true
```
