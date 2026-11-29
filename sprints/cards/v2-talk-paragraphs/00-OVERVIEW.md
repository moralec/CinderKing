# Card V2TP: a talk page is at most two flush paragraphs, with a gap (one step: core/textfit.js, systems/talk.js)

The author, 29 Nov, choosing option D of the mock (https://claude.ai/artifact/1occhiYmGakXEPDVo5FYoW): "lets move to Flush with a
gap, but keep all conversations maximum two paragraphs. for longer ones e.g mabel fenn, we join so its 2x Flowing".

Today every sentence starts a new row and its wrapped rows hang in by one letter (`layout.indent`). After step 888:

- A page's sentences (split exactly as `rows()` splits them, the lower-case join included) make at most two paragraphs: one sentence
  is one paragraph, two are one each, three or more are joined into two at the sentence boundary that makes the two closest in
  letters (the earlier boundary on a tie).
- Each paragraph flows: words wrap where the row ends; no indent, no letter lost.
- `layouts.talk.measure.gap` pixels (5, about half a row) sit between the two paragraphs; the box height, the rule and the replies
  count them. Rows keep today's widths beside the face and under it.
- Game messages (no speaker, the dark box) follow the same rule.
- `rows()` stays exactly as it is: pages/menu.js, pages/items.js, pages/reader.js and core/itemfacts.js use it.

Before / after (the real game, 960 x 720): before-shot-*.png / reference-shot-*.png (Mabel, Rowan, Old Hollis).

Data: run `python3 <card>/data-proposal/install.py` in the build folder before queuing (adds `talk.measure.gap = 5`; today's
engine never reads it).

Tests that change by design once it lands (they pin the old sentence-per-row, hanging rows):
- step-421 (v2-core-c, the golden fitPage table) and step-801 (v2-small-fixes-a, fitPage "as before"): supersede.
- test/review/r6-textfit.mjs: "no face: 29 letters a row" wants ['Brindlemere has stood by its', 'pond for three hundred', 'years.'],
  height 47; flowing gives ['Brindlemere has stood by its', 'pond for three hundred years.'] (a continuation row no longer loses a
  letter), height 44 (the box's min_height).
