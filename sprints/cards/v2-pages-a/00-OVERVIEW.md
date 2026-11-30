# Engine v2, card PA (milestones M2-M4, pages): saves, the title, the Start menu (steps 640-646)

Steps 640-641 write `core/store.js` (APPENDIX-D page D14, DESIGN 7.4): the save key and version, whether there is a save, writing one
through a storage object (never `localStorage` itself), and reading it back upgraded step by step, with ids the content no longer has
dropped and listed. Steps 642-643 write `pages/title.js` (D29): the title the author approved (board/designs/screen-320/title.png:
the box art at the left, the tagline, New game / Continue / Credits, sparks rising so the title moves) and the credits. Steps 644-646
write `pages/menu.js` (D25): the Start menu the author approved (ref-menu.png: the entries top right, a help line along the bottom),
which opens every page through `engine.pages`, the Journal page (the line for now, each quest's text and notes, in rows, scrolling)
and the Save page. Write only the file each step names.

Every page follows one contract (written on each step's page): it pushes its own mode, hides the HUD, draws on the layer `'page'`
with `pages/parts.js` in one group, and on closing frees it, pops its mode and shows the HUD again when the walking mode is on top.

The card's little game tree `plans/v2-pages-a/assets/game/` holds the layout numbers (read off the approved pictures), the engine's
words (`data/texts.json`), a few items, a test pack with the Prologue's quests and journal, the title art (160x240, cut from the
approved title) and the bitmap font. Every step is tested in Node with stand-ins (`tests/fakes.mjs`); 643 and 646 also in headless
Chromium on the test stage `assets/stage.html` with the real base files (card V2BA) and `pages/parts.js` (card V2WB), through the
suite's harness and driver (`tests/browser.mjs`), compared at points with the approved pictures.
