# Step 992: no game name in the arena's space message

Change `core/content.js` only.

**Why:** the engine is for any game: no hero's name in its code outside comments (the suite's boundary check found one, 9 Dec).

**What to do:** in the check of `arena.space`, the error text says "so the hero can reach a foe that has come up to him" in place of
"so Rowan can reach ...". The comment above `H.frames` may keep its words (comments are not checked). Nothing else changes.

**Test:** `node plans/v2-boundary-word/tests/step-992.mjs`

## Reference diff

```diff
--- i/core/content.js
+++ w/core/content.js
@@ -443,7 +443,7 @@
     // the roll's hold (addendum D): seconds, at least HOLD's 0.32 and at most 3
     if (A.hold !== undefined) num(A.hold, battlePath, 'arena.hold', 0.32, 3, 'must be a number of seconds from 0.32 to 3');
     if (A.space !== undefined && (num(A.space, battlePath, 'arena.space', 12, Infinity, 'must be a number of pixels, at least 12') >= H.reach)) {
-      throw bad(battlePath, 'arena.space', A.space, `must be less than arena.hero.reach (${H.reach}), so Rowan can reach a foe that has come up to him`);
+      throw bad(battlePath, 'arena.space', A.space, `must be less than arena.hero.reach (${H.reach}), so the hero can reach a foe that has come up to him`);
     }
   }
 
```
