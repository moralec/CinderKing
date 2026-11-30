# Engine v2, card JF (the journal with faces): a row of faces, one quest a page, Rowan's own page, no line twice (steps 778-780)

The author, 27 Nov: "how about the quests with faces"; and the journal's bug, his screenshot `assets/journal-twice.png`: the current
quest's words printed twice, once under the "Quest" heading as the `now` line and again under the quest. The design is approved in
the old game (board card CK-80, "Quest journal deep dive": the journal as a book, a row of faces across the top (the person who gave
each quest), the selected one framed, Left/Right change quest, the page a short summary in Rowan's own words with the notes, done
quests at the end of the row, faded; the picture `assets/quest-suggested-v3.png`, the old 256x192 screen at 3x). Its numbers x1.25
for the 320x240 screen; titles and headings in the approved brown `#8a4a1c` (the author, 27 Nov: "brown is approved"); the frame in
the mock-up's red.

Step 778 is data (`texts.journal.back` "B: back", `.now` "Where I am" (card CK-84), the new `layouts.journal`). Steps 779-780 rewrite
`openJournal` in `pages/menu.js` (D25): the faces and the quest pages (779), Rowan's own page for a `now` line that is no quest's
words, the journal opening on the quest in hand, Up/Down scrolling (780). The data already has what the faces need: every quest of
`pack.quests` has a `giver` in `cast.people` with portraits. `openMenu` and `openSave` are not touched.

Step 778 is tested in Node; 779 in Node with stand-ins on the build folder's own data (`tests/engine.mjs`); 780 also in headless
Chromium on the real game (`test/review/_game.mjs`), compared with the approved picture at points of the panel, the back and the
rule, and the frame's and the heading's colours.
