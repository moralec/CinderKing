# Step 291: the journal over the whole screen

Feature: **journal** (a new file, about 60 lines)

**The change** (mock-ups `quest-suggested-v3.png` and `chapters-suggested-v1.png`). Today (since CK77) A on Quest
opens the menu's small Quest page (js/menupage.js: `MenuPage.on = 'Quest'`, `QUESTS` and the main quest's line). From this step **A on Quest opens the journal over the whole screen** (the game's 8 px font):

| where (x, y) | what is drawn |
|---|---|
| 12, 10 and ending at x 244 | `JOURNAL` (soft) and `B: back` (soft, right-aligned) |
| 12..244, 22..46 | (the faces: step 292) |
| rule at y 52 | |
| the chapter's quest | a dark band 12, 56, 232 x 26 (0x203020); in it the label at 84, 60 (`#a8c0a0`) and the title at 84, 71 (`#f8f8e8`); then a red square 12, 89 (6 x 6, 0xc03828) and `Where I am` at 22, 88 (red `#c03828`); the page at 12, 100 |
| any other quest | the red square 12, 59 and the quest's name at 22, 58 (red); the page at 12, 70 |

The page wraps at 232 px with 3 px between rows, in ink; a quest done in the soft colour. Left and right change quest in the order of
`Journal.list()` and stop at the ends; up and down do nothing. B goes back to the Start menu (the cursor on Quest); START closes
everything. No status bar and no menu are drawn under the journal. Every page of `data/journal.json` fits (a chapter's 7 rows, another
quest's 9).

**Files.** `js/journalpage.js` (new), `index.html` (its tag just before the tag of `js/title.js`, after `js/journal.js`).

**Do.** `js/journalpage.js`, exactly this shape:

```
const JournalPage = { on: false, i: 0, box: null, t: {} };

JournalPage.open = function () { JournalPage.on = true; JournalPage.i = 0; JournalPage.draw(); };
JournalPage.close = function () {
  JournalPage.on = false; JournalPage.draw();
  if (G.menuOpen) Menu.draw();
};
JournalPage.move = function (d) {
  const dx = DIRS[d][0], n = Journal.list().length;
  if (!dx) return;
  JournalPage.i = Math.max(0, Math.min(n - 1, JournalPage.i + dx));
  JournalPage.draw();
};

JournalPage.draw = function () {
  if (!JournalPage.box) return;
  JournalPage.box.setVisible(JournalPage.on);
  if (!JournalPage.on) return;
  Menu.box.setVisible(false);
  const t = JournalPage.t, list = Journal.list();
  JournalPage.i = Math.max(0, Math.min(list.length - 1, JournalPage.i));
  const q = list[JournalPage.i], ch = Journal.chapter(), main = q === ch.quest, done = Tales.status(q) === 'done';
  const y = main ? 88 : 58;
  t.band.clear();
  if (main) t.band.fillStyle(0x203020).fillRect(12, 56, 232, 26);
  t.band.fillStyle(0xc03828).fillRect(12, y + 1, 6, 6);
  t.label.setText(main ? ch.label : '').setVisible(main);
  t.title.setText(main ? ch.title : '').setVisible(main);
  t.head.setText(main ? 'Where I am' : q.name).setPosition(22, y);
  t.body.setText(Journal.text(q)).setPosition(12, y + 12).setColor(done ? IC.soft : IC.ink);
};

UI_BUILD.push(function (ui) {
  const g = ui.add.graphics();
  g.fillStyle(0x203020).fillRect(0, 0, 256, 192);
  panel(g, 4, 4, 248, 184);
  g.lineStyle(1, 0x203020).lineBetween(12, 52, 244, 52);
  const t = { band: ui.add.graphics() };
  const top = txt(ui, 12, 10, 'JOURNAL', IC.soft), back = txt(ui, 244, 10, 'B: back', IC.soft).setOrigin(1, 0);
  t.label = txt(ui, 84, 60, '', '#a8c0a0');
  t.title = txt(ui, 84, 71, '', '#f8f8e8');
  t.head = txt(ui, 22, 88, '', '#c03828');
  t.body = txt(ui, 12, 100, '').setLineSpacing(3).setWordWrapWidth(232);
  const box = ui.add.container(0, 0, [g, t.band, top, back, t.label, t.title, t.head, t.body]);
  box.setDepth(12).setVisible(false);
  JournalPage.box = box;
  JournalPage.t = t;
});

Modes.add({ name: 'journal', z: 90,
  on: () => JournalPage.on,
  dir: d => JournalPage.move(d),
  a: () => {},
  b: () => JournalPage.close(),
  start: () => { JournalPage.close(); Menu.close(); }
});

wrap(Menu, 'select', old => () => {
  if (Menu.focus < 0 && MENU_OPTS[Menu.i] === 'Quest') { JournalPage.open(); return; }
  return old();
});
wrap(Menu, 'draw', old => () => { old(); JournalPage.draw(); });
wrap(Menu, 'close', old => () => { JournalPage.on = false; return old(); });
wrap(Hud, 'on', old => () => old() && !JournalPage.on);
```

**Contract.** `JournalPage` = `{ on, i, box, t, open(), close(), move(d), draw() }` with `t.band`, `t.label`, `t.title`, `t.head`, `t.body`;
the mode `journal` (z 90). A new game: `PROLOGUE`, `A Small Place`, `Where I am`, the page `Old Orwyn by the pond looked as if he wanted a
word with me. ...`. With chapter 1 at step 2, the rats begun, the shepherd done: right = `Rats in the Kettle`, right = `The Missing
Shepherd` (soft), right = `Lost Things` (soft), right = the same.

**Traps.**
1. The square is drawn (graphics), not a letter: the font has no square.
2. `Menu.box.setVisible(false)` in `draw`; wrap `Menu.draw` and draw the journal after it.
3. Wrap `Menu.select` (this file is loaded after js/menupage.js: the outermost wrap) and open the journal only when `Menu.focus < 0`
   and the entry is `Quest`, returning **before** `old()`: then js/menupage.js never sets `MenuPage.on = 'Quest'`, so its small page
   is not drawn under the journal and B lands on the list. Do not edit js/menupage.js (Party and Map keep its page).
4. Do not change the menu's own Quest text (js/pages.js): `ui.layout.quest` reads it.

**Acceptance test.** `node plans/ck80b-quest-journal/tests/chunk-291.mjs` (about 4 min): the prologue's page, B, a game with four quests
(each page's words, places, colours, the band, the square), left and right, every page of the data fitted into the real text, START;
A on Party still opens its own page; then the suite's `ui.menu.pages`, `ui.layout.quest` (must pass), `ui.status.values`, `ui.items.list` and the core.
