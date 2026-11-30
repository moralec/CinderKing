# Step 671: systems/battle.js part 2: Attack, a round told in the log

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

Add **Attack** to `systems/battle.js` (part 2 of 4; keep part 1). In `press`: `'a'` while the cursor is on the first row (Attack)
fights one round, unless the fight is over (`f.over` set: then `press` does nothing in this part).

- **A round:** `events = act(f, {type: 'attack'})`. Then:
  1. `engine.state.hero.hp = f.heroHp` (after every round).
  2. The foe's bar: `set(f.foeHp, foe.hp)`. The hero's bar is drawn again (the old one destroyed, a new `bar` at `hero.bar` with value
     `f.heroHp`, max `d.maxHp` and the ink chosen again: `inks.hp_low` at `inks.low` or less); the HP label set to `'<hp>/<max>'`.
  3. **The telling of the round**, one line after another, for each event in order: when `event.roll` is not `null`, first the roll
     line `texts.battle.roll` with `{roll}` the d20, `{bonus}` the attack bonus without its sign and `{sign}` `'+'` or `'-'`,
     `{total}` roll + bonus, `{ac}` the AC attacked; for the hero's events (kind starting with `hero`) the bonus is `d.attack` and the
     AC the foe's; for the foe's the bonus is `foe.attacks[0].bonus` and the AC `d.ac`. `lastRoll` becomes that d20. Then the event's
     own line: a wording of `battle.lines[event.kind]`, filled as in part 1.
  4. The log's rows show this round's lines: the last `log.rows` of them, from the first row down; rows left over are `''`. Every
     line is also added to `view().log`.

**Acceptance test.** `node plans/v2-battle-a/tests/step-671.mjs` (seconds; Node with stand-ins). Syntax first:
`node --check systems/battle.js`.
