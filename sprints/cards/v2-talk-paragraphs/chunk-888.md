# chunk-888: core/textfit.js and systems/talk.js — at most two flush paragraphs, a gap between

Change only core/textfit.js and systems/talk.js. Keep the words Phaser, window and document out of both files (not even in a
comment); named exports only.

**core/textfit.js**
- Add the named export `paragraphRows(text, cols, colsWide, besideRows)` returning `[{text, indent: false, gap}]`:
  - empty or blank text: `[]`;
  - split sentences with the same pattern as `rows()` (`/[^.!?]+[.!?]+["')]*|[^.!?]+$/g`, or the whole text when it matches
    nothing), trim, drop empty pieces, and join a piece that starts with a lower-case letter to the sentence before;
  - 1 or 2 sentences: each is a paragraph. 3 or more: two paragraphs, `sentences[0..k)` and `sentences[k..n)` joined with one space,
    for the k in 1..n-1 with the smallest |letters of the first − letters of the second| (letters = the joined string's length);
    on a tie the smaller k;
  - each paragraph flows: words (split on whitespace) are added to the row while `row + ' ' + word` fits the limit, else the row is
    pushed and the word starts the next; the limit is `cols` while fewer than `besideRows` rows have been pushed (counting every
    row of the page, both paragraphs), else `colsWide`; a word longer than the limit is a row of its own;
  - `gap` is true only on the first row of the second paragraph.
- `rows()` is unchanged.
- `fitPage` lays the text with `paragraphRows` instead of `rows(..., true)`, and the head becomes
  `max(face when drawn, rows × row + (rows with gap) × (measure.gap || 0))`. Everything else as today.

**systems/talk.js** (drawPage)
- Work out each row's y once: rows `measure.row` apart from `top + layout.text_y`, plus `measure.gap || 0` above a row whose `gap`
  is true. Both draw paths (the game message's and the person's) use it; neither adds `layout.indent` any more.
- The head under which the rule and the replies sit counts the gap pixels as fitPage does.

Test: `node plans/v2-talk-paragraphs/tests/step-888.mjs`.

Reference:

```diff
--- a/core/textfit.js
+++ b/core/textfit.js
@@ -85,6 +85,58 @@
 }
 
 /**
+ * Lay a talk page out as at most two flush paragraphs (the author, 29 Nov: "Flush with a gap, but keep all conversations maximum
+ * two paragraphs. for longer ones ... we join so its 2x Flowing"). Sentences split as rows() splits them; one sentence is one
+ * paragraph, two are one each, three or more are joined into two at the sentence boundary that makes the two closest in letters
+ * (the earlier boundary on a tie). Each paragraph flows: words wrap where the row ends, no indent.
+ * @param {string} text
+ * @param {number} cols      letters in a row beside the face
+ * @param {number} colsWide  letters in a row under the face (or with no face)
+ * @param {number} besideRows rows that sit beside the face
+ * @returns {{text: string, indent: boolean, gap: boolean}[]}  gap: true on the first row of the second paragraph
+ */
+export function paragraphRows(text, cols, colsWide, besideRows) {
+  if (!text || text.trim() === '') return [];
+  const pieces = (text.match(/[^.!?]+[.!?]+["')]*|[^.!?]+$/g) || [text]).map((p) => p.trim()).filter((p) => p.length > 0);
+  if (pieces.length === 0) return [];
+  const sentences = [];
+  for (const piece of pieces) {
+    if (piece[0] >= 'a' && piece[0] <= 'z' && sentences.length > 0) sentences[sentences.length - 1] += ' ' + piece;
+    else sentences.push(piece);
+  }
+  let paragraphs;
+  if (sentences.length <= 2) {
+    paragraphs = sentences;
+  } else {
+    const len = (list) => list.join(' ').length;
+    let best = 1;
+    for (let k = 2; k < sentences.length; k++) {
+      const d = Math.abs(len(sentences.slice(0, k)) - len(sentences.slice(k)));
+      const b = Math.abs(len(sentences.slice(0, best)) - len(sentences.slice(best)));
+      if (d < b) best = k;
+    }
+    paragraphs = [sentences.slice(0, best).join(' '), sentences.slice(best).join(' ')];
+  }
+  const result = [];
+  paragraphs.forEach((para, p) => {
+    let line = '';
+    let first = true;
+    const limit = () => (result.length < besideRows ? cols : colsWide);
+    for (const word of para.split(/\s+/).filter((w) => w.length > 0)) {
+      if (line === '') line = word;
+      else if (line.length + 1 + word.length <= limit()) line += ' ' + word;
+      else {
+        result.push({ text: line, indent: false, gap: p > 0 && first });
+        first = false;
+        line = word;
+      }
+    }
+    if (line !== '') result.push({ text: line, indent: false, gap: p > 0 && first });
+  });
+  return result;
+}
+
+/**
  * Does a conversation page fit inside the talk box?
  * @param {{name: string|null, text: string, replies?: string[], face: boolean}} page
  * @param {{cols_beside: number, cols_wide: number, rows_beside: number, row: number, reply: number, face: number, pad_top: number, pad_bottom: number, pad_replies: number, min_height: number, bottom: number, top_min: number}} measure
@@ -101,7 +153,8 @@
     const colsWide = measure.cols_wide;
     // With the face, the name (when there is one) takes one of the rows beside it; a nameless page keeps them all.
     const besideRows = withFace ? measure.rows_beside - (name ? 1 : 0) : 0;
-    const textRows = rows(text, cols, colsWide, besideRows, true);
+    // At most two flush paragraphs, `measure.gap` pixels between them (card V2PG)
+    const textRows = paragraphRows(text, cols, colsWide, besideRows);
 
     // Build result rows: name first, then text rows
     const resultRows = [];
@@ -114,7 +167,8 @@
 
     // head = max(face height when drawn, total result rows × row)
     const totalRows = resultRows.length;
-    const head = Math.max(withFace ? measure.face : 0, totalRows * measure.row);
+    const gaps = resultRows.filter((r) => r.gap).length * (measure.gap || 0);
+    const head = Math.max(withFace ? measure.face : 0, totalRows * measure.row + gaps);
 
     // height
     let height;
--- a/systems/talk.js
+++ b/systems/talk.js
@@ -144,6 +144,10 @@
     // For game messages, always at wide_x.
     const nameInk = name != null && layout.name_ink ? hex(layout.name_ink) : ink;
     const isHero = who === cast.hero.id;
+    // Each row's y: rows `row` apart, plus `measure.gap` above the second paragraph (card V2PG: at most two flush paragraphs)
+    const gapPx = measure.gap || 0;
+    const rowY = [];
+    fit.rows.reduce((y, row, i) => { const at = y + (row.gap ? gapPx : 0); rowY[i] = at; return at + measure.row; }, top + layout.text_y);
     if (isGame && G) {
       // Game message: process all rows together so brackets spanning rows work correctly.
       const ink = hex(G.ink);
@@ -152,8 +156,8 @@
       let offset = 0;
       let inBracket = false;
       fit.rows.forEach((row, i) => {
-        const x = rowXForIndex(i) + (row.indent ? layout.indent : 0);
-        const y = top + layout.text_y + i * measure.row;
+        const x = rowXForIndex(i);
+        const y = rowY[i];
         const rowText = row.text;
         // Determine bracket state at start of this row.
         // Walk the full text up to this row's start to find bracket state.
@@ -203,15 +207,15 @@
     } else {
       fit.rows.forEach((row, i) => {
         // For hero (Rowan) with face, rows beside face start at wide_x; others at text_x.
-        const x = (fit.face && i < measure.rows_beside && !isHero ? layout.text_x : layout.wide_x) + (row.indent ? layout.indent : 0);
-        handles.push(engine.text.write('box', x, top + layout.text_y + i * measure.row, row.text, { ink: i === 0 && name != null ? nameInk : ink }));
+        const x = fit.face && i < measure.rows_beside && !isHero ? layout.text_x : layout.wide_x;
+        handles.push(engine.text.write('box', x, rowY[i], row.text, { ink: i === 0 && name != null ? nameInk : ink }));
       });
     }
 
     if (replies.length === 0) return null;
 
     // The head is whichever is taller, the face or the rows; the rule and replies sit under it.
-    const head = Math.max(fit.face ? measure.face : 0, fit.rows.length * measure.row);
+    const head = Math.max(fit.face ? measure.face : 0, fit.rows.length * measure.row + fit.rows.filter((r) => r.gap).length * gapPx);
     const base = top + measure.pad_top + head;
     const replyInk = isGame && G ? hex(G.ink) : hex(layout.rule.ink);
     handles.push(engine.draw.rect('box', layout.rule.x, base + layout.rule.gap, layout.rule.w, 1, isGame && G ? hex(G.ink) : hex(layout.rule.ink)));
```
