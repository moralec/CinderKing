# Step 652: pages/sheet.js part 3: the two columns (ability scores; attack and defence) and the foot

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` or `pages/`
is an ES module with **named exports only** (no default export). It draws **only through the engine object** it is given
(`engine.screen`, `engine.draw`, `engine.text`: the drawing layer of pages D31-D33): no `Phaser`, no `window`, no `document`, so its
tests can run it in Node with stand-ins and in headless Chromium with the real drawing layer. No story word, person, item or place
coordinate in code; positions and colours come from `engine.content.layouts`, words from `engine.content.texts`. Errors are thrown as
`Error` with a message naming the value. Comments say why, briefly. Files from earlier cards are here: `core/` (`state.js`, `bag.js`,
`hero.js`, `shop-rules.js`, `textfit.js`, `rng.js`, ...), `pages/parts.js` and `pages/hud.js` (card V2WB), and the base: `config.js`,
`gfx/screen.js`, `gfx/text.js`, `gfx/draw.js`, `input.js` (card V2BA).

**The page contract** (every page file): `open...(engine, args)` returns a promise resolved when the page closes. On opening it
pushes its own mode `{name: 'page:<name>', press(action)}` with `engine.input.push(mode)` and calls `engine.hud.show(false)` (when
`engine.hud` exists). It draws on the layer `'page'` only (the parts' default layer), and keeps **everything** it draws in ONE `group()`
of `pages/parts.js`. On closing: that group's `destroy()`, `engine.input.pop(mode)`, then, if `engine.input.top()` is the walking mode
(its `name` is `'walk'`) and `engine.hud` exists, `engine.hud.show(true)`; then the promise resolves. Keys come to `mode.press(action)`:
`'up'`, `'down'`, `'left'`, `'right'`, `'a'`, `'b'`, `'start'`.

**What a page draws with.** `pages/parts.js`: `group()` (`{add(handle), destroy()}`; `add` returns the handle), `panel(engine, [x, y, w,
h], {style})` (a box; the style's colour strings become numbers inside), `label(engine, [x, y], text, {ink, right})` (`{set(text),
destroy()}`; `ink` defaults to `layouts.parts.ink`; `right: true` puts the text's right edge at `x`), `list(engine, [x, y, w, h], rows)`
(`{index(), move(d), setRows(rows), destroy()}`: a cursor `layouts.parts.cursor` before the row under it, `layouts.parts.blank`
before the others; `move` wraps; `setRows` keeps the cursor inside the new rows), `icon(engine, [x, y], 'folder:name')` and
`portrait(engine, [x, y], who, mood)` (**promises** of `{destroy()}`: the picture loads first). And the drawing layer itself:
`engine.draw.rect(layer, x, y, w, h, colour, alpha)`, `engine.draw.box(layer, x, y, w, h, {fill, edge, alpha, radius})`,
`engine.draw.image(layer, key, x, y)` (colours as numbers: turn a layout's `'#rrggbb'` into one with `parseInt(s.slice(1), 16)`),
`engine.text.width(str)`, `engine.screen.loadImage(key, url)` (a promise). Every handle has `destroy()`. The approved pages are cream
panels: `layouts.parts.card` (`{fill: '#f8f8e8', edge: '#203020', alpha: 1, radius: 3}`), dark text `layouts.parts.ink`
(`'#203020'`), soft headings `layouts.parts.soft` (`'#587058'`). In the texts, `{name}` in a template is replaced by the value named.

**The sheet's numbers** (`layouts.sheet`): `heads: {abilities: [14, 100], attack: [172, 100], defense: [172, 148]}`, `abilities: {x: 14,
y: 116, gap: 12, order: ['str', 'dex', 'con', 'int', 'wis', 'cha']}`, `right: {x: 172, attack: 116, damage: 128, ac: 164, speed: 176}`,
`foot: [14, 201]`. Words (`texts.sheet`): `abilities` `"ABILITY SCORES"`, `attack` `"ATTACK"`, `defense` `"DEFENSE"`, `stats` (`{str:
"STR", ...}`), `attack_row` `"Attack {attack}"`, `damage_row` `"Damage {damage}"`, `ac_row` `"Armor Class {ac}"`, `speed_row`
`"Speed {speed} ft"`, `foot` `"B: back"`.

**File.** `pages/sheet.js` only. Change nothing else.

**Do.**

Add to what `openSheet` draws (part 3; keep parts 1 and 2), after the rules, in the same group:

- The three headings with `label` in `layouts.parts.soft`: `T.abilities` at `L.heads.abilities`, `T.attack` at `L.heads.attack`,
  `T.defense` at `L.heads.defense`.
- One row per ability, in `L.abilities.order`, row `j` at `[L.abilities.x, L.abilities.y + j * L.abilities.gap]`: the short name
  `T.stats[k]`, a space, the score padded to two letters on the left, a space, the modifier `mod(score)` with its sign (`+3`, `+0`,
  `-1`): `"STR 16 +3"`, `"INT  9 -1"`. The scores are `hero.stats`.
- The right column at `x = L.right.x`, from `d` (step 651's `derive`): `T.attack_row` with `{attack: d.attack signed}` (`"Attack
  +5"`) at `y = L.right.attack`; `T.damage_row` with `{damage: d.damage}` (`"Damage 4"`, `"Damage 1d8+3"`) at `L.right.damage`;
  `T.ac_row` with `{ac: d.ac}` at `L.right.ac`; `T.speed_row` with `{speed: engine.content.game.start.hero.speed}` at
  `L.right.speed`.
- The foot: `T.foot` at `L.foot` in `layouts.parts.soft`.

The numbers must be `derive`'s: gear changes them on the page.

**Acceptance test.** `node plans/v2-pages-b/tests/step-652.mjs` (about 10 s: Node with stand-ins, then headless Chromium with the
real drawing layer through the card's stage, compared at twelve points with the approved picture `ref-party.png`). Syntax first:
`node --check pages/sheet.js`.
