# Step 670: systems/battle.js part 1: the battle screen (createBattle: fight draws, active, view)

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

Create `systems/battle.js` (part 1 of 4; about 300 lines in all): the battle screen and its turn loop. It never does the maths (that
is `core/battle-rules.js`). Import only `newFight`, `act`, `spoils` from `../core/battle-rules.js`; `derive`, `grantXp`, `outfit`
from `../core/hero.js`; `add`, `remove`, `addGold` from `../core/bag.js` (later parts use the imports this one does not). Do not import
`pages/parts.js`: use `engine.pages.parts`. Export:

- `createBattle(engine)`: returns `{fight, active, view}`.
- `fight(foeId, opts)`: an async function; `opts` (optional) `{boss, as, backdrop}`. Its promise stays pending while the fight goes on
  (part 4 resolves it). In this order:
  1. `foe` = the monster of `content.srd.monsters.monsters` whose `id` is `foeId`; none: throw `Error('unknown foe: "<id>"')`. Its
     portrait entry `content.battle.portraits.monsters[foeId]`; none: throw `Error('no portrait: "<id>"')`. Both before anything is
     drawn or pushed.
  2. `hero = engine.state.hero`; `d = derive(hero, content.items, content.srd.rules)`; HP now is `hero.hp`, or `d.maxHp` when
     `hero.hp` is `null` (a new game). `f = newFight({hp, maxHp: d.maxHp, ac: d.ac, attack: d.attack, damage: d.damage}, foe,
     engine.rng, {boss: !!opts.boss, as: opts.as})`. The hero's name is `hero.name`, else `content.cast.hero.name`.
  3. `engine.hud.show(false)` (when `engine.hud` exists).
  4. Draw, everything kept in one `parts.group()` (draw handles and part handles both have `destroy()`), in this order:
     - **The backdrop** with `engine.draw.rect('page', ...)`: `bd` = `backdrops.biomes[opts.backdrop]` when given and listed, else
       `backdrops.default`; `hz` = `backdrops.horizon`; `W`, `H` from `engine.config.SCREEN`. Rects: `[0, 0, W, bands.sky]` in `bd.sky[0]`;
       `[0, bands.sky, W, hz - bands.sky]` in `bd.sky[1]`; the ridge: `bd.ridge.length` columns each `W / ridge.length` wide, column `i`
       at `[i * cw, hz - ridge[i], cw, ridge[i]]` in `bd.far`; `[0, hz, W, bands.near - hz]` in `bd.ground[1]`; `[0, bands.near, W,
       H - bands.near]` in `bd.ground[0]`. Alpha 1, colours as numbers.
     - **The foe's portrait**: `P = battle.portraits`; `await engine.screen.loadSheet(P.sheet, P.sheet, P.size, P.size)`, then
       `engine.draw.sprite('page', P.sheet, entry.frame, foe.at[0], foe.at[1], {scale: P.scale})`.
     - **Rowan's own sprite**, facing the foe: `key = outfit(hero, content.items, content.cast)`, sheet `cast.hero.sheets[key]`, frame
       `cast.frame.stand.right`, scale `s = cast.hero.battle.scale`, with `await parts.sprite(engine, [hero.feet[0] - frame.w * s / 2,
       hero.feet[1] - frame.feet * s], sheet, frame, s)`.
     - **The foe panel**: `panel` at `foe.panel` with `{style: layouts.parts.card}`; `label` the foe's battle name `f.as` at `foe.name`;
       `bar` at `foe.bar` (value `f.foeHp`, max `foe.hp`, ink `inks.hp`); `label` `texts.battle.ac` with `{ac}` = the foe's AC, at
       `foe.ac`, `right: true`. Every label in ink `inks.text`.
     - **The hero panel**: `panel` at `hero.panel` (card style); `label` the hero's name, a space, and `texts.battle.level` with
       `{level}` (`'Rowan Lv 1'`) at `hero.name`; `bar` at `hero.bar` (value HP, max `d.maxHp`, ink `inks.hp`, or `inks.hp_low` when
       HP / max is at most `inks.low`); `label` `'<hp>/<max>'` at `hero.hp`, `right: true`.
     - **The command menu**: `panel` at `menu.panel`; `list` at `menu.list` with the rows `[texts.battle.attack, .item, .run]` and
       `{gap: menu.gap}`.
     - **The log**: `panel` at `log.panel`; `log.rows` labels (text `''` at first) at `[log.at[0], log.at[1] + i * log.gap]`.
  5. Tell the start: a wording of `battle.lines.start` (pick one with `engine.rng.int(list.length)`) with the names filled in, shown in
     the log's first row. **Filling a wording:** `{hero}` the hero's name, `{foe}` `f.as`, `{Foe}` `f.as` with its first letter a
     capital, `{dmg}` the event's `dmg`, `{hp}` the fight's hero HP now, `{max}` `d.maxHp`. A kind with no wordings throws
     `Error('no battle line: "<kind>"')`. Every line told is also kept, in order, for `view().log`.
  6. Push the mode `{name: 'battle', press(action)}` with `engine.input.push` (after everything is drawn). In this part `press` only
     moves the menu's cursor: `'up'` is `list.move(-1)`, `'down'` `list.move(1)` (it wraps).
- `active()`: `true` from the moment `fight` has pushed its mode until it ends (part 4), else `false`.
- `view()`: `{active, log, lastRoll, result}`: `active()`; a copy of every line told in this fight; the last d20 rolled (`null` so
  far); `null` (part 4 sets `'won'`, `'lost'`, `'fled'`).

**Acceptance test.** `node plans/v2-battle-a/tests/step-670.mjs` (seconds; Node, with the real core files and `pages/parts.js`, and
stand-ins for the screen, draw, text, input and HUD that record what they are asked). Syntax first: `node --check systems/battle.js`.
