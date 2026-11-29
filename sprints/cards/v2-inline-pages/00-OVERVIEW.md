# Card V2IP: the character sheet and the bookshelf inline (two steps: pages/sheet.js, pages/reader.js)

The author, 29 Nov: "Let's draw all inline" (board/designs/inline-all), "Yes expect for he menu. Let's keep that one a partial floating
one", "And journal let's keep the old view with faces please", "Lets also remove any 'B: Back' messages as this is universal".
Card V2IS/V2IN made the item screen's frame (pages/itemscreen.js: a ground, a panel with a capitals title, a bottom strip). This card
puts the two other full screens in the same frame, drawn with the same parts (`panel`, `label` from pages/parts.js), and drops every
keys line they print:

| step | file | screen | panel | strip |
|---|---|---|---|---|
| 895 | pages/sheet.js | ROWAN, RANGER | face, level, HP and XP bars, six scores, attack / damage / armor class / speed | "Level 1. 215 XP to level 2." |
| 896 | pages/reader.js (drawShelf only) | THE BOOKSHELF | one row a book: cursor, little cover, title | the chosen book's line |

Not in the card: the Start menu (stays floating, as approved); the journal (menu.js) keeps its v1 faces view: the inline frame would
change that view, so it is left alone and only its "B: back" word is emptied in data; the open book keeps its spread.

**Data (install BEFORE queuing, from game-v2/):** `python3 ../sprints/cards/v2-inline-pages/data-proposal/install.py .` adds
layouts.character and layouts.book.bookshelf (new keys: layouts.sheet and layouts.book.shelf stay for today's code; tidy later), adds
texts.sheet.labels / speed_value / strip / strip_max, sets texts.book.shelf "THE BOOKSHELF", and empties the keys words:
texts.sheet.foot, texts.book.open, texts.book.hint, texts.journal.back. Idempotent; keeps each file's own indent; only those keys move.

Reference diffs: `sheet.diff`, `reader.diff` (built and run on a scratch copy; nothing in game-v2/ was changed).
Screens (real game, 960x720): `shots/before-sheet.png`, `shots/before-shelf.png` → `shots/ref-sheet.png`, `shots/ref-shelf.png`,
`shots/ref-shelf2.png` (cursor on the second book); the approved drawing `shots/approved-inline-all.png`.

**Breaks by design** (all check the old sheet or shelf: its words, frame, positions, or a layout staged from an older card's data):
- Sheet: steps 650, 651, 652 (v2-pages-b), 803 (small-fixes-a: heading "Rowan, Ranger" at 92,16), r28-sheet-title-menu and r30-pages-browser
  (both stage content without layouts.character, so openSheet throws on it).
- Shelf: steps 795, 796, 797 (v2-book-reader and v2-shelf-redraw: the brown frame and paper; the hint "B: close   </>: turn"), 862
  (book-pics: looks for "The bookshelf"), r29-shop-reader (the cursor at the old row height), r51-library-real (looks for the hint).
- Still pass: steps 644, 646, 699, 782, 870; r31-pages-real; r46-journal-faces-real.
These are old landed step tests and review scripts; whether to retire them or rewrite them for the new frame is the main session's call.
