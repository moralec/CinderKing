# Step 674: systems/defeat.js part 1: the outcome and its price (createDefeat: fall, force)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` or `pages/`
is an ES module with **named exports only** (no default export). It draws **only through the engine object** it is given
(`engine.screen`, `engine.draw`, `engine.text`, `engine.pages.parts`: the drawing layer of pages D31-D33 and the page parts of D23):
no `Phaser`, no `window`, no `document`, so its tests can run it in Node with stand-ins and in headless Chromium with the real drawing
layer. No story word, person, item, monster or place in code; positions and colours come from `engine.content.layouts`, words from
`engine.content.texts` and `engine.content.battle`. Errors are thrown as `Error` with a message naming the value. Comments say why,
briefly. Files from earlier cards are here: `core/` (`state.js`, `bag.js`, `hero.js`, `rng.js`, `battle-rules.js`, ...), the base
(`config.js`, `gfx/*`, `input.js`; card V2BA), `systems/map.js`, `actors.js`, `walk.js` (cards V2WA, V2WB), `pages/parts.js` and
`pages/hud.js` (card V2WB), `systems/talk.js` and `systems/runner.js` (card V2TA).

**What the defeat uses:** `engine.content.defeat` (the current build's `data/defeat.json`: `outcomes` `['hand', 'robbed', 'town']`,
`fee` 0.1, `stranger` "A passing tinker", `fall` (the line as he falls), and for each outcome its pages with `{who}`, `{place}`,
`{fee}`, `{gold}`, `{n}`); `engine.content.game.start.home` (`'rowan-house#bedside'`); `engine.state` (`gold`, kept to the hundredth;
`bag`; `hero`); `engine.rng` (`int(n)`: 0..n-1); `engine.talk.say(pages, who, mood)` (a promise; a page `{text}` is narration);
`engine.walk.enter(ref, from)` (a promise: the map loaded, Rowan put on the place, the screen faded in); `engine.map.current()` (the
map now: `{id, name, ...}`); from `core/bag.js` `remove(state, id, n)`, `addGold(state, n)` (`n` may be negative); from `core/hero.js`
`derive(hero, items, rules)` (`maxHp`).

**File.** `systems/defeat.js` only. Change nothing else.

**Do.**

Create `systems/defeat.js` (part 1 of 2; about 100 lines in all): what happens when a battle is lost. It draws nothing itself (the
conversation box tells, the walking mode travels). Import only `remove`, `addGold` from `../core/bag.js` and `derive` from
`../core/hero.js`. Export:

- `createDefeat(engine)`: returns `{fall, force}`.
- `force(outcome)`: fixes the outcome of the **next** `fall` only (for tests). An outcome not in `defeat.outcomes` throws
  `Error('unknown outcome: "<outcome>"')`.
- `fall()`: an async function; resolves with the outcome's name. In this order:
  1. The outcome: the forced one (then forgotten), else `defeat.outcomes[engine.rng.int(outcomes.length)]`.
  2. `await engine.talk.say([{text: defeat.fall}], null, null)`.
  3. The price, from the gold `g = state.gold` and `max = derive(state.hero, content.items, content.srd.rules).maxHp`:
     - `'hand'`: the fee `Math.round(g * defeat.fee * 100) / 100` is taken (`addGold(state, -fee)`); HP becomes `max`.
     - `'robbed'`: half the gold, `Math.round(g * 50) / 100`, is taken; one thing is taken from the bag: the ids of `state.bag` with a
       count above 0, sorted, the one at `engine.rng.int(ids.length)`, `remove(state, id, 1)` (none when the bag is empty); HP `max`.
     - `'town'`: all the gold is taken; HP becomes `Math.max(1, Math.floor(max / 2))`.
     Keep for the telling (part 2): the fee, the gold taken, and `n` (1 when a thing was taken, else 0).
  4. `state.hero.hp` = that HP.

**Acceptance test.** `node plans/v2-battle-a/tests/step-674.mjs` (seconds; Node with the real core files and stand-ins for the talk,
walk and map). Syntax first: `node --check systems/defeat.js`.
