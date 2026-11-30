# Step 772: core/itemfacts.js part 2: what it would change for Rowan (table)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. No story word, person or item id in code: words come from `content.texts`, numbers from `content.layouts`.
Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. Files from earlier cards are here and
reviewed: `core/state.js`, `core/bag.js`, `core/hero.js` (`derive(hero, items, rules)` -> `{ac, attack, damage, maxHp, ...}` where
`attack` is a number and `damage` a dice text like `"1d8+3"`), `core/shop-rules.js` (`sellPrice(item)`: half the price, rounded
down), `core/textfit.js` (`rows(text, cols, colsWide, besideRows)` -> `[{text, indent}]`).

**What the item card is** (the author's approved card, CK-42 / CK-55 / CK-121; the picture `plans/v2-items-card/assets/08-dagger-card.png`,
the old 256x192 screen at 4x): one page in four boxes. Box 1: the item's picture, its name, and a line `"Simple weapon · 2 gp"`.
Box 2: up to three rows of facts in sentences (`"1d4 piercing damage."`). Box 3: what it would change for Rowan, a table `ROWAN
NOW WITH IT` with marks up or down, or, for a quest thing, what it is for in Rowan's own words. Box 4: one plain sentence, the money
row and the keys. `core/itemfacts.js` works all of that out as plain data (this card's steps 771-773); `pages/itemcard.js` (step 774)
only draws it.

`content` is the Content (A1): `content.items` is ONE table id -> item (the SRD's weapons, armour, potions and the story's items),
`content.texts.card` the card's words (step 770; `T` below), `content.layouts.card` its numbers (`L` below, `L.cols` = 36 letters a
row), `content.layouts.items.icons` the picture by kind, `content.srd.rules` the rules. `state` is the State (A7): `state.hero`
(`{name, cls, level, hp, stats, worn: {slot: id}}`; `hp` is `null` until first hurt, meaning full), `state.bag` (`{id: count}`),
`state.gold` (kept to 1/100 gp). **Templates:** `fill(s, {k: v})` replaces each `{k}` in `s` by `String(v)` (write this little helper
in the file; do not export it). **An item's slot:** `item.slot`, or else its `kind` when the kind is `'weapon'`, `'armor'` or
`'shield'`, or else none (`null`). **Worn:** `id` is one of the values of `state.hero.worn`.

**File.** `core/itemfacts.js` only (it exists: part 1, `facts`). Keep part 1 as it is. Change nothing else.

**Do.**

Add to `core/itemfacts.js` (part 2 of 3; keep `facts`). Add `derive` from `./hero.js` to the imports. Export:

- `table(id, state, content)` -> `{head, rows, marks, sentence}`: box 3 of the card. An unknown id throws as `facts` does.
  `head` is three strings (the three column heads), `rows` is always **three** entries, each either an array of three strings (one
  per column) or a single string (one line across the box; `''` for an empty row), `marks` is three strings, each `'up'`, `'down'`
  or `''` (a mark at the row's right end), `sentence` a string (it goes in box 4). With `H` = `state.hero.name` in capitals
  (`"ROWAN"`), `d = derive(state.hero, content.items, content.srd.rules)`, `max = d.maxHp`, `hp = state.hero.hp ?? max`, and
  **cmp(a, b)** = `'up'` when b > a, `'down'` when b < a, else `''`; **signed(v)** = `'+' + v` when v >= 0, else `String(v)`:
  - **A drinkable item** (as in part 1): `head` `[H, T.now, T.after]`. With the heal dice's `lo` and `hi` as in part 1: `lo2 =
    Math.min(hp + lo, max)`, `hi2 = Math.min(hp + hi, max)`. `rows[0]` = `[T.hp, hp + '/' + max, lo2 === hi2 ? lo2 + '/' + max :
    lo2 + '-' + hi2 + '/' + max]`; `rows[1]` = `''`; `rows[2]` = `T.full` when `hp >= max`, else `T.kept`. `marks` = `[cmp(hp,
    lo2), '', '']`. `sentence` = `T.fight`.
  - **An item with a slot** (`slot` as in part 1):
    - **worn** (in the slot `k` where `state.hero.worn[k] === id`): `w = derive({...hero, worn: <hero.worn without k>}, ...)`;
      `head` `[H, T.now, T.without]`; `rows[0]` = `fill(T.swap, {from: fill(T.worn, {name: item.name}), to: k === 'weapon' ?
      T.bare : T.empty})` (`"E Rapier → bare hands"`).
    - **not worn**: `w = derive({...hero, worn: {...hero.worn, [slot]: id}}, ...)`; `head` `[H, T.now, T.with]`; `rows[0]` =
      `fill(T.swap, {from, to: item.name})` with `from` = `fill(T.worn, {name: <the name of what is worn in that slot>})`, or
      `T.empty` when the slot is empty (`"E Rapier → Dagger"`, `"empty → Shield"`).
    - **slot `'weapon'`**: `rows[1]` = `[T.attack, signed(d.attack), signed(w.attack)]`, `rows[2]` = `[T.dmg, d.damage,
      w.damage]`; `marks` = `['', cmp(d.attack, w.attack), cmp(avg(d.damage), avg(w.damage))]`, where **avg** of a dice text
      `"NdD+K"` / `"NdD-K"` / `"NdD"` is N x (D + 1) / 2 + K, and of a plain number text (bare hands: `"4"`) that number. `diff =
      Math.round((avg(w.damage) - avg(d.damage)) * 10) / 10`. `sentence`: worn: `T.w_same` (diff 0), `fill(T.w_less, {n: -diff})`
      (diff < 0), `fill(T.more, {n: diff})` (diff > 0); not worn: `T.same_hit`, `fill(T.less, {n: -diff})`, `fill(T.more, {n:
      diff})`. (Dagger for a worn Rapier: `"A hit does 2 less on average."`)
    - **any other slot**: `rows[1]` = `[T.ac, String(d.ac), String(w.ac)]`, `rows[2]` = `''`; `marks` = `['', cmp(d.ac, w.ac),
      '']`. `sentence`: worn: `T.ac_same` when `w.ac === d.ac`, else `fill(T.w_ac, {ac: w.ac})`; not worn, with `n = w.ac - d.ac`:
      `T.ac_same` (0), `fill(T.ac_more, {n})` (above 0), `fill(T.ac_less, {n: -n})` (below 0). (`"Foes need 2 more to hit you."`)
  - **Anything else** (a quest thing, a note, gear with no slot): `head` `[H, '', '']`; the words: `item.use_note` when it is a
    string (what the thing is for, in Rowan's own words: card CK-121), else `T.keep` when `item.quest` is true, else `T.no_use`;
    `rows` = the first three rows of `rows(words, L.cols, L.cols, 0)` (their `text`), with `''` for the rows left; `marks` `['',
    '', '']`; `sentence` = `''` when the words are a `use_note` or the thing is a quest thing, else `T.nothing`.

**Acceptance test.** `node plans/v2-items-card/tests/step-772.mjs` (seconds). Syntax first: `node --check core/itemfacts.js`.
