# Card V2AB: the B menu in a cream box, and a bar of things to use (steps 979-980)

Design action-battle, addendum E (docs/designs/action-battle/addendum-e-menu.md; approved 8 Dec: "approved"). Queue after V2FW.

**Why.** After playing the arena on the handheld (7 Dec evening, story/PLAY-NOTES-2026-12-07.md row 20): "Action menu in fights
is not white and difficult to navigate (I suggest items and run, and items opens a visual bar with things you can use)". On the
mock-up (https://claude.ai/artifact/9VUngEEtUP5KvRh3TRJskq): "Visually both look great."

| step | files | what |
|---|---|---|
| 979 | `core/content.js` | the checks: `layouts.arena.menu` panel/list/gap, `style` (a layouts.parts panel style), `dim`, `bar` (every field), texts `battle.heals`; `cursor` among the sound moments |
| 980 | `systems/arena.js` | B opens the box in the cream style over a dim (Items, Run); Items opens the bar: slots with icons and counts, the chosen one framed, the name and what it does, empty and scrolling cases, late icons dropped; left/right, A drinks, B back; `view().bar`; without `menu.bar` today's list |

What B offers, when it may open, a drink costing a round and Run's roll do not change.

**Tests:** `tests/step-979.mjs` (the checks on the engine's sample game: 4 loads, 26 refusals; fails 25 on the engine at V2FW,
passes after 979) and `tests/step-980.mjs` (on V2FW's stage with addendum E's data: the box, dim, rows, cursor stops and sound, boss
box, the bar's slots, frame, count, icon, name wrapped, heals line, B back, A drinks and everything is taken down, a late icon,
nothing to use, eight things scrolling with < and >, winNow, and without `bar` today's list; fails 10 on the engine at V2FW and on
base + 979, passes on the reference). The reference diffs rebuild both files exactly. Older tests on the reference: 270 pass, 9
fail, the known list (898, 927, 691, 699, 701, 868, 947, 763, r15); step-963 (today's menu, on its own data) still passes.

**Checked in the browser:** the CinderKing arena build on the reference engine with the addendum's data (layouts arena.menu,
texts battle.items/heals, sounds cursor): B shows the cream box over the dimmed fight, Items shows the bar with the draught's icon,
"3", "Healing Draught" and "Heals 2d4+2"; B back to the box, down to Run; no errors.

**The data switch** (after the card lands; not in cinderking/data yet, the landed engine would draw the old list over a cream box):

```json
"menu": { "panel": [236, 100, 76, 48], "list": [244, 110, 64, 32], "gap": 16, "style": "card", "dim": 0.18,
  "bar": { "panel": [6, 32, 308, 38], "slots": 6, "first": [16, 37], "slot": [24, 28], "step": 26, "icon": [4, 3], "count": [22, 19],
           "name": [182, 40], "line": 10, "more_left": [7, 47], "more_right": [171, 47], "chosen_fill": "#f8f8e8", "frame_ink": "#203020",
           "slot_fill": "#e6e2c8", "slot_edge": "#a8a48c", "what_ink": "#587058" } }
```

plus `layouts.arena.sounds.cursor` "arena-blip", texts `battle.items` "Items" and `battle.heals` "Heals {heal}".

## How a step is measured

`timeout 20 node --check <file>` first, then the step's test from the build folder. Never edit a test or the suite.

## Rules

Touch only the file your step names. Keep every existing behaviour when the new fields are not in the data.

## Names you will use

`parts.panel(engine, rect, {layer, style})`, `parts.list(engine, rect, rows, {gap, layer})` (index(), move(d), destroy()),
`parts.label(engine, at, text, {layer, ink, right})`, `parts.icon(engine, at, id, {layer})` (async, resolves to a handle),
`engine.draw.box(layer, x, y, w, h, {fill, edge, alpha, radius})`, `engine.draw.rect(layer, x, y, w, h, colour, alpha)`,
`potionList(state, items)`, `rows(text, cols, colsWide, beside)` from core/textfit.js (returns `[{text, indent}]`), `play(moment)`.
