# Step 905: core/cond.js, the condition word `hurt`

Change `core/cond.js` only. Change nothing else.

**Why:** the author, 30 Nov: "If he approaches Pella with < full HP she should offer a cider ... that heals him." The story needs a
condition that is true when the hero is hurt.

**What to do:**
1. In `parse(text)`, right after the `armed` line: `if (text === 'hurt') return { form: 'hurt' };` (before the plain-flag pattern,
   which would otherwise take it).
2. Below the `import { has, armed } from './bag.js';` line: a module variable `let heroMax = null;` and a named export
   `export function setHeroMax(fn) { heroMax = typeof fn === 'function' ? fn : null; }`.
3. In `evaluate`, after `case 'armed'`: a `case 'hurt'` block: `const hp = state.hero ? state.hero.hp : null;` if `hp == null` (full:
   never hurt yet) or no `heroMax` is set, return false; else `const max = heroMax(state);` and return `Number.isFinite(max) && hp < max`.

`cond()` keeps its signature `(when, state, quests)`; every caller is unchanged. `not:hurt` and lists work through the existing code.
main.js (not yours) calls `setHeroMax` once the content is loaded.

Rules: named exports only; no Phaser, window or document in core/cond.js; no import of core/hero.js into core/cond.js.

Test: `node plans/v2-hurt-cond/tests/step-905.mjs`

Reference:

```diff
--- a/core/cond.js	2026-11-29 09:36:18.462168658 +0100
+++ b/core/cond.js	2026-11-30 11:42:09.868038000 +0100
@@ -9,6 +9,9 @@
   // ── armed (no arguments) ────────────────────────────────────
   if (text === 'armed') return { form: 'armed' };
 
+  // ── hurt (no arguments): the hero's HP is below their max HP ──
+  if (text === 'hurt') return { form: 'hurt' };
+
   // ── not:<condition> (recursive) ─────────────────────────────
   if (text.startsWith('not:')) {
     const inner = parse(text.slice(4));
@@ -58,6 +61,15 @@
 /** Evaluate a condition (string, list, null/undefined/[]) against state. */
 import { has, armed } from './bag.js';
 
+// The hero's max HP comes from the rules (core/hero.js derive), which cond() is not given; main.js sets this once the content is
+// loaded: setHeroMax((state) => <max HP>). Until it is set, `hurt` is false.
+let heroMax = null;
+
+/** Set (or clear, with null) the function that gives the hero's max HP for a state. */
+export function setHeroMax(fn) {
+  heroMax = typeof fn === 'function' ? fn : null;
+}
+
 export function cond(when, state, quests) {
   // null, undefined, or [] → true
   if (when == null || when === []) return true;
@@ -134,6 +146,15 @@
     case 'armed':
       return armed(state);
 
+    // ── hurt ──────────────────────────────────────────────────
+    // hp null means full (never hurt yet); no max HP known means not hurt
+    case 'hurt': {
+      const hp = state.hero ? state.hero.hp : null;
+      if (hp == null || !heroMax) return false;
+      const max = heroMax(state);
+      return Number.isFinite(max) && hp < max;
+    }
+
     // ── gold:<n> ──────────────────────────────────────────────
     case 'gold':
       return state.gold >= p.a;
```
