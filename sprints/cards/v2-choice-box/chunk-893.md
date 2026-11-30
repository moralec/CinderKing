# Step 893: pages/itemscreen.js, A selects and B goes back (the box of choices)

Change `pages/itemscreen.js` only. Change nothing else.

**What the author asked (29 Nov, approved "1 OK perfect"):** "A: always select B: always back. For items that have more options
(equip, look, buy, etc) we use the floating options like we have in the battle"; "Default action should always be look before
anything that has a real implication (buy, drink). We should put the action menu always in the same spot so its predictable"; and no
screen prints "B: Back" (A and B are universal).

**Words and places (data, added by the card's data-proposal; the test sets them itself):** `texts.itemscreen.look_choice` ("Look");
`layouts.itemscreen.choices` = `{right, bottom, pad_x, pad_top, pad_bottom, row}` (306, 166, 6, 6, 4, 14).

**Changes:**
1. **No keys line.** The strip's third line is always `''` (the function `keys()` goes, and so does the `fill` helper it used). A
   question (`ask`) is still shown as its two lines, with no "A yes B no" line.
2. **The box of choices.** New state `choosing` (`null`, or `{opts: [{text, grey?, look?, o?}], at}`). When it is set, `draw()` ends by
   drawing it into `dyn`: width `pad_x * 2 + (longest text + 1) * 8`, height `pad_top + opts * row + pad_bottom`, at
   `x = right - width`, `y = bottom - height` (always the same corner, whatever slot it is for), as `panel(engine, [x, y, w, h],
   {style: P.card})`; each choice a label at `[x + pad_x, y + pad_top + k * row]`, its text `P.cursor` (on `at`) or `P.blank`, then the
   choice; a `grey` choice in `P.soft`.
3. **A, B and the arrows** (`press`):
   - a question first, as today (A runs it, B drops it);
   - while the box is open: up / down move `at` (no wrap), B closes the box (the screen stays), A closes the box and picks: `look`
     opens the look-only card (`look(thing)`), else the action (`act(o)`: asks first when it has `ask`, else runs it). Other keys do
     nothing;
   - B (no box): closes the screen, as today; the arrows move the cursor, as today;
   - A on the button (TAKE ALL): its one action at once (`act`), no box;
   - A on a thing with no action: `look(thing)` at once, no box;
   - A on a thing with an action: the box `[{text: T.look_choice, look: true}, {text: the verb with a capital first letter, grey:
     !!o.grey, o}]`, `at` 0 (Look first);
   - START no longer does anything here.
4. The spec's actions may carry `grey: true` (drawn in the soft ink; picking it still runs it, so it can say why). `spec.back` is no
   longer read.

Test: `node plans/v2-choice-box/tests/step-893.mjs` (the words are set at runtime).

Reference:

```diff
--- a/pages/itemscreen.js
+++ b/pages/itemscreen.js
@@ -4,9 +4,11 @@
 // "share as much as possible" and "exactly the same screen 3 times with different titles: My bag, On sale, Barrel etc."
 // This part owns the whole screen: the title, one grid (layouts.itemscreen), side lines, the strip, an optional button under the grid
 // (TAKE ALL), B, keeping the cursor where it was and redrawing after an action. A screen is only a spec.
-// All inline (the author, 29 Nov: "Let's draw all inline", board/designs/inline-all; step 884): nothing pops up. The strip's keys line
-// says what each key does: A does the thing's one action, START looks closer (the item card, look-only: step 880), B goes back. An
-// action with `ask` asks first, in the strip itself ("A yes   B no").
+// A selects, B goes back (the author, 29 Nov, step 893: "A: always select B: always back ... anything that requires a decision is
+// about moving the arrows like in a conversation"): no keys line. A on a thing with an action opens a small box of choices in the
+// battle menu's style, always in the same spot (the panel's bottom right corner, layouts.itemscreen.choices): Look first, where the
+// cursor starts, then the action; the arrows move, A picks, B closes the box. A thing with no action: A looks (the item card,
+// look-only: step 880). The button (TAKE ALL) has one choice: A does it. An action with `ask` still asks in the strip, without keys.
 // Named exports only. Draws only through the engine object. Pure engine code.
 import { group, panel, label, icon } from './parts.js';
 import { openItemCard } from './itemcard.js';
@@ -14,7 +16,6 @@
 const hex = (s) => parseInt(s.slice(1), 16);
 const call = (v, ...args) => (typeof v === 'function' ? v(...args) : v) || [];
 const one = (v, ...args) => (typeof v === 'function' ? v(...args) : v) || null;
-const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] !== undefined ? String(v[k]) : ''));
 // the question as the strip's two lines, cut at spaces to `cols` characters
 function twoLines(q, cols) {
   const out = ['']; for (const w of String(q).split(' ')) { const l = out[out.length - 1]; if (l && (l + ' ' + w).length > cols) out.push(w); else out[out.length - 1] = l ? l + ' ' + w : w; }
@@ -24,10 +25,11 @@
 /**
  * openItemScreen(engine, spec) — open the item screen; resolves when it closes.
  * spec: {mode?, title, things: () => [{id, icon?, count?}], side?: () => (string|{text, soft})[],
- *        strip: (thing) => [line1, line2], action: (thing) => ({verb, run(ui), ask?} | null), back?,
+ *        strip: (thing) => [line1, line2], action: (thing) => ({verb, run(ui), ask?, grey?} | null),
  *        button?: {label, strip: () => [line1, line2], action: () => ({verb, run(ui), ask?} | null)}}
  * An action's run(ui) may return 'close' (or a promise of it): the screen closes. ui: {close(), redraw()}.
- * back: B's word on the keys line (default texts.itemscreen.back).
+ * verb: the action's word, shown in the box with a capital ("drink" -> "Drink"); grey: shown in the soft ink (it can still be picked,
+ * and its run says why it does nothing, e.g. too little gold).
  */
 export async function openItemScreen(engine, spec) {
   const L = engine.content.layouts.itemscreen;
@@ -53,6 +55,7 @@
   let memo = 0;          // where the cursor was in the grid, for up from the button
   let top = 0;           // the first row shown, when there are more things than places
   let asking = null;     // the action whose question the strip is asking
+  let choosing = null;   // the box of choices: {opts: [{text, grey, look?, o?}], at}
   let busy = false, shut = false, drawId = 0, done;
 
   const cellAt = (k) => [L.grid[0] + (k % cols) * L.pitch, L.grid[1] + Math.floor(k / cols) * L.pitch];
@@ -107,35 +110,39 @@
       dyn.add(label(engine, [x + Math.floor((w - engine.text.width(spec.button.label)) / 2), y + L.button_dy], spec.button.label));
       if (cur === -1) ring(x, y, w, h);
     }
-    // the strip
+    // the strip: two lines, no keys line (A and B need no words)
     let s;
-    if (asking) s = twoLines(asking.ask, L.ask_cols).concat([T.yes_no]);
-    else {
-      if (cur === null) s = [T.nothing, ''];
-      else if (cur === -1) s = call(spec.button.strip);
-      else s = call(spec.strip, things[cur]);
-      s = s.concat(['', '']).slice(0, 2);
-      s.push(keys());
-    }
+    if (asking) s = twoLines(asking.ask, L.ask_cols);
+    else if (cur === null) s = [T.nothing, ''];
+    else if (cur === -1) s = call(spec.button.strip);
+    else s = call(spec.strip, things[cur]);
+    s = s.concat(['', '']).slice(0, 2);
+    s.push('');
     lines.forEach((l, k) => l.set(s[k]));
+    if (choosing) drawChoices();
+  }
+
+  // the box of choices, anchored at the panel's bottom right corner whatever thing it is for
+  function drawChoices() {
+    const B = L.choices;
+    const wide = Math.max(...choosing.opts.map((o) => o.text.length)) + 1;
+    const w = B.pad_x * 2 + wide * 8, h = B.pad_top + choosing.opts.length * B.row + B.pad_bottom;
+    const x = B.right - w, y = B.bottom - h;
+    dyn.add(panel(engine, [x, y, w, h], { style: P.card }));
+    choosing.opts.forEach((o, k) => {
+      const ink = o.grey ? P.soft : undefined;
+      dyn.add(label(engine, [x + B.pad_x, y + B.pad_top + k * B.row], (k === choosing.at ? P.cursor : P.blank) + o.text, ink ? { ink } : undefined));
+    });
   }
 
+  const cap = (v) => (v ? v[0].toUpperCase() + v.slice(1) : v);
+
   // the action under the cursor (the thing's, or the button's), or null
   function actionHere() {
     if (cur === null) return null;
     return cur === -1 ? one(spec.button.action) : one(spec.action, things[cur]);
   }
 
-  // the keys line: "A <verb>   START look closer   B <back>", leaving out what does nothing here
-  function keys() {
-    const parts = [];
-    const a = actionHere();
-    if (a) parts.push(fill(T.keys_a, { verb: a.verb }));
-    if (cur !== null && cur >= 0) parts.push(T.keys_look);
-    parts.push(fill(T.keys_b, { back: spec.back || T.back }));
-    return parts.join(T.keys_gap);
-  }
-
   function finish() {
     if (shut) return;
     shut = true;
@@ -179,6 +186,12 @@
     load();
   }
 
+  // do an action: ask first when it has a question, else run it
+  function act(o) {
+    if (o.ask) { asking = o; draw(); return; }
+    run(o);
+  }
+
   function press(action) {
     if (busy || shut) return;
     // a question in the strip: A runs the action, B drops it; nothing else
@@ -187,14 +200,29 @@
       else if (action === 'b') { asking = null; draw(); }
       return;
     }
+    // the box of choices: up and down move, A picks, B closes it; nothing else
+    if (choosing) {
+      const n = choosing.opts.length;
+      if (action === 'up') { choosing.at = Math.max(0, choosing.at - 1); draw(); }
+      else if (action === 'down') { choosing.at = Math.min(n - 1, choosing.at + 1); draw(); }
+      else if (action === 'b') { choosing = null; draw(); }
+      else if (action === 'a') {
+        const pick = choosing.opts[choosing.at];
+        choosing = null;
+        if (pick.look) look(things[cur]); else act(pick.o);
+      }
+      return;
+    }
     if (action === 'b') { finish(); return; }
     if (['up', 'down', 'left', 'right'].includes(action)) { move(action); draw(); return; }
-    if (action === 'start' && cur !== null && cur >= 0) { look(things[cur]); return; }
     if (action === 'a') {
+      if (cur === null) return;
       const o = actionHere();
-      if (!o) return;
-      if (o.ask) { asking = o; draw(); return; }
-      run(o);
+      if (cur === -1) { if (o) act(o); return; }
+      // one choice (no action): A looks; more: the box, Look first
+      if (!o) { look(things[cur]); return; }
+      choosing = { at: 0, opts: [{ text: T.look_choice, look: true }, { text: cap(o.verb), grey: !!o.grey, o }] };
+      draw();
     }
   }
 
```
