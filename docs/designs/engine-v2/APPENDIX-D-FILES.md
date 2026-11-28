# Appendix D: one spec page per file

Part of `DESIGN.md` (engine v2, draft 2, 27 Nov 2026). The 39 files of `game-v2/src/`. Each page says what the file does and must not
do, its exports (exact names, arguments, return values), the data it reads and writes (sections of `APPENDIX-A-SCHEMAS.md`), the
files it uses (only through their exports), its tests (written first by Claude), who writes it, and its size.

**These pages are the first cut.** Before a file's card is written, Claude turns its page into the card's steps and may sharpen a
signature; a change to an export that another page uses is made on both pages at once.

## D0. Rules for every file

- **Language:** standard JavaScript modules, named exports only, no default export, no class hierarchies, no globals except through
  `hook.js`. Comments say why, in plain English.
- **Uses:** a file imports only the files its page lists, and only their listed exports. `core/` files import no browser thing and
  nothing from `gfx/`, `systems/` or `pages/`, so they run in Node.
- **Never:** `wrap` or any replacing of another file's function; `Phaser` outside `gfx/`, `input.js`, `audio.js`; a story word, a
  person's, item's or quest's id, or a place's coordinate; a screen number (sizes come from `config.js` `SCREEN` or
  `content.layouts`).
- **Errors:** a function given something it cannot use throws `Error` with a message naming the value (`unknown condition:
  "stag:x"`). Nothing returns a guess.
- **Types used below:**
  - `State`: the saved game state (A7). `Content`: everything loaded (A1), with `content.pack` the chapter's pack (A4).
  - `When`: a condition string or a list of them (A4, DESIGN 5.1). `Step`: one command object (A4.4). `Dir`: `'up' | 'down' | 'left' | 'right'`.
  - `GameMap`: what `parseMap` returns (page D15). `Engine`: the object `main.js` builds and passes to every `create...` function:
    `{config, content, state, clock, rng, screen, text, draw, fx, input, audio, map, actors, talk, runner, triggers, walk, battle,
    defeat, hud, pages}`. A system reads `engine.state` each time it needs it (a load replaces the object).
- **Tests:** Node tests in `game-v2/test/<file>.test.mjs` for every `core/` file; browser tests in the suite under `v2.<name>` for
  files that draw. Writers: **local** = the local model through a card; **cloud** = DeepSeek with Claude.

## D1 to D6. Story core (pure)

### D1. `core/cond.js` (local, 110 lines)

**Does:** answers conditions. **Must not:** change the state; know any flag or quest by name.

| Export | Arguments | Returns |
|---|---|---|
| `parse(text)` | a condition string | `{form, id, a, b, inner}`: `form` one of `flag, done, active, stage, chapter, not, has, used, armed, gold`; `a`,`b` numbers for `stage` and `gold`; `inner` the parsed condition for `not`. Throws on an unknown form |
| `cond(when, state, quests)` | `When` or `undefined`; `State`; the pack's `quests` (for `chapter-N`) | `boolean`; `undefined` or `[]` is `true` |

**Reads:** `state.flags`, `state.quests`, `state.used`, `state.gold`; `quests[id].kind`, `.chapter`. **Uses:** `bag.js` (`has`,
`armed`). **Tests:** every row of `tools/story/tests/cond-vectors.json`; unknown forms throw.

### D2. `core/state.js` (local, 140 lines)

**Does:** makes and changes the one game state. **Must not:** read content beyond what it is passed; draw; save.

| Export | Arguments | Returns |
|---|---|---|
| `newState(game, rules)` | `content.game`, `content.srd.rules` | a fresh `State` at `game.start` with the starting hero and gold |
| `setFlag(state, flag)` | | nothing; adding twice keeps one |
| `questStatus(state, id)` | | `'off' \| 'on' \| 'done'` |
| `questStage(state, id)` | | a number; 0 when off |
| `moveQuest(state, id, to)` | `to`: `'on' \| 'advance' \| 'done'` | `{first: boolean}`, true when the stage went from 0 to 1. `advance` on a quest that is off throws |
| `markUsed(state, id)` / `isUsed(state, id)` | | nothing / `boolean` |
| `addNote(state, quest, text)` | | nothing; appended in order |
| `setAt(state, map, x, y, facing)` | | nothing |
| `turn(state, who)` / `setTurn(state, who, n)` | | which of a person's plain lines comes next (a number, 0 at first) / nothing |

**Writes:** A7's keys, and no others. **Uses:** nothing. **Tests:** a new state has every key of A7; each change touches only its key.

### D3. `core/bag.js` (local, 110 lines)

**Does:** the bag, gold, and what Rowan wears. **Must not:** work out AC or attack (that is `hero.js`).

| Export | Arguments | Returns |
|---|---|---|
| `count(state, id)` | | a number (the bag only) |
| `has(state, id)` | | `boolean`: in the bag or worn |
| `add(state, id, n)` / `remove(state, id, n)` | `n` defaults to 1 | nothing / `boolean` (false and no change when there are fewer than `n`) |
| `addGold(state, n)` | `n` may be negative | `boolean` (false and no change if gold would go below 0) |
| `wear(state, id, item)` | `item`: the item's data | `{slot, was}`: the slot filled and the id it replaced (returned to the bag) or `null`. Throws if the item has no `slot` |
| `takeOff(state, slot)` | | the id taken off, or `null` |
| `armed(state)` | | `boolean`: a weapon is worn |
| `rows(state, items)` | `items`: id to item data | `[{id, name, count, worn, kind}]`, worn first, then by name: what the Items page lists |

**Reads/writes:** `state.bag`, `state.gold`, `state.hero.worn`. **Uses:** nothing. **Tests:** counts never negative; wearing a second
weapon returns the first to the bag.

### D4. `core/effects.js` (local, 130 lines)

**Does:** applies the commands that change the state: `set-flag`, `quest`, `note`, `give`, `take`, `heal`. **Must not:** show text
(it returns the lines to show); run any other command.

| Export | Arguments | Returns |
|---|---|---|
| `EFFECTS` | | the list `['set-flag', 'quest', 'note', 'give', 'take', 'heal']` |
| `applyEffect(step, state, content)` | one `Step` of those kinds | `{lines: string[], questAdded: string \| null, levels: number}`: the lines the runner should narrate (the received line from `step.line` or built from `content.texts`; nothing for 0 gold), the name of a quest that was just added, and levels gained |

**Reads:** `content.items`, `content.texts`, `content.pack.quests`, `content.srd.rules`. **Uses:** `state.js` (`setFlag`,
`moveQuest`, `addNote`), `bag.js` (`add`, `remove`, `addGold`), `hero.js` (`grantXp`, `healHero`). **Tests:** the chest's `do`
script leaves the bag, the key and the flag as Scene 4 says; `give` with `line` returns that line.

### D5. `core/story.js` (local, 220 lines)

**Does:** picks, from the pack, what is true now: the "first true entry" rule in one place. **Must not:** change the state.

| Export | Arguments | Returns |
|---|---|---|
| `talkFor(pack, who, state)` | | the first talk of `pack.talks[who]` whose `when` is true, or `null` |
| `repliesFor(talk, state)` | | the replies whose `when` is true, in order |
| `lineFor(talk, n)` | a talk with `turn: true`; the person's turn number | `{page, mood, next}`: the line for this press and the turn number to store (`state.js` `setTurn`, done by the caller) |
| `thingsOn(pack, mapId, state)` | | `[{id, spot, sprite, solid}]`: the things of this map; `sprite` is `null` when its `show` is false |
| `entryFor(thing, state)` | | the first entry of `thing.says` that is true and not used up, or `null` |
| `placesOn(pack, mapId, state)` | | `[{who, spot, facing, pose}]`: for each person, their first true `places` entry, if it is on this map |
| `gateFor(pack, mapId, exitOrBlock, state)` | | the `line` of the first matching gate that is closed (an open one lets the next answer; card V2GT), else `null` |
| `closedBlocks(pack, mapId, state)` | | the names of this map's `block` objects that are closed now |
| `lockFor(pack, doorRef, state)` | `'map#door'` | the `line` while locked, else `null`; for a door with no `to`, the line of `pack.doors` |
| `lightFor(pack, mapId, state)` | | an overlay id or `null` |
| `journal(pack, state)` | | `{now: string \| null, quests: [{id, name, status, text, notes: string[]}]}` |
| `encounterFor(pack, mapId, zoneNames, state)` | | the first true encounter entry for those zones, or `null` |
| `triggersFor(pack, kind, detail, state)` | `kind`: `'enter' \| 'wear'`; `detail`: `{map, from}` or `{item}` | the matching triggers, in order, leaving out used `once` triggers |

**Reads:** A4 whole. **Uses:** `cond.js` (`cond`), `state.js` (`isUsed`, `questStatus`). **Tests:** with the Prologue pack, each
function at each story state of Appendix C (Pella's fourth reply only at stages 1 to 3; Orwyn hidden on the storm night; the journal's
notes in the order found).

### D6. `core/textfit.js` (local, 130 lines)

**Does:** lays words out as rows for the conversation box. The one copy of this arithmetic; `tools/story/fit.py` is checked against
it. **Must not:** draw.

| Export | Arguments | Returns |
|---|---|---|
| `rows(text, cols, colsWide, besideRows)` | the text; letters a row beside the face; letters a row under it; how many rows sit beside the face | `[{text, indent}]`: each sentence starts a row; a long sentence goes on in indented rows |
| `fitPage(page, measure)` | `page`: `{name, text, replies: string[], face: boolean}`; `measure`: `content.layouts.talk.measure` | `{rows, face, height, top, fits}`: `face` false when the page only fits without it; `fits` false when it fits neither way |

**Reads:** A6 `talk.measure`. **Uses:** nothing. **Tests:** every page of `tools/story/tests/golden_pages.json` gives the rows and
height recorded there.

### D6a. `core/bookpages.js` (local, 160 lines; card V2BR, 28 Nov)

**Does:** lays a book out as the pages of the two-page reader. **Must not:** draw.

| Export | Arguments | Returns |
|---|---|---|
| `centred(str, cols)` | a string; letters a row | the words wrapped into rows of at most `cols` letters |
| `chapterRows(ch, L)` | a chapter `{title, paras}`; A6 `book` | `[{text, col, title, cap}]`: the title rows centred, then the paragraphs (the first with its drop capital `cap` over `L.cap_cols`, later ones indented by `L.indent`) |
| `paginate(book, L)` | a book `{title, chapters}`; A6 `book` | `[{kind, ch, rows}]`: endpaper and title page, then per chapter its picture page (when it has `pic`) and text pages of `L.rows` rows |

**Reads:** A6 `book`. **Uses:** nothing. **Tests:** card V2BR steps 792, 793 (`pages-expected.json`, the mock-up's pages).

## D7 to D11. Rules (pure)

### D7. `core/hero.js` (local, 170 lines)

**Does:** the hero's numbers by the SRD. **Must not:** know item ids; hold tables in code (they are in `data/srd/rules.json`).

| Export | Arguments | Returns |
|---|---|---|
| `mod(score)` | an ability score | the modifier, `Math.floor((score - 10) / 2)` |
| `derive(hero, items, rules)` | `state.hero`; id to item data; `content.srd.rules` | `{maxHp, ac, attack, damage, xpNext, proficiency}` |
| `whatIf(hero, itemId, items, rules)` | | `{ac, attack, damage}` as differences if that item were worn (for the shop and Gear pages) |
| `grantXp(hero, n, rules)` | | the number of levels gained; `hero.level`, `hero.xp` and `hero.hp` updated |
| `healHero(hero, amount, maxHp)` | `'full'` or a number | the HP restored |
| `outfit(hero, items, cast)` | | the key of Rowan's sheet for what he wears (the rule in `cast.hero.outfits`) |

**Tests:** the golden numbers taken from the current build (job T-30): AC, attack, damage and HP for a set of heroes and gear.

### D8. `core/battle-rules.js` (local, 260 lines)

**Does:** a fight as data: turns, d20 attack rolls against AC, damage, a drink costs the turn, running can fail and never works on a
boss. **Must not:** draw, wait, or word anything (it returns event kinds; the words are in `data/battle.json`).

| Export | Arguments | Returns |
|---|---|---|
| `newFight(heroNow, foe, rng, opts)` | `heroNow`: `{hp, maxHp, ac, attack, damage}`; `foe`: monster data; `opts`: `{boss, as}` | a `Fight`: `{heroHp, foeHp, round, over, boss, log}` with `over` `null` |
| `act(fight, action)` | `{type: 'attack'}`, `{type: 'item', heal: n}` or `{type: 'run'}` | the events of the hero's move and the foe's answer: `[{kind, roll, dmg, hp}]`, `kind` a key of `battle.json` `lines`; sets `fight.over` to `'won' \| 'lost' \| 'fled'` when it ends |
| `spoils(foe, rng)` | | `{xp, gold, items}` |
| `simulate(heroNow, foe, n, seed)` | | `{won, lost, rounds}` over `n` fights with attack only (for the balance tests) |

**Uses:** `rng.js`. **Tests:** the same seed gives the same fight; a drink ends the hero's turn; `run` on a boss never works; win
rates against the Prologue's foes inside the bands Claude records from the current build.

### D9. `core/shop-rules.js` (local, 90 lines)

| Export | Arguments | Returns |
|---|---|---|
| `wares(shop, items)` | a shop of `content.shops`; item data | `[{id, name, price}]` |
| `buy(state, id, items)` | | `{ok, why}`: `why` is `'gold'` when he cannot pay; on `ok` the gold and bag are changed |
| `sellPrice(item)` | | half the price, rounded down |
| `sell(state, id, items)` | | `{ok, gold}`; worn things and things with no price cannot be sold |

**Uses:** `bag.js`. **Must not:** draw or ask for the confirm (the page does). **Tests:** buying with exactly the price leaves 0 gold.

### D10. `core/rng.js` (local, 40 lines)

| Export | Arguments | Returns |
|---|---|---|
| `makeRng(seed)` | a whole number | `{next(), int(n), roll(dice), chance(p), seed()}`: `next` in [0,1); `int(n)` 0..n-1; `roll('2d4+2')`; `seed()` the current seed, for the save |

**Tests:** the same seed gives the same run; `roll('1d1')` is 1.

### D11. `core/clock.js` (local, 40 lines)

| Export | Arguments | Returns |
|---|---|---|
| `makeClock(now)` | a function giving milliseconds (default `performance.now`) | `{now(), after(ms), tick()}`: `after` returns a promise that resolves once `ms` have passed, checked on each `tick()` (the screen calls `tick` every frame) |

**Tests:** with a fake `now`, `after(1000)` resolves only after the fake time has moved 1000 ms, however many ticks.

## D12 to D14. Data in and out

### D12. `core/tiled.js` (local, 120 lines)

**Does:** reads a Tiled map (A2) into the engine's own map object. **Must not:** load pictures; use Phaser.

| Export | Arguments | Returns |
|---|---|---|
| `parseMap(tmj)` | the parsed JSON | a `GameMap`: `{id, name, w, h, tile, ground, over, walk, doors, exits, blocks, zones, spots}`: `walk` a `Uint8Array` of `w*h` kinds; `doors[name] = {x, y, out: {x, y}, to, dir}`; `exits[name] = {cells}`; `blocks[name] = {cells}`; `zones[name] = [{x0, y0, x1, y1}]`; `spots[name] = {x, y}`, all in tiles. Throws naming the map and the layer or object that is wrong |
| `kindAt(map, x, y)` | | `'walk' \| 'solid' \| 'water' \| 'door'`; outside the map is `'solid'` |
| `doorAt(map, x, y)` / `exitAt(map, x, y)` | | the door's or exit's name, or `null` |
| `zonesAt(map, x, y)` | | the names of the zones holding that cell |
| `placeOf(map, name)` | a spot's or a door's name | `{x, y, facing}`: a spot's cell; for a door its `out` cell facing away from the door |

**Tests:** r04's exported `.tmj` gives 64x44, eleven doors, four exits; a map missing its `walk` layer throws.

### D13. `core/content.js` (local, 200 lines)

**Does:** loads `game.json` and everything it lists; checks versions and that ids about to be used exist. **Must not:** validate
shapes (the data checker does); use Phaser (it is given a fetch function).

| Export | Arguments | Returns |
|---|---|---|
| `loadContent(getJson)` | `getJson(path)` returns a promise of parsed JSON | a promise of `Content`: `{game, cast, items, shops, texts, layouts, audio, overlays, covers, backdrops, battle, defeat, srd: {rules, items, monsters}, pack, maps: {}}`. Throws `ContentError` |
| `loadMap(content, id, getJson)` | | a promise of the `GameMap` (kept in `content.maps`) |
| `ContentError` | | an `Error` with `file` and `field` |
| `resolve(content, ref)` | `'map#place'` | `{map, x, y, facing}`; the map must be loaded |

**Uses:** `tiled.js` (`parseMap`, `placeOf`). **Tests:** fakes for good, missing and wrong-version files; the error names the file.

### D14. `core/store.js` (local, 180 lines)

**Does:** saves and loads (DESIGN 7.4). **Must not:** touch `localStorage` directly (it is given a storage object).

| Export | Arguments | Returns |
|---|---|---|
| `SAVE_KEY`, `SAVE_VERSION` | | `'cinderking.save'`, the number in `game.json` |
| `hasSave(storage)` | an object with `getItem`, `setItem` | `boolean`; a broken save is `false` |
| `writeSave(state, storage, when)` | `when`: an ISO date string | `boolean` |
| `readSave(storage, content)` | | `{state, dropped: string[]}` or `null`: upgraded step by step; ids the content no longer has are dropped and listed |
| `UPGRADES` | | a list of functions, each taking a save of version n and returning version n+1 |

**Tests:** save then read gives an equal state; a save with an unknown item loads without it and lists it; each golden save loads.

## D15 to D18. On the map

### D15. `systems/map.js` (local, 240 lines)

**Does:** loads and draws the current map: the ground picture, the over picture above the people, the camera. **Must not:** decide
whether Rowan may step somewhere (`walk.js` does); know about people.

`createMap(engine)` returns:

| Method | Arguments | Returns |
|---|---|---|
| `load(id)` | a map id | a promise: the last map's pictures are freed, this map's loaded and drawn |
| `current()` | | the `GameMap` |
| `lookAt(px, py)` | a point in pixels | nothing; the camera centres on it, stops at the map's edges, and centres a map smaller than the screen |
| `toScreen(px, py)` | | `{x, y}` on the screen |
| `setBlocks(names)` | the closed blocks | nothing |
| `solid(x, y)` | | `boolean`: the walk kind is solid or water, or the cell is in a closed block |

**Uses:** `content.js` (`loadMap`), `tiled.js` (`kindAt`), `engine.screen`, `engine.draw`. **Tests (suite):** `v2.map.grid` (every
cell's `solid` agrees with the file), `engine.drawn` (the map is not blank); a screenshot against r04's `result.png`.

### D16. `systems/actors.js` (local, 300 lines)

**Does:** Rowan and the people as sprites on the map: sheets, facing, walking one tile at a time, who is drawn in front. **Must
not:** decide what a person says or whether a step is allowed.

`createActors(engine)` returns:

| Method | Arguments | Returns |
|---|---|---|
| `setPlaces(list)` | `[{who, x, y, facing, pose}]` in tiles | nothing; people not in the list leave the map |
| `setThings(list)` | `[{id, x, y, sprite, solid}]` | nothing |
| `put(who, x, y, facing, pose)` | `who` may be `'rowan'`; `x` `null` takes a person off | nothing |
| `face(who, dir)` | | nothing |
| `step(who, dir)` | | a promise of nothing, resolved when the one-tile walk ends (the time in `config.WALK_MS`) |
| `walkTo(who, x, y)` | | a promise; the shortest path over free cells; throws if there is none |
| `at(x, y)` | | `{kind: 'person' \| 'thing', id}` or `null` |
| `where(who)` | | `{x, y, facing}` |
| `setOutfit(key)` | Rowan's sheet key | nothing |

**Uses:** `engine.map` (`solid`, `toScreen`, `lookAt`), `engine.draw`, `engine.clock`. **Tests (suite):** `v2.walk` (a step takes
`WALK_MS` by the clock, feet end on the tile), `v2.places`; a strip of screenshots of one step.

### D17. `systems/walk.js` (local, 240 lines)

**Does:** the walking mode: what each key does on the map. An arrow turns Rowan and, if the cell is free, steps; a step onto a door or
exit travels, unless a lock or gate answers with its line; after a step, zones may start a fight. A runs the script of the person or
thing Rowan faces. START opens the menu. **Must not:** draw; hold story text.

`createWalk(engine)` returns:

| Method | Arguments | Returns |
|---|---|---|
| `mode` | | `{name: 'walk', press(action)}` for the input stack |
| `enter(ref, from)` | `'map#place'`, the map he came from or `null` | a promise: load the map, set blocks, places, things and the light, put Rowan, run `enter` triggers under black, fade in (DESIGN 4.3) |
| `refresh()` | | nothing: places, things, blocks and light worked out again (called after every script) |
| `busy()` | | `boolean`: a step is in progress |

**Uses:** `story.js` (`placesOn`, `thingsOn`, `entryFor`, `talkFor`, `gateFor`, `lockFor`, `closedBlocks`, `lightFor`,
`encounterFor`), `tiled.js` (`doorAt`, `exitAt`, `zonesAt`), `content.js` (`resolve`), `state.js` (`setAt`), `engine.map`,
`engine.actors`, `engine.runner`, `engine.triggers`, `engine.fx`, `engine.battle`, `engine.rng`, `engine.pages`. **Tests (suite):**
`v2.doors` (in and out of Rowan's house ends where it started), `v2.gates` (the four roads give their lines; the drawn gate stops Rowan while it is shut; the east road opens at `chapter-1`); a
door with `dir` opens only with that key; a door with no `to` gives its line.

### D18. `systems/triggers.js` (local, 90 lines)

`createTriggers(engine)` returns:

| Method | Arguments | Returns |
|---|---|---|
| `fire(kind, detail)` | `'enter'`, `{map, from}` or `'wear'`, `{item}` | nothing: matching triggers are queued; a `once` trigger is marked used when queued |
| `drain()` | | a promise: runs the queued scripts one after another through `engine.runner`; resolves at once when the queue is empty |
| `waiting()` | | the number queued |

**Uses:** `story.js` (`triggersFor`), `state.js` (`markUsed`). `walk.js` calls `drain()` on entering a map and whenever the walking
mode becomes the top mode again. **Tests (Node, fake runner):** the storm trigger fires once; a `wear` trigger fired while a page is
open runs only after `drain`.

## D19 to D20. Conversation box and script runner

### D19. `systems/talk.js` (local, 200 lines)

**Does:** draws the conversation box and takes its keys. **Must not:** choose which talk (that is `story.js`); change the state.

`createTalk(engine)` returns:

| Method | Arguments | Returns |
|---|---|---|
| `say(pages, who, mood)` | pages (A conventions); a cast id or `null`; a mood or `null` | a promise, resolved when the last page is turned with A |
| `choose(ask, replies)` | a page or `null`; the replies' texts | a promise of the index picked (A picks, B picks the last) |
| `hint(text, ms)` | | a promise, resolved when the line is gone |
| `open()` | | `boolean` |

**Reads:** `content.cast` (name, short name, portrait), `content.layouts.talk`. **Uses:** `textfit.js` (`fitPage`), `engine.text`,
`engine.draw`, `engine.input`, `engine.clock`. **Tests (suite):** `ui.layout.talk`, `story.pages.fit`, `story.pages.whole`; a
screenshot against `ref-talk.png`.

### D20. `systems/runner.js` (local, 220 lines)

**Does:** runs a script, one command after another, each to its end. **Must not:** know how any command is done: it is given a table
of handlers.

`createRunner(handlers, cond)`: `handlers` maps each command word to `async (step) => void`; `cond` is `(when) => boolean`. Returns:

| Method | Arguments | Returns |
|---|---|---|
| `run(steps)` | a script | a promise, resolved when the script has ended. While it runs, the `script` mode is on top of the input stack. A script started while another runs is queued behind it |
| `running()` | | `boolean` |
| `mode` | | `{name: 'script', press(action)}`: keys go to whatever handler is waiting for one |

The runner itself does `if` (it calls `cond`), `run` (through `handlers.scene(id)`, which returns the script) and `choice` (it calls
`handlers.choice(step)` for the index, then runs that reply's `do`). An unknown command throws with its word. `main.js` builds the
handler table: the state commands from `effects.js`, `say`/`hint` from `talk.js`, `fade`/`overlay` from `gfx/fx.js`, `place`/`move`/
`face` from `actors.js`, `travel` from `walk.js`, `sound`/`loop` from `audio.js`, `cover`/`open` from the pages, `battle` from
`systems/battle.js`, `wait` from the clock.

**Tests (Node, fake handlers):** commands run in order and each waits for the one before; `if` takes the right branch; a script
queued during another starts after it; an unknown command throws.

## D21 to D22. Battle

### D21. `systems/battle.js` (local, 300 lines)

**Does:** the battle screen and its turn loop: backdrop, Rowan's own sprite, the foe's portrait, the command menu (Attack, Item, Run),
the telling from `data/battle.json`, the spoils. **Must not:** do the maths (that is `battle-rules.js`).

`createBattle(engine)` returns:

| Method | Arguments | Returns |
|---|---|---|
| `fight(foeId, opts)` | `opts`: `{boss, as}` | a promise of `'won' \| 'lost' \| 'fled'`; on `'won'` the spoils are given and told; on `'lost'` `engine.defeat.fall()` has run |
| `active()` | | `boolean` |
| `view()` | | `{active, log, lastRoll, result}` for the hook |

**Uses:** `battle-rules.js`, `hero.js` (`derive`, `grantXp`), `bag.js`, `engine.pages.parts`, `engine.text`, `engine.draw`,
`engine.input`. **Tests (suite):** `ui.battle.menu`, `.narration`, `.potion`, `.turn`, `.names`, `.nobox`, `.controls`, `.portrait`,
`.backdrop`, `ui.flee.fails`, `ui.flee.boss`, `ui.layout.battle`, `ui.status.maponly`; a screenshot against `ref-battle.png`.

### D22. `systems/defeat.js` (local, 100 lines)

`createDefeat(engine)` returns `fall()`: a promise. It draws one of the outcomes of `data/defeat.json` with the dice, tells its pages
with the names filled in, takes the fee or the gold, sets Rowan's HP as the outcome says, and puts him at the start's home spot.
`force(outcome)` fixes the next outcome (for tests). **Uses:** `bag.js`, `engine.talk`, `engine.walk`, `engine.rng`.
**Tests (suite):** `ui.defeat.home`, `ui.defeat.price`.

## D23 to D30. Pages

Every page file exports one `open...(engine, args)` that pushes its own mode, returns a promise resolved when the page closes, and
frees everything it drew. Positions come from `content.layouts.<page>`; words from `content.texts`.

### D23. `pages/parts.js` (local, 220 lines)

**Does:** the shared parts every page draws with. **Must not:** know any page.

| Export | Arguments | Returns |
|---|---|---|
| `panel(engine, rect)` | `[x, y, w, h]` | a handle `{destroy()}` |
| `label(engine, at, text, opts)` | `[x, y]`; `opts`: `{ink, right}` | `{set(text), destroy()}` |
| `list(engine, rect, rows, opts)` | rows as strings; `opts`: `{visible, gap}` | `{index(), move(d), setRows(rows), destroy()}`: the row under the cursor starts with `>`; arrows show when the list is longer than `visible` |
| `bar(engine, rect, value, max, ink)` | | `{set(value, max), destroy()}` |
| `icon(engine, at, id)` / `portrait(engine, at, who, mood)` / `sprite(engine, at, sheet, frame, scale)` | | `{destroy()}` |
| `group()` | | `{add(handle), destroy()}`: frees everything added |

**Tests (suite):** `v2.parts` on a test page: the cursor moves and wraps, a long list scrolls.

### D24. `pages/hud.js` (local, 80 lines)

`createHud(engine)` returns `{refresh(), show(on)}`. The HUD of card CK-161: heart and HP bar, star with level and XP bar, pin with
the place's name, coin with the gold. Shown only in the walking mode. **Tests (suite):** `ui.status.values`, `ui.status.zone`,
`ui.status.nobuttons`; a screenshot against `ref-hud-top.png`.

### D25. `pages/menu.js` (local, 160 lines)

`openMenu(engine)`: the Start menu (its entries from `content.layouts.menu.entries`), and from it the Journal page (from
`story.journal`: the line for now, then each quest's text and notes) and the Save page (`store.writeSave`). `openJournal(engine)`,
`openSave(engine)`. **Tests (suite):** `ui.menu.pages`, `ui.layout.quest`, `story.quest.added`; a screenshot against `ref-menu.png`.

### D26. `pages/items.js` (local, 200 lines)

`openItems(engine)` and `openGear(engine)`: the bag as a list (worn things first, in their own section); A drinks a potion, wears a
piece of gear or takes off what is worn; a line says what A will do; a piece of gear shows what it changes (`hero.whatIf`); a note can
be read. Wearing fires `engine.triggers.fire('wear', {item})` and sets Rowan's outfit. **Tests (suite):** `ui.items.list`, `.drink`,
`.equip`, `.unequip`, `.worn`, `.sections`, `.hint`, `.compare`.

### D27. `pages/sheet.js` (local, 80 lines)

`openSheet(engine)`: the character sheet with Rowan's portrait, his numbers from `hero.derive`, what he wears, the gold. **Tests
(suite):** a screenshot against `ref-party.png`; the numbers on the page equal `derive`'s.

### D28. `pages/shop.js` (local, 150 lines)

`openShop(engine, {shop})`: the wares with prices; the first A asks, the second buys, B takes it back; right shows the Sell list; what
a ware changes for the hero. **Uses:** `shop-rules.js`, `hero.js` (`whatIf`). **Tests (suite):** `ui.shop.buy`, `.confirm`, `.sell`,
`.compare`, `.scroll`, `ui.layout.shops`.

### D29. `pages/title.js` (local, 100 lines)

`openTitle(engine)`: the title (New game; Continue when `store.hasSave`), resolving to `'new'` or `'continue'`; no HUD.
`openCredits(engine)`: the credits from `content.texts.credits`. **Tests (suite):** `ui.title.new`, `.continue`, `.nostatus`,
`.animated`, all of `credits.mjs`; a screenshot against `title.png`.

### D30. `pages/reader.js` (local, 110 lines)

`openCover(engine, {id})`: a chapter cover (the 256x192 picture framed in the middle, its label, title and line), then its chronicle
pages. `openBook(engine, {shelf} | {text})` (card V2BR, 28 Nov: the approved open-book mock-up): `{shelf: [ids]}` shows the shelf page
(a book icon per book in its cover colours, the chosen book's blurb, "A: open"; Up/Down pick), A opens the book; `{text: id}` opens one
book. The book is a two-page spread of `core/bookpages.js` `paginate`: Right/Left turn a page with a four-frame turning sheet
(`layouts.book.turn_ms`), each chapter's picture on the left page facing its first page; B goes back to the shelf (or closes), B on
the shelf closes. An unknown book rejects naming it before anything is drawn. **Reads:** A6 `book`, `texts.book`, `content.pack.texts`.
**Tests:** card V2BR steps 795-797 (pixel compares with the mock-up), V2BR2 step 834; review r22, r29, r30, r31; `ui.intro`; a
screenshot against `cover.png`.

## D31 to D36. Drawing layer, input, sound

These four `gfx/` files and `input.js` are the base the other files draw and read keys through. Written by the cloud models, first.

### D31. `gfx/screen.js` (cloud, 160 lines)

| Export | Arguments | Returns |
|---|---|---|
| `boot(config, onFrame)` | `config.SCREEN`, the layer names; a function called every frame | a promise of a `Screen`: `{w, h, scale, layer(name), loadImage(key, url), loadSheet(key, url, fw, fh), free(key), has(key), getJson(path)}`. The canvas is 320x240, shown at the largest whole multiple that fits the window, centred, with nearest-pixel scaling |

Layers, back to front: `ground`, `actors`, `over`, `light`, `hud`, `box`, `page`, `fade`. **Tests (suite):** `v2.screen`: at windows
of 640x480, 1280x960 and 1000x700 the canvas is exactly 2x, 4x and 2x.

### D32. `gfx/text.js` (cloud, 130 lines)

| Export | Arguments | Returns |
|---|---|---|
| `createText(screen)` | | `{write(layer, x, y, str, opts), drawn(), width(str)}`: `write` returns `{set(str), move(x, y), show(on), destroy()}`; `opts`: `{ink, right, scale}` (`scale`: a whole number, default 1, every letter that many times larger: the book's drop capital, card V2BR); `drawn()` is every visible text now as `{text, rows, x, y, w, h, layer}` |

Bitmap font (the spike uses Phaser's ordinary text behind the same exports). **Tests (suite):** `v2.text`: what `drawn()` reports is
where the pixels are.

### D33. `gfx/draw.js` (cloud, 130 lines)

`createDraw(screen)` returns `{image(layer, key, x, y, opts), sprite(layer, key, frame, x, y, opts), box(layer, x, y, w, h, style),
rect(layer, x, y, w, h, colour, alpha), drawn()}`. Each returns a handle `{move(x, y), frame(n), depth(n), show(on), crop(x, y, w,
h), destroy()}`. `drawn()` lists picture parts as `{kind, id, x, y, w, h, layer}`.

### D34. `gfx/fx.js` (cloud, 110 lines)

`createFx(screen, draw, clock)` returns `{fade(dir, ms), overlay(def), flash(ms), isBlack()}`: `fade` a promise; `overlay(def)` takes
an entry of `data/overlays.json` or `null` (a tint, rain from a fixed pool of sprites, a timed flash); `isBlack()` true after a fade
out. **Tests (suite):** `v2.fx`; the `perf` test with the storm on.

### D35. `input.js` (cloud, 170 lines)

`createInput(config)` returns `{push(mode), pop(mode), top(), press(action), poll()}`. A mode is `{name, press(action)}`; actions are
`up, down, left, right, a, b, start`. Keys and the Gamepad API both feed `press`; a held direction repeats at `config.REPEAT_MS`;
`poll()` is called every frame. Only the top mode gets a press. **Tests (Node for the stack; suite `v2.input`).**

### D36. `audio.js` (local, 90 lines)

`createAudio(screen, audioData)` returns `{sound(id), loop(id), volume(v), ready(ids)}`: `loop(null)` stops the loop; a missing file
is silence and one log line; `ready` loads the files a map or scene will need. **Tests (Node, fake player):** the calls made for
`p6-night`'s commands; an unknown id throws.

## D37 to D39. Coordinator, config, hook

### D37. `main.js` (cloud, 180 lines)

**Does:** starts everything, in this order: `boot` the screen; `loadContent`; make the clock, the dice and the state; create the
systems and pages; build the runner's handler table (D20); install the hook; open the title; on New game run the pack's `start`
script and `walk.enter(game.start.at)`; on Continue `readSave` and `walk.enter` at the saved place. **Must not:** hold any rule or
drawing of its own. **Exports:** `start()`, a promise of the `Engine`. **Tests (suite):** `v2.boot`: `ready` becomes true, no errors.

### D38. `config.js` (cloud, 60 lines)

**Exports:** `SCREEN` (`{W: 320, H: 240}`), `TILE` (16), `LAYERS`, `WALK_MS`, `REPEAT_MS`, `FADE_MS`, `HINT_MS`, `KEYS` (key to
action), `RENDERER`. Every tunable number of the engine that is not content. Nothing else.

### D39. `hook.js` (cloud, 220 lines)

**Does:** `installHook(engine)` puts `window.__game` on the page with the names of A10. **Must not:** be used by any engine file; do
anything a key press could not, except the set-ups listed in A10. **Tests:** the suite itself; `credits.hook`.
