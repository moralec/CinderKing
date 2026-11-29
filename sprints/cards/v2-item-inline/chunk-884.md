# Step 884: pages/itemscreen.js, all inline

Change `pages/itemscreen.js` only.

**The spec changes:** `actions(thing)` becomes `action(thing)` returning one action `{verb, run(ui), ask?, label?}` or null;
`button.actions()` becomes `button.action()` the same way; new optional `spec.back` (B's word; default `texts.itemscreen.back`).

**Remove the options box** entirely: no `boxAt`/`opts` state, no box panel, no "Look closer"/"Cancel" entries, `T.keys`/`T.keys_box`
are no longer used.

**The strip** (texts.itemscreen = T, layouts.itemscreen = L):
- normally: the spec's two lines (as before), then the keys line built from parts joined with `T.keys_gap`:
  `T.keys_a` with `{verb}` = the action's verb, only when there is an action here (the thing's, or the button's on the button);
  `T.keys_look`, only when the cursor is on a thing (not the button, not an empty screen);
  `T.keys_b` with `{back}` = `spec.back || T.back`, always.
  Example: "A take   START look closer   B close"; on TAKE ALL "A take all   B close"; no action "START look closer   B back".
- while asking: the question cut at spaces into two lines of at most `L.ask_cols` characters (the rest on the second line), and
  `T.yes_no` as the keys line.

**Keys:**
- A: the action here (none: nothing happens). With `ask`, A only starts asking (redraw the strip); otherwise run it as `run(o)` did.
- while asking: A runs the action (then redraw / close as usual), B stops asking and redraws with nothing done; all other keys do
  nothing.
- START: on a thing, open the look-only card (the existing `look()`); on the button or an empty screen nothing.
- B (not asking): close the screen. Arrows: as before.

Test: `node plans/v2-item-inline/tests/step-884.mjs` (texts and layout injected at runtime).

Reference:

```diff
--- a/pages/itemscreen.js
+++ b/pages/itemscreen.js
@@ -2,22 +2,32 @@
 // title and different things in it.
 // The author, 29 Nov: "all screens that have items you highlight behave the same. Look with options to go to the full screen",
 // "share as much as possible" and "exactly the same screen 3 times with different titles: My bag, On sale, Barrel etc."
-// This part owns the whole screen: the title, one grid (layouts.itemscreen), side lines, the strip, the options box (the spec's actions,
-// then Look closer, then Cancel), Look closer (the item card, look-only: step 880), an optional button under the grid (TAKE ALL), B,
-// keeping the cursor where it was and redrawing after an action. A screen is only a spec.
+// This part owns the whole screen: the title, one grid (layouts.itemscreen), side lines, the strip, an optional button under the grid
+// (TAKE ALL), B, keeping the cursor where it was and redrawing after an action. A screen is only a spec.
+// All inline (the author, 29 Nov: "Let's draw all inline", board/designs/inline-all; step 884): nothing pops up. The strip's keys line
+// says what each key does: A does the thing's one action, START looks closer (the item card, look-only: step 880), B goes back. An
+// action with `ask` asks first, in the strip itself ("A yes   B no").
 // Named exports only. Draws only through the engine object. Pure engine code.
 import { group, panel, label, icon } from './parts.js';
 import { openItemCard } from './itemcard.js';
 
 const hex = (s) => parseInt(s.slice(1), 16);
 const call = (v, ...args) => (typeof v === 'function' ? v(...args) : v) || [];
+const one = (v, ...args) => (typeof v === 'function' ? v(...args) : v) || null;
+const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] !== undefined ? String(v[k]) : ''));
+// the question as the strip's two lines, cut at spaces to `cols` characters
+function twoLines(q, cols) {
+  const out = ['']; for (const w of String(q).split(' ')) { const l = out[out.length - 1]; if (l && (l + ' ' + w).length > cols) out.push(w); else out[out.length - 1] = l ? l + ' ' + w : w; }
+  return [out[0] || '', out.slice(1).join(' ')];
+}
 
 /**
  * openItemScreen(engine, spec) — open the item screen; resolves when it closes.
  * spec: {mode?, title, things: () => [{id, icon?, count?}], side?: () => (string|{text, soft})[],
- *        strip: (thing) => [line1, line2], actions: (thing) => [{label, run(ui), off?}],
- *        button?: {label, strip: () => [line1, line2], actions: () => [{label, run(ui), off?}]}}
+ *        strip: (thing) => [line1, line2], action: (thing) => ({verb, run(ui), ask?} | null), back?,
+ *        button?: {label, strip: () => [line1, line2], action: () => ({verb, run(ui), ask?} | null)}}
  * An action's run(ui) may return 'close' (or a promise of it): the screen closes. ui: {close(), redraw()}.
+ * back: B's word on the keys line (default texts.itemscreen.back).
  */
 export async function openItemScreen(engine, spec) {
   const L = engine.content.layouts.itemscreen;
@@ -42,7 +52,7 @@
   let cur = 0;           // the thing under the cursor; -1 on the button; null when there is nowhere to stand
   let memo = 0;          // where the cursor was in the grid, for up from the button
   let top = 0;           // the first row shown, when there are more things than places
-  let boxAt = -1, opts = [];
+  let asking = null;     // the action whose question the strip is asking
   let busy = false, shut = false, drawId = 0, done;
 
   const cellAt = (k) => [L.grid[0] + (k % cols) * L.pitch, L.grid[1] + Math.floor(k / cols) * L.pitch];
@@ -99,24 +109,31 @@
     }
     // the strip
     let s;
-    if (cur === null) s = [T.nothing, ''];
-    else if (cur === -1) s = call(spec.button.strip);
-    else s = call(spec.strip, things[cur]);
-    s = s.concat(['', '']).slice(0, 2);
-    s.push(boxAt >= 0 ? T.keys_box : T.keys);
-    lines.forEach((l, k) => l.set(s[k]));
-    // the options box, over the strip's right end
-    if (boxAt >= 0) {
-      const [x, y, w] = L.menu;
-      const h = opts.length * L.menu_row + 2 * L.menu_pad;
-      const bt = y - h;
-      dyn.add(panel(engine, [x, bt, w, h], { style: P.card }));
-      opts.forEach((o, k) => {
-        const ty = bt + L.menu_pad + k * L.menu_row + L.menu_dy;
-        if (k === boxAt) dyn.add(label(engine, [x + L.menu_pad, ty], P.cursor));
-        dyn.add(label(engine, [x + L.menu_pad + L.menu_indent, ty], o.label, o.off ? { ink: P.soft } : undefined));
-      });
+    if (asking) s = twoLines(asking.ask, L.ask_cols).concat([T.yes_no]);
+    else {
+      if (cur === null) s = [T.nothing, ''];
+      else if (cur === -1) s = call(spec.button.strip);
+      else s = call(spec.strip, things[cur]);
+      s = s.concat(['', '']).slice(0, 2);
+      s.push(keys());
     }
+    lines.forEach((l, k) => l.set(s[k]));
+  }
+
+  // the action under the cursor (the thing's, or the button's), or null
+  function actionHere() {
+    if (cur === null) return null;
+    return cur === -1 ? one(spec.button.action) : one(spec.action, things[cur]);
+  }
+
+  // the keys line: "A <verb>   START look closer   B <back>", leaving out what does nothing here
+  function keys() {
+    const parts = [];
+    const a = actionHere();
+    if (a) parts.push(fill(T.keys_a, { verb: a.verb }));
+    if (cur !== null && cur >= 0) parts.push(T.keys_look);
+    parts.push(fill(T.keys_b, { back: spec.back || T.back }));
+    return parts.join(T.keys_gap);
   }
 
   function finish() {
@@ -164,27 +181,20 @@
 
   function press(action) {
     if (busy || shut) return;
-    if (boxAt >= 0) {
-      if (action === 'up' || action === 'down') { boxAt = (boxAt + (action === 'down' ? 1 : -1) + opts.length) % opts.length; draw(); return; }
-      if (action === 'b') { boxAt = -1; draw(); return; }
-      if (action === 'a') {
-        const o = opts[boxAt];
-        if (o.off) return;
-        boxAt = -1;
-        if (o.cancel) { draw(); return; }
-        if (o.look) { look(things[cur]); return; }
-        run(o);
-      }
+    // a question in the strip: A runs the action, B drops it; nothing else
+    if (asking) {
+      if (action === 'a') { const o = asking; asking = null; run(o); }
+      else if (action === 'b') { asking = null; draw(); }
       return;
     }
     if (action === 'b') { finish(); return; }
     if (['up', 'down', 'left', 'right'].includes(action)) { move(action); draw(); return; }
-    if (action === 'a' && cur !== null) {
-      opts = (cur === -1 ? call(spec.button.actions) : call(spec.actions, things[cur])).slice();
-      if (cur !== -1) opts.push({ label: T.look, look: true });
-      opts.push({ label: T.cancel, cancel: true });
-      boxAt = 0;
-      draw();
+    if (action === 'start' && cur !== null && cur >= 0) { look(things[cur]); return; }
+    if (action === 'a') {
+      const o = actionHere();
+      if (!o) return;
+      if (o.ask) { asking = o; draw(); return; }
+      run(o);
     }
   }
 
```
