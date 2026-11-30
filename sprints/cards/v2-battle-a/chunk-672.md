# Step 672: systems/battle.js part 3: Item (drink a potion) and Run

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` or `pages/`
is an ES module with **named exports only** (no default export). It draws **only through the engine object** it is given
(`engine.screen`, `engine.draw`, `engine.text`, `engine.pages.parts`: the drawing layer of pages D31-D33 and the page parts of D23):
no `Phaser`, no `window`, no `document`, so its tests can run it in Node with stand-ins and in headless Chromium with the real drawing
layer. No story word, person, item, monster or place in code; positions and colours come from `engine.content.layouts`, words from
`engine.content.texts` and `engine.content.battle`. Errors are thrown as `Error` with a message naming the value. Comments say why,
briefly. Files from earlier cards are here: `core/` (`state.js`, `bag.js`, `hero.js`, `rng.js`, `battle-rules.js`, ...), the base
(`config.js`, `gfx/*`, `input.js`; card V2BA), `systems/map.js`, `actors.js`, `walk.js` (cards V2WA, V2WB), `pages/parts.js` and
`pages/hud.js` (card V2WB), `systems/talk.js` and `systems/runner.js` (card V2TA).

**What the battle uses** (pass the parts' `opts` `{style}` / `{ink, right}` / `{gap}`; every part draws on the layer `'page'`, its default):
`engine.pages.parts` (`group()`, `panel(engine, [x, y, w, h], {style})`, `label(engine, [x, y], text, {ink, right})` -> `{set(text),
destroy()}`, `bar(engine, [x, y, w, h], value, max, ink)` -> `{set(value, max), destroy()}`, `list(engine, [x, y, w, h], rows, {gap})`
-> `{index(), move(d), setRows(rows), destroy()}` (the row under the cursor starts with `'>'`, the others with `' '`), `sprite(engine,
[x, y], sheet, frame, scale)` -> a promise of `{destroy()}`); `engine.draw.rect('page', x, y, w, h, colour, 1)` and
`engine.draw.sprite('page', key, frame, x, y, {scale})` (colours as numbers: `parseInt('#cfe6f0'.slice(1), 16)`; top-left corners);
`engine.screen.loadSheet(key, url, fw, fh)` (a promise); `engine.input` (`push(mode)`, `pop(mode)`, `top()`); `engine.hud.show(on)`;
`engine.rng` (`int(n)`: 0..n-1, `roll('2d4+2')`); `engine.state`; `engine.config.SCREEN` (`{W, H}`).

**The data** (`engine.content`): `srd.monsters.monsters` (the list of monsters: `{id, name, ac, hp, xp, attacks: [{bonus, damage}],
items?}`); `items` (one table, id to item: a potion is `{kind: 'potion', name, effect: {heal: '2d4+2'}}`); `cast` (`hero.name`,
`hero.sheets` key to sheet path, `hero.battle.scale` 2, `frame` `{w: 48, h: 48, feet: 44, stand: {right: 5, ...}}`); `backdrops`
(`horizon` 72, `default` and `biomes[name]`: `{sky: [top, low], far, ridge: [16 heights], ground: [near, far]}`); `battle`
(`lines[kind]`: wordings for each event kind of `battle-rules.js`, with `{hero}`, `{foe}`, `{Foe}` (the foe's name with a capital),
`{dmg}`, `{hp}`, `{max}`; `portraits`: `{sheet, size: 32, scale: 2, monsters: {<monster id>: {frame}}}`); `texts.battle` (`attack`,
`item`, `run`, `ac` "AC {ac}", `level` "Lv {level}", `roll` "d20: {roll} {sign} {bonus} = {total} vs AC {ac}", `none`, `won`,
`fled`, `spoils` "You gain {xp} XP and {gold} gp.", `found` "You find {items}."); `texts.level_up`; `layouts.parts.card` (the cream
panel style); `layouts.battle` (read off the approved picture `plans/v2-battle-a/assets/ref-battle.png`, in screen pixels):

```
{"bands": {"sky": 32, "near": 104},
 "foe": {"panel": [3, 3, 142, 30], "name": [10, 8], "bar": [10, 21, 84, 4], "ac": [135, 18], "at": [242, 28]},
 "hero": {"panel": [79, 143, 110, 30], "name": [86, 148], "bar": [86, 161, 36, 4], "hp": [181, 158], "feet": [36, 160]},
 "menu": {"panel": [239, 135, 78, 52], "list": [245, 141, 66, 42], "gap": 14},
 "log": {"panel": [3, 189, 314, 50], "at": [12, 195], "gap": 10, "rows": 4, "cols": 37},
 "inks": {"hp": "#58a048", "hp_low": "#c84830", "low": 0.3, "text": "#203020"}}
```

**From `core/battle-rules.js`:** `newFight(heroNow, foe, rng, opts)` (`heroNow` `{hp, maxHp, ac, attack, damage}`, `opts` `{boss, as}`)
returns a fight `{heroHp, foeHp, round, over, boss, log, as}` (`over` `null` until it ends; `as` the foe's name to word it by; `log[0]`
is the `'start'` event); `act(fight, action)` (`{type: 'attack'}`, `{type: 'item', heal: n}`, `{type: 'run'}`) returns the events
`[{kind, roll, dmg, hp}]` (kinds `hero_hit`, `hero_crit`, `hero_miss`, `foe_hit`, `foe_crit`, `foe_miss`, `drink`, `boss_flee`,
`flee_fail`; `roll` is the d20 or `null`) and sets `fight.over` to `'won'`, `'lost'` or `'fled'` (a run that works returns `[]`);
`spoils(foe, rng)` returns `{xp, gold, items}`. From `core/hero.js`: `derive(hero, items, rules)` -> `{maxHp, ac, attack, damage, ...}`,
`grantXp(hero, n, rules)` -> levels gained, `outfit(hero, items, cast)` -> Rowan's sheet key. From `core/bag.js`: `add`, `remove`,
`addGold`.

**File.** `systems/battle.js` only. Change nothing else.

**Do.**

Add **Item** and **Run** to `systems/battle.js` (part 3 of 4; keep parts 1 and 2). A turn of either is told and shown exactly like an
Attack round (part 2: HP saved, bars and HP label, roll lines, the log's rows, `view().log`).

- **`'a'` on Item (second row):** the potions are the ids of `engine.state.bag` with a count above 0 whose item (`content.items[id]`)
  has `kind` `'potion'`, sorted by the item's name.
  - None: the log's first row shows `texts.battle.none` (the other rows `''`). It is not a turn: nothing is added to `view().log`,
    the foe does not answer, the menu keeps the keys.
  - Otherwise the log's rows are emptied and a `list` opens inside the log panel: at `[log.at[0], log.at[1], log.panel[2] - 2 *
    (log.at[0] - log.panel[0]), log.rows * log.gap]` with `{gap: log.gap}`, a row `'<name> x<count>'` per potion. While it is open
    the keys go to it: `'up'`/`'down'` move its cursor; `'b'` destroys it and goes back to the commands, the log's rows showing again
    the last lines told (nothing drunk, no turn); `'a'` destroys it, goes back to the commands and drinks the potion under the cursor:
    `heal = engine.rng.roll(item.effect.heal)`, `remove(engine.state, id, 1)`, then a turn with `act(f, {type: 'item', heal})` (the
    drink, then the foe's answer).
- **`'a'` on Run (third row):** a turn with `act(f, {type: 'run'})`. On a boss it never works (`boss_flee`, then the foe answers);
  otherwise it may fail (`flee_fail`, then the foe answers) or work (no events; `f.over` is `'fled'`). After the fight is over the
  commands take no more keys (part 4 handles the end).

**Acceptance test.** `node plans/v2-battle-a/tests/step-672.mjs` (seconds; Node with stand-ins). Syntax first:
`node --check systems/battle.js`.
