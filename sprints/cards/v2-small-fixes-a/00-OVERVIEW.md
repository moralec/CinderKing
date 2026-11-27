# Engine v2, card SF-A (small fixes, round 1, part A): run with B, the name in brown, page titles in brown, no one-letter indent on pages (steps 800-806)

The author's first playtest of the new engine (board card CK-163, 27 Nov). Four of its points are this card:

- **Hold B to run** (author: "Hold B to run in the map makes sense"; CK-163 proposal: "holding B on the map makes Rowan run (twice the
  walking speed); B does nothing else on the map"). While B is held (a key of B, X or Escape, or the pad's B, button 1) each step on
  the map takes half the time (`config.WALK_MS / 2`), and with an arrow held too he keeps running cell after cell.
- **The speaker's name in brown** (author: "brown is approved": option B of `assets/talk-name-mockups.png`, the name in the frame's
  brown `#8a4a1c`; nothing else of the box changes).
- **Page titles in the same brown**: the Party sheet's heading ("Rowan, Ranger"), the Items and Gear titles, the shop's Buy / Sell.
  Not here: the journal (card V2JF draws its own brown title), the book reader and the cover (card V2BR, V2CH), the Items section
  headings and item icons (card V2IC).
- **No wrapped line one letter in on a page** (`assets/book-reader.png`: the blurb's "spine." starts one letter in). The shared cause is
  `core/textfit.js` `rows()`: it is the talk box's arithmetic (D6: "a long sentence goes on in indented rows", from `tools/story/fit.py`),
  and every page that wraps text (the book reader, the journal, the cover's chronicle, the Items notes, `core/itemfacts.js`) calls it
  as `rows(text, cols, cols, 0)` and adds `layouts.<page>.indent` to a row marked `indent`. The fix is in `rows()`: a fifth argument
  `hang`, default `false` (every row flush and the whole width); `fitPage` (the talk box) passes `true`, so the talk box is unchanged
  and its golden pages hold. Every page is fixed at once, whichever card rewrites it, with no page touched. ("Put it back" one letter
  left of the chapters is the reader's own layout: card V2BR.)

Step 800 is data (`layouts.parts.title_ink`, `layouts.talk.name_ink`). 801 `core/textfit.js`; 802 `systems/talk.js`; 803 the three
pages' titles (`pages/sheet.js`, `pages/items.js`, `pages/shop.js`); 804 `input.js` part 3 (`down(action)`: is it held now?); 805
`systems/actors.js` (`step(who, dir, ms)`: a step may take a given time); 806 `systems/walk.js` (running). Every other file exists and is
reviewed: change only the file each step names. All steps are tested in Node (stand-ins, the build folder's own data and map files).

**Spec changes to fold into APPENDIX-D** (after the card): D6 `rows(text, cols, colsWide, besideRows, hang = false)` (flush unless
`hang`; `fitPage` hangs); D16 `step(who, dir, ms)`; D35 `down(action)`; D17 B held runs (`WALK_MS / 2`), B does nothing else; A6
`talk.name_ink`, `parts.title_ink`.
