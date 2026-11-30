# Step 898: pages/gear.js (new), the Gear page on the shared parts

Write a new file `pages/gear.js` with one named export, `openGear(engine)`. Do not change any other file (main.js is wired to it by the
main session after landing). Read `layouts.gear` (= L), `texts.gear` (= T), `layouts.parts` (= P).

**What it is** (board/designs/gear-v2 and board/designs/inline-all "Gear", approved 29 Nov; `shots/approved-inline-all.png`, the second
picture of its top row): the item screen's frame (a ground, a panel with the capitals title, a bottom strip), Rowan at 2x in the middle of
twelve places in a 4 x 4 frame, what in the bag fits the place under the cursor on the right, his numbers under it. No keys line (A selects,
B goes back: the author, 29 Nov). The look: `shots/ref-slot.png`, `shots/ref-box.png`, `shots/ref-swap.png`, `shots/ref-ring.png`.

**Imports:** `group, panel, label, icon, sprite` from `./parts.js`; `openItemCard` from `./itemcard.js`; `wear, takeOff` from
`../core/bag.js`; `derive, outfit` from `../core/hero.js`; `facts` from `../core/itemfacts.js`. Do not import itemscreen.js or items.js.

**A place** is `{id, worn, fits, at}` in `L.places` (12 of them): `worn` is its key in `state.hero.worn`, `fits` the slot a thing must have
to go there, `at` = [column, row] in the frame. The slot a thing has: `item.slot`, else `item.kind` when it is `weapon`, `armor` or
`shield`, else none. A place's word is `T.places[place.id]`. What fits a place: the ids in `state.bag` with a count above 0 whose slot is
`place.fits`, sorted by the item's name.

**Draw once, in order:**
1. `engine.draw.rect('page', 0, 0, W, H, L.ground)`; `panel(engine, L.panel, {style: P.card})`; `panel(engine, L.strip, {style: P.card})`;
   `T.title` at `L.title`, ink `P.title_ink`; a rect `L.doll` in `L.doll_fill`; two empty labels at `L.lines[0]`, `L.lines[1]`.
2. Rowan: `sprite(engine, L.rowan, sheet, cast.frame.stand.down, L.rowan_scale)` where `sheet = cast.hero.sheets[outfit(hero, items, cast)]`.
   Drawn again (once: the old one destroyed first) after anything is worn or taken off. A picture arriving after the page closed or after a
   newer one was asked for is destroyed.

**Draw again after every key** (destroy the previous parts first):
3. The twelve places: a box at `[L.cols[at[0]], L.rows[at[1]]]`, `L.slot` square, radius 0: fill `L.slot_fill` / edge `L.slot_edge` when
   something is worn there, else `L.empty_fill` / `L.empty_edge`; the worn thing's picture (`facts(id).icon`) at `+L.icon_d` both ways;
   the cursor's ring around the place under the cursor (when the cursor is on the places): four rects in `L.cursor_ink`, `L.ring` thick,
   one pixel outside the box, exactly as `pages/itemscreen.js` draws its ring.
4. The right side: `fill(T.fits, {place: word.toLowerCase()})` at `L.fits_title`, ink `P.soft` ("Fits the right hand"); a grid of
   `L.grid_cols` x `L.grid_rows` boxes from `L.grid`, `L.pitch` apart, the same boxes as the places, holding what fits the place under the
   cursor (scrolling by rows: `P.more_up` at `L.more_up` when rows are hidden above, `P.more_down` at `L.more_down` when below); the ring on
   the thing under the cursor when the cursor is in the grid. Then `T.stats[j]` at `L.stats[j]` with `{ac, hit, dmg}` from
   `derive(hero, items, rules)` (`hit` signed: "+5"): "AC 13  Hit +5", "Dmg 1d8+3".
5. The strip, two lines (no third line, no keys):
   - on a place with a thing: `fill(T.place, {place: WORD IN CAPITALS, name})` ("RIGHT HAND  Rapier") and `facts(id).facts[0]`;
   - on an empty place: the word in capitals ("LEFT HAND") and `T.fit_none` / `T.fit_one` / `fill(T.fit_many, {n})` by how many fit;
   - on a thing in the grid: `fill(T.for_worn, {name, was})` when the place holds something ("Dagger (for the Rapier)"), else the name;
     second line, from `derive` before and after putting it in that place (`worn: {...worn, [place.worn]: id}`):
     `fill(T.dmg, {now, was})` with the damage when `place.fits` is `weapon`, else `fill(T.ac, {now, was})` with the AC.
6. When the box of choices is open: drawn last, as `pages/itemscreen.js` draws its own (`drawChoices`), from `L.choices`: a `panel` with
   its bottom right corner at `(L.choices.right, L.choices.bottom)`, one row a choice, `P.cursor` before the chosen one, `P.blank` before
   the others.

**Keys** (mode name `page:gear`; `engine.hud.show(false)` on open):
- The cursor starts on `L.places[0]`, on the places.
- On the places, the arrows move to the next place in that direction along the same row or column (skipping the empty middle, which is
  Rowan's: left from the right hand reaches the left hand; down from the armour reaches the bracers); none that way: stay.
- In the grid, the arrows move as the item screen's grid does (left/right by one, up/down by a row; down on a short last row goes to the
  last thing).
- A builds the choices for what is under the cursor, Look always first:
  - a place: `T.look` (if something is worn there), `T.change` (if anything in the bag fits), `T.off` (if something is worn there);
  - a thing in the grid: `T.look`, then `T.wield` when the place fits `weapon`, else `T.wear`.
  No choices: A does nothing. One choice: A does it at once (no box). More: the box opens with the cursor on the first. In the box, up and
  down move, A does the chosen one, B closes the box (only the box).
- Look: `openItemCard(engine, {id, ctx: 'look'})`; keys do nothing while it is open; then draw again (the cursor where it was).
- Change: the cursor goes into the grid, on its first thing.
- Wear / Wield: `wear(state, id, {...item, slot: place.worn})` (so the second ring is worn under `ring2`); `engine.triggers.fire('wear',
  {item: id})` when there are triggers; `engine.actors.setOutfit(outfit(...))` when there is one; Rowan drawn again; the cursor goes back
  to the place.
- Take off: `takeOff(state, place.worn)`; setOutfit and Rowan again as for Wear.
- B in the grid: back to the place. B on the places: destroy everything, pop the mode, show the HUD again when `walk` is on top, resolve.

Returns a promise that resolves when the page closes. Nothing it drew is left on the screen afterwards.

Reference: `gear.js.ref` (built and run on a scratch copy). Data: `data-proposal/install.py` (adds layouts.gear and texts.gear).
Test: `node plans/v2-gear/tests/step-898.mjs` (sets the layout and words at runtime; opens the page by importing `/pages/gear.js`).
