# Step 292: the row of faces

Feature: **journal** (a new file, about 35 lines)

**The change** (mock-up v3: "the quests as a row of faces across the top (the person who gave each one), the selected one framed"; done
quests "faded, at the end of the row"). Across the top of the journal, one face for each quest of `Journal.list()`, 24 x 24 at x = 12 +
28 j, y 22: a painted person (`People.has(giver)`) by the head of the standing frame (frame 1 of the 48 x 48 sheet, origin 0, 0 at x - 12,
18, cropped 12, 4, 24, 24); anyone else by the map sprite of `DB.world.npcs` (`dun`, or `town` for that sheet; its frame; scale 1.5; its
`tint`). The chosen quest's face is framed in red (2 px, 0xc03828, the square x - 2, 20, 28 x 28). A quest done: alpha 0.4. At most eight
faces: the row starts at `max(0, JournalPage.i - 7)`, so the chosen one is always in view.

**Files.** `js/journalfaces.js` (new), `index.html` (its tag just before the tag of `js/title.js`, after `js/journalpage.js`).

**Do.** `js/journalfaces.js`, exactly this shape:

```
Journal.face = function (q) {
  const id = q.giver;
  if (People.has(id)) return { key: People.key(id), frame: 1, painted: true, tint: null };
  const n = DB.world.npcs.find(p => p.id === id), sp = n && n.sprite;
  if (!sp) return null;
  return { key: sp.sheet === 'town' ? 'town' : 'dun', frame: sp.frame, painted: false, tint: sp.tint ? parseInt(sp.tint.slice(1), 16) : null };
};

wrap(JournalPage, 'draw', old => () => {
  old();
  const t = JournalPage.t;
  if (!t.faces || !JournalPage.on) return;
  const list = Journal.list(), first = Math.max(0, JournalPage.i - 7);
  t.frame.clear();
  t.faces.forEach((s, j) => {
    const q = list[first + j], f = q && Journal.face(q);
    if (!f) { s.setVisible(false); return; }
    const x = 12 + 28 * j;
    s.setTexture(f.key, f.frame).setVisible(true).setAlpha(Tales.status(q) === 'done' ? 0.4 : 1);
    if (f.painted) s.setScale(1).setCrop(12, 4, 24, 24).setPosition(x - 12, 22 - 4);
    else s.setScale(1.5).setCrop().setPosition(x, 22);
    if (f.tint != null) s.setTint(f.tint); else s.clearTint();
    if (first + j === JournalPage.i) t.frame.lineStyle(2, 0xc03828).strokeRect(x - 2, 20, 28, 28);
  });
});

UI_BUILD.push(function (ui) {
  const t = JournalPage.t;
  t.faces = [];
  for (let j = 0; j < 8; j++) t.faces.push(ui.add.sprite(12 + 28 * j, 22, 'dun', 0).setOrigin(0, 0).setVisible(false));
  t.frame = ui.add.graphics();
  JournalPage.box.add([...t.faces, t.frame]);
});
```

**Contract.** `Journal.face(q)` = `{ key, frame, painted, tint }` (or null); eight sprites `JournalPage.t.faces` and the frame's graphics
`JournalPage.t.frame` in the journal's box. A new game: one face, Orwyn (`ppl-orwyn`, frame 1), framed. Four quests: Elder Maren, Pella
(painted), Tam Oatley (`dun` 85, 1.5x, faded: done), Orwyn (faded); right moves the frame. Every side quest begun, right x10: the row has
moved on and the 8th face is framed.

**Traps.**
1. A sprite's crop is in the frame's own pixels: `setCrop(12, 4, 24, 24)` with origin 0, 0 at (x - 12, 18) shows the face at x..x+24,
   22..46. `setCrop()` with no arguments removes it for the small sprites.
2. `clearTint()` when the person has no tint (a sprite is reused for another face).
3. Add the sprites and the frame to `JournalPage.box`, so they hide with the journal.

**Acceptance test.** `node plans/ck80b-quest-journal/tests/chunk-292.mjs` (about 4 min): each face's picture, place and scale, faded or
not (read from the screen), the red frame, the row past eight; then the suite's `ui.menu.pages` (must pass), `ui.layout.quest`,
`ui.items.list` and the core.
