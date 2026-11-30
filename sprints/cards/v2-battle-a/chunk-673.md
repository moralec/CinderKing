# Step 673: systems/battle.js part 4: the end of a fight (spoils, flight, defeat) and closing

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

Add **the end of a fight** to `systems/battle.js` (part 4 of 4; keep parts 1 to 3). After any turn (Attack, Item, Run) that leaves
`f.over` set, still in that turn, before its lines are shown:

1. `view().result` becomes `f.over`.
2. `'won'`: `sp = spoils(foe, engine.rng)`; `levels = grantXp(hero, sp.xp, content.srd.rules)`; `addGold(engine.state, sp.gold)`;
   `add(engine.state, id, 1)` for each id of `sp.items`. Lines added after the turn's own: `texts.battle.won` (filled like a wording:
   `{Foe}`, `{foe}`, `{hero}`), `texts.battle.spoils` with `{xp}` and `{gold}` (gold shown `Math.floor`); when there are items,
   `texts.battle.found` with `{items}` = their names (`content.items[id].name`) joined with `', '`; when `levels` > 0,
   `texts.level_up` with `{level}` = `hero.level`.
3. `'fled'`: one line added: `texts.battle.fled` (filled like a wording).
4. `'lost'`: no line added (the defeat tells it).
5. The lines are shown and kept as in part 2 (the log shows the last `log.rows`). The screen now waits: only `'a'` does anything.

**Closing**, on that `'a'`: destroy the group (everything the battle drew, the hero's last bar and an open potion list too),
`engine.input.pop(mode)`; if `engine.input.top()` is now the walking mode (`name` `'walk'`) and `engine.hud` exists,
`engine.hud.show(true)`; `active()` becomes `false` (`view().result` stays). Then, when the result is `'lost'`, `await
engine.defeat.fall()`. Then resolve `fight`'s promise with the result (`'won'`, `'lost'` or `'fled'`).

**Acceptance test.** `node plans/v2-battle-a/tests/step-673.mjs` (about 15 s: Node with stand-ins, then headless Chromium with the real
drawing layer, the screen compared at fourteen points with the approved picture `ref-battle.png`, then the bat beaten with real key
presses). Syntax first: `node --check systems/battle.js`.
