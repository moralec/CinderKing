# Review 6: engine v2 pages and saving (cards v2-pages-a and v2-pages-b, steps 640-646 and 650-660)

Date 27 Nov 2026. Scratch copy: `~/Work/cinder-review/pages-1/`. It is a fresh copy of `game-v2/`, with the cards `v2-*` in
`plans/` and `node_modules` from `walk-1`. Nothing in `game-v2/`, `localAI/` or git was touched. The whole diff is in
`test/review/fixes.diff`, with paths prefixed `pages-1/`. It covers the seven reviewed files, five new tests and two card tests
(C1 below). It applies cleanly to the pristine files (`patch -p0`).

**Tests.** On the original code, every landed step test and every review test passed: 128 of 128 (v2-core-a to f, v2-base-a/b, v2-walk-a/b, v2-talk-a/b, v2-pages-a/b, with the superseded ids skipped, and r1 to r25). I added five review tests,
`test/review/r26-store.mjs` to `r30-pages-browser.mjs`. All five fail on the original code (45 failed checks in all: r26 21, r27 6, r28 10, r29 6, r30 2. In r30, the original froze the tab on Gear) and pass on the fixed copy.
After the fixes, 133 of 133 pass, including the two amended card tests (C1). r30 runs headless Chromium on card v2-pages-b's stage, with the real drawing layer and real keys. The
v2-pages-a layouts and words are added, so the menu, journal, title and credits open there too. To run the new tests from the folder:
`for t in test/review/r2[6-9]*.mjs test/review/r30*.mjs; do node $t; done`.

**How the pages were tested.** No page is wired into `main.js` yet (card v2-m4-a does that), so each page is opened through its own
`open...` function:
- In Node, on the cards' engines (`plans/v2-pages-*/tests/engine.mjs` and `fakes.mjs`), with the real core files.
- In Chromium, on the card's stage, with the real `gfx/` and `input.js`.

r30 opens, uses and closes each page with real keys: sheet, items, gear, shop, book, cover, the menu with every entry, title and
credits. After each one it checks four things:
- The `page` layer holds as many objects as before.
- The scene holds as many children as before.
- `draw.drawn()` and `text.drawn()` are empty.
- The walk mode is on top again.

All ten pages leave nothing behind after the fixes.

## Verdicts

| File | Verdict |
|---|---|
| `core/store.js` | **fix** (F5, F6). Versioning, upgrades and the drop lists are right |
| `pages/title.js` | **fix**, small (F8, F11). Entries, wrap, sparks and credits are right |
| `pages/menu.js` | **fix** (F9, F10). The menu, its HUD rule and Save are right |
| `pages/sheet.js` | **fix** (F3, F4, F11). Matches `ref-party.png` |
| `pages/items.js` | **fix** (F1, F2, F12). The two worst faults of the review |
| `pages/shop.js` | **fix**, small (F13). Buy, sell, gold and the question are right |
| `pages/reader.js` | **fix**, small (F7, F14). The three books open, and every page fits |

No file needs a redo. D0 holds after F4: named exports only, no Phaser or browser things, and every import is on the card's list.
Before F4, the sheet's right column held English words.

The card tests missed the worst faults for these reasons:
- No test opened Gear with nothing to wear (F1).
- No test item was a potion without `effect.heal`. The real Moonpetal Draught is one (F2).
- No test pressed a key while a picture was loading (F3, F7, F8).

## Findings

**F1. High: Gear freezes the game when nothing can be worn.** `buildEntries` pushed the Bag heading before it filtered the bag down to
gear. Take a bag holding only a potion and a note, with nothing worn: that is Rowan at the start of the Prologue. The list is then one
heading, and the opening loop `while (isHeading[cursor]) list.move(1)` wraps round to the heading for ever. In Chromium the tab stops
answering (r30: "evaluate timeout"), and in Node the process hangs (r27 kills it after 5 s). With worn gear and no bag gear, a Bag
heading with nothing under it was shown. *Fix:* the heading is pushed only when a row follows it. The opening uses the bounded
`skipHeadings`. *Test:* r27, r30.

**F2. High: A on the Moonpetal Draught throws.** In the real `data/items.json` it is `kind: "potion"` with no `effect`. It is a quest
thing that Rowan returns to Orwyn. The hint says "A: drink", and A throws `Cannot read properties of undefined (reading 'heal')` (r30
catches it as a page error). Had it carried another effect, A would have used up a quest item for nothing. *Fix:* a potion is
drinkable only when `effect.heal` is a dice string. Any other potion gets `T.do.none`, and A does nothing. *Test:* r27, r30.

**F3. Medium: B while the sheet loads leaves the sheet on the screen for good.** The portrait and the coin are awaited. A B during
those awaits closed the page: the group was destroyed, the mode popped and the promise resolved. The rest of the sheet was then drawn
into the freed group, and it stayed over the map. Measured: 21 texts and 7 drawings left after closing. Card 650 says "keys pressed
before the drawing has finished are ignored". *Fix:* a `drawn` flag. *Test:* r28.

**F4. Medium: the sheet's right column ignores `texts.sheet`.** It wrote the literals `Attack +${d.attack}`, `Damage`, `Armor Class` and
`Speed ... ft` instead of `attack_row`, `damage_row`, `ac_row` and `speed_row`. That breaks D0 (no words in code). A negative attack
read `"Attack +-2"`. *Fix:* the four templates are used, and the attack is signed like the modifiers. *Test:* r28.

**F5. Medium: a broken but parseable save crashes or half-loads.** `readSave` checked only the version:
- `"bag": "x"` threw a TypeError on `delete` (modules are strict).
- `{"save": 2}`, `"hero": null`, `"at": "brindlemere"`, gold `"15"` or `-1`, a count of 0, `flags: {}` and `rng: 1.5` each came back as a
  state the game would crash on later.
- A version 1 save with no hero came back as `{save: 2, notes, seen}`.
- `hasSave` said true for all of them, so the title would offer a Continue that cannot load.

*Fix:* one internal `parse(text)` is shared by both functions. It parses the JSON, checks the version, upgrades step by step, then
checks A7's keys and their kinds. Both functions answer from it, so `hasSave` is false exactly when `readSave` gives `null`, as card
641 says. *Card change C1:* `step-640` lines 24-25 and `step-642` line 15 seeded `'{"save": 1}'` and `'{"save": 2, "gold": 3}'` as
readable saves. They now seed whole states, with a comment. Card text 640 should say: "a save can be read when ... and it holds A7's
keys of the right kind". *Test:* r26: ten broken saves, each checked for `null` from `readSave` and `false` from `hasSave`.

**F6. Low: a quest only in `notes` is dropped silently.** Card 641 says to list it once as `quest:<id>`. *Fix:* it is listed. *Test:*
r26.

**F7. Medium: the cover lets the map have the keys while its picture loads.** `openCover` pushed its mode and hid the HUD only after
`await loadImage`. For that time the arrows walked Rowan on the map under the cover, and the HUD stayed up. In the real game, a cover
opens from a script on the map. *Fix:* the mode is pushed first, and keys are ignored until the cover is drawn. If the picture fails
to load, the page undoes itself and rejects, naming the cover and the file. *Test:* r29.

**F8. Medium: a key while the title's art loads throws.** The mode is pushed before `await icon(...)`. A key in that time reached
`cursor` and `entries` before their `let` and `const` lines ran. That is a ReferenceError (`Cannot access 'cursor' before
initialization`) out of `input.press`, at boot. *Fix:* a `ready` flag. *Test:* r28.

**F9. Medium: the journal does not cut notes into rows.** Card 645 says "then the rows of each of its notes". The code pushed each note
as one line, so a note longer than 36 letters ran off the panel. *Fix:* each note goes through `rows(note, cols, cols, 0)`, and its
indents are kept. *Test:* r28.

**F10. Medium: the menu answers keys while a page it opened is still opening.** A page that pushes its mode after an await (the cover
did, F7) let keys reach the menu in that time:
- A second A opened a second page.
- A B popped the menu from under the page.
- A page that threw left the menu with nothing drawn.

Card 644 says such keys do nothing. *Fix:* a `busy` flag around the awaited page. The menu is redrawn in a `finally`. *Test:* r28.

**F11. Low (a stuck mode): a picture that fails leaves the page's mode on the stack.** It happens in the title (the art) and the sheet
(the portrait or coin). Every key then goes to a page that is not there. **The real `game-v2/assets/ui/` has no `title.png`**, so card
v2-m4-a's title at boot would hit this. *Fix:* the page destroys what it drew, pops its mode, shows the HUD if the walk mode is on top,
and rethrows. *Test:* r28 (sheet and title) and r29 (cover).

**F12. Low: the Items page after A.**
- After wearing or taking off, the hint lines were emptied. Card 655 says they are written again.
- After rows move, the cursor is now moved off a heading (card 654).
- A ring, cloak or other slot with no word in `texts.items.do` showed `"undefined"`. It now uses the armour's word, "A: wear".
- Drinking the last potion left an empty list with no "Nothing here.".
- Taking off now uses the slot the thing is actually worn in.

*Test:* r27.

**F13. Low: the shop's second line.** Card 658 says what a ware changes is "written at opening, after every arrow, and on switching
lists". It was empty at opening and on going back to Buy. A in a shop with no wares threw `reading 'name'`. After that, B only dropped
the half-asked question, so the shop could not be left with one B. *Fix:* the line is written at both points, and a missing ware is
guarded. *Test:* r29.

**F14. Low: B in a chapter returns to the first chapter.** Card 659 says the cursor goes on "the chapter last read". *Fix:* the
cursor goes back to that chapter. *Test:* r29.

## Checked and right (no change)

- **Saves:** the key is `cinderking.save` and the version is 2, which equals `game.json`. Version 1 is upgraded to 2. A newer version
  (3) is refused with `null`, never a throw. Unknown items, worn items, quests and maps are dropped and listed in the card's order, and
  an unknown map puts Rowan back at the start. `writeSave` writes only A7's keys. If storage throws, it returns false, and the Save page
  says `texts.save.failed`.
- **Nothing lost across save and load (r26):** flags, quests, notes, used, seen, bag, worn, place and facing, playtime, and gold to the
  hundredth all come back. 15 gp minus three clubs at 0.1 gp is exactly 14.7. The dice: `openSave` stores `rng.seed()`, which is
  Mulberry32's current state, not the first seed, so `makeRng(state.rng)` goes on with the same rolls.
- **Lists:** the menu, the title, items, gear and the shop wrap. Credits and the journal clamp and scroll. `parts.list` scrolls a long
  list and shows the arrows (review 4).
- **B backs out one level:** chapter to book to closed; question to shop to closed; page to menu to map. After the fixes, r30 sees no
  stuck mode.
- **Gold on screen:** the sheet and the shop write `Math.floor`, so 15.75 shows 15 and 0.25 shows 0 gp. The gold itself stays to the
  hundredth: 0.25 - 0.1 = 0.15 exactly, and then "Not enough gold." at 0.05 (r29).
- **Items:** the drink rolls `effect.heal` once, starts from full HP on a new game, and is capped at max HP. Wearing fires
  `wear {item}` and sets the outfit. Taking off fires nothing. A note shows its first three rows.
- **The sheet against `ref-party.png`:** I took a 2x screenshot on the stage and set it beside the picture. The portrait, name, level,
  gold, bars, both rules, the abilities, and the attack and defence columns sit where the reference has them. Two differences, both
  from the card's data: the coin is a smaller picture, and the foot says "B: back" where the reference says "A: details   B: back"
  (A does nothing on the sheet).
- **The reader:** the three books of `data/books.json` each have three chapters, and every chapter fits on one page at the card's
  layout (34 letters, 14 rows between `text` and `foot`). The longest chapters take 14, 12 and 10 rows. "Thornreach, the Kingdom of
  Roads" fills the page exactly: one more line and it needs a second page, so the data checker should guard it. The longest blurb takes
  4 of its 7 rows. The covers' chronicle pages take at most 4 rows.
- **Errors name the value:** `unknown shop: "nowhere"`, `no such book: "x"`, `no such cover: "x"`, `menu entry "x" has no ...`,
  `credits row 3: ...`.

## Not changed: for the author

**Q1. How a price under 1 gp is shown.** The spec does cover it: card 657 says the price is written "as written (`String(price)`, e.g.
`"0.5"`)". So the real Fenn store shows `Club 0.1`, `Quarterstaff 0.2`, `Rations (1 day) 0.5` and `Torch 0.01`, and asks "Buy Torch
for 0.01 gp?". That fits badly with gold always shown in whole gp: with 0.5 gp the header says `0 gp`, yet a torch can be bought.
Rounding the price is worse either way: rounding down makes 0.1 read as free, and rounding up shows 1 gp for a price of 0.1.
**Proposal:** write a price under 1 gp in the SRD's own coins, `0.1 -> "1 sp"`, `0.5 -> "5 sp"` and `0.01 -> "1 cp"`, in the row and
in `texts.shop.ask`, while the gold stays in whole gp. That is about six lines in `shop.js`, and the row width is unchanged. No price
of 1 gp or more in the SRD shop list has a fraction. I made no change until you choose.

**Q2. Sell prices.** `sellPrice` rounds half the price down, so nothing under 2 gp can be sold back (club, torch, rations: "You cannot
sell that."). That is what D9 says. I mention it only because it follows from the same decision.

## For card v2-m4-a tonight: what the pages need from the real data

The pages were built on the cards' little game trees. The real `game-v2/data` lacks most of what they read, so on the real data every
page except the title and credits throws on opening (for example `texts.sheet.title` of undefined):

- **`texts.json`** has no `sheet`, `items`, `menu_help`, `journal`, `save.failed`, `book` or `cover`. Its `shop` has only `ask`, `poor`
  and `bought` (and `bought` there is "Rowan bought {name}." where the card says "Bought {name}.").
- **`layouts.json`** has no `title`, `credits`, `journal`, `sheet`, `items`, `shop`, `book` or `cover`. Its `menu` has only `entries`,
  in the order `items, gear, sheet, ...`, where the approved menu is `sheet, gear, items, journal, save`. It has no `panel`, `list`,
  `gap` or `help`.
- **`game.json`** `start.hero` has no `speed`, so the sheet would say "Speed  ft". The Ranger's speed is 30.
- **Books:** `content.js` does not load `data/books.json`, and the pack's `texts` is `{}`. The shape also differs:
  - `books.json` has `{list: [{id, title, note, chapters: [{title, text}]}]}`.
  - The reader reads `pack.texts[id] = {title, blurb, chapters: [{title, pages: [...]}]}`.
  - The mapping is `note -> blurb` and `text -> pages: [text]`, and every chapter fits as one page.
- **`assets/ui/title.png`** (the title art) is missing. With F11 the title rejects cleanly instead of sticking. Without the picture
  there is still no title.
- `engine.storage` and `engine.pages` must be set by `main.js`. The menu checks `engine.pages` on opening.

## Smaller notes (no change)

- `openSave` writes the save before it pushes its mode. Card 646 says to push first. It is harmless, because nothing can press between
  the two.
- `openCredits` throws a TypeError on a row that is not a string, rather than a message naming it. The credits are fixed data.
- The book's view groups stay in the page group's list after they are destroyed. They are empty, so the cost is a few array slots per
  page turn.
