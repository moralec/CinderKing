# Step 675: systems/defeat.js part 2: waking at home, the outcome told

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

Add **waking at home** to `fall()` in `systems/defeat.js` (part 2 of 2; keep part 1). After step 4, before `fall` resolves:

5. `await engine.walk.enter(content.game.start.home, null)`: Rowan wakes at the start's home spot (by his bed).
6. Tell the outcome: the pages of `defeat[outcome]` as narration, `await engine.talk.say(pages.map((s) => ({text: <filled s>})),
   null, null)`, filled with `{who}` = `defeat.stranger`, `{place}` = `engine.map.current().name` (the map he woke on), `{fee}` the
   fee and `{gold}` the gold taken, both shown `Math.floor`, `{n}` the number of things taken. No `{name}` is left in a page.

So the order is always: the fall line, then home, then the outcome's pages.

**Acceptance test.** `node plans/v2-battle-a/tests/step-675.mjs` (about 10 s: Node with stand-ins, then headless Chromium with the real
core files and dice). Syntax first: `node --check systems/defeat.js`.
