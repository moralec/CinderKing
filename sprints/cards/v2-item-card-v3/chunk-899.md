# Step 899: pages/itemcard.js, the item card v3 look

Rewrite the body of `openItemCard(engine, {id, ctx = 'bag', price, pack = 1})` in `pages/itemcard.js`. Keep its name, its arguments,
its promise (look: A and B close, false; bag / buy / sell: A does it when `c.can`, true; B, false) and its mode name `page:card`. Change
no other file. Read `layouts.card3` (= L), `texts.card3` (= T), `texts.card` (= TC).

**What it is** (board/designs/item-card-v2, approved 28 Nov; `shots/after-*.png`): white boxes floating on ochre parchment, the item
books' red for the name and the headings. A header (picture, name, kind), then three boxes only: Story, Characteristics, Special features
(only when there is one). No keys line. No price outside a shop. Compare `shots/before-*.png` (today's card).

**Imports:** `group, panel, label` from `./parts.js`; `card, facts` from `../core/itemfacts.js`. Nothing else.

**Work out first** (before anything is pushed or drawn, so a bad price rejects with nothing on the screen):
- `c = card(id, state, content, ctx === 'look' ? 'bag' : ctx, price, pack)`; for look, `c.can = false`. `item = content.items[id]`.
  `shop` = ctx is `buy` or `sell`.
- **The kind line:** in a shop `c.line` (it carries the shop's price: "Gear · 1 gp"). Elsewhere the same line with no price: `facts(id,
  state, {...content, items: {...content.items, [id]: {...item, cost_gp: undefined}}}).line` ("Martial weapon", "Quest item").
- **Story:** `item.story` when it is a non-empty string; else `item.desc` followed by `fill(T.reads, {text: item.read})` when the item has
  a `read` text (a letter's written words), joined by one space (either may be missing).
- **Characteristics:** for a weapon, armour, shield, or a potion with `effect.heal`: `c.facts`. For anything else: `[fill(TC.weighs,
  {lb: item.weight})]` when `item.weight` is a number above 0, else none.
- **Special features:** `item.special` (a string is one line; a list is its lines); when it has none and `item.quest` is true:
  `[T.quest_special]`; else none.
- `wrap(text, L.cols)`: words into rows of at most `L.cols` letters (a word longer than a row is cut); '\n' starts a new row; empty rows
  at the end dropped. Every text above goes into rows with it (each line of a list wrapped on its own, the rows then joined).

**Draw** (push the mode, `engine.hud.show(false)`; everything in one group):
1. `engine.draw.rect('page', 0, 0, W, H, L.ground)` (the colour as a number).
2. The header: `panel(engine, L.header, {style: L.box})`; the picture `c.icon` (when not null) loaded as today and drawn at `L.icon`,
   `{scale: L.icon_scale}` (a picture that fails to load is left out, as today); `c.name` at `L.name` in `L.name_ink`; the kind line at
   `L.line` in `L.soft`.
3. The boxes stack up from `bottom = L.bottom`. A box of n rows is `L.box_pad + n * L.row` high, at x `L.x`, `L.w` wide, style `L.box`;
   in it: its heading at `[x + L.pad_x, y + L.head_y]` in `L.head_ink`; a 1 px rule at `[x + L.pad_x, y + L.rule_y]`, `w - 2 * L.pad_x`
   wide, in `L.rule_ink`; its rows at `[x + L.pad_x, y + L.first_row + i * L.row]` in `L.ink` (an empty row draws nothing).
   - Special features first (when it has rows): its bottom at `bottom`; then `bottom = its y - L.between`.
   - Characteristics next (when it has rows), the same way.
   - Story last: from `y = L.story_y` down to `bottom` (height `bottom - L.story_y`), heading `T.story`, always drawn (even with no
     rows). It shows `fit = max(1, floor((h - L.first_row - L.foot_pad) / L.row) + 1)` rows from row `top` (0 at first). When rows are
     hidden above, `layouts.parts.more_up` at `[L.more_x, y + L.first_row]`; when below, `layouts.parts.more_down` at
     `[L.more_x, y + L.first_row + (fit - 1) * L.row]`, both in `L.soft`. The story's rows and marks are their own group, drawn again
     when it scrolls.
4. In a shop only, `c.money` at `L.money`, in `L.short_ink` when `c.red`, else `L.ink`. Never `c.keys`, `c.sentence`, `c.rows`.

**Keys:** up / down scroll the story by one row, between 0 and `rows - fit` (nothing happens at the ends or when it all fits). A and B as
today (see the first paragraph). Closing destroys everything (both groups), pops the mode, and shows the HUD again when `walk` is on top.

Reference: `itemcard.js.ref` (built and run on a scratch copy). Data: `data-proposal/install.py` (adds layouts.card3 and texts.card3).
Test: `node plans/v2-item-card-v3/tests/step-899.mjs` (sets the layout and words at runtime; opens the card by importing
`/pages/itemcard.js`; it fails on today's card and passes with the reference).
