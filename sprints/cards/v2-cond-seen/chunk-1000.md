# Step 1000: the condition seen:<id>

Change `core/cond.js` and `core/schema.json` only.

**The test's set-up (not to change):** node only; it calls `cond` and `parse` and reads `core/schema.json`.

**Why:** the author's play notes, 9 Dec, #4: the Hearth Book's last line becomes Rowan's thought after he closes the book ("Rowan
thinks. That's awesome"). The story must know he read the book to its end; pages/reader.js already records each chapter read to
its end in `state.seen.ids` as `book:<book>.<n>`.

**What to do** (the reference diff is the whole answer):
* `core/cond.js`: `parse` reads `seen:<id>` as `{form: 'seen', id}` (the id may hold colons and dots); `evaluate` answers
  whether `state.seen.ids` holds the id (false when there is no list).
* `core/schema.json`: `conditions` lists `"seen"`.

**Test:** `node plans/v2-cond-seen/tests/step-1000.mjs`

## Reference diff

```diff
--- i/core/cond.js
+++ w/core/cond.js
@@ -47,6 +47,11 @@
   const mUsed = /^used:(.+)$/.exec(text);
   if (mUsed) return { form: 'used', id: mUsed[1] };
 
+  // ── seen:<id> (play notes 9 Dec #4: what the game has shown, state.seen.ids; a book's chapter read to its end is
+  //    book:<book>.<n>, pages/reader.js) ──
+  const mSeen = /^seen:(.+)$/.exec(text);
+  if (mSeen) return { form: 'seen', id: mSeen[1] };
+
   // ── gold:<n> ────────────────────────────────────────────────
   const mGold = /^gold:(\d+)$/.exec(text);
   if (mGold) return { form: 'gold', a: Number(mGold[1]) };
@@ -142,6 +147,10 @@
     case 'used':
       return state.used.includes(p.id);
 
+    // ── seen:<id> ─────────────────────────────────────────────
+    case 'seen':
+      return !!(state.seen && Array.isArray(state.seen.ids) && state.seen.ids.includes(p.id));
+
     // ── armed ─────────────────────────────────────────────────
     case 'armed':
       return armed(state);
--- i/core/schema.json
+++ w/core/schema.json
@@ -28,7 +28,7 @@
   "run":       { "needs": ["run"], "may": [] },
   "vista":     { "needs": ["vista"], "may": [] }
  },
- "conditions": ["flag", "done", "active", "stage", "chapter", "in-chapter", "not", "has", "used", "armed", "gold", "hurt"],
+ "conditions": ["flag", "done", "active", "stage", "chapter", "in-chapter", "not", "has", "used", "seen", "armed", "gold", "hurt"],
  "triggers": ["enter", "wear", "win", "level", "hurt", "reach"],
  "objects": ["door", "exit", "block", "zone", "spot", "counter"],
  "pages": ["shop", "book", "loot"],
```
