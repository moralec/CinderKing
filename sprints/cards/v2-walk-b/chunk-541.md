# Step 541: systems/walk.js part 1b: the arrow keys: steps, doors, roads and gates (mode.press)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` or `pages/`
is an ES module with **named exports only** (no default export). It draws **only through the engine object** it is given
(`engine.screen`, `engine.draw`, `engine.text`: the drawing layer of pages D31-D33): no `Phaser`, no `window`, no `document`, so its
tests can run it in Node with stand-ins and in headless Chromium with the real drawing layer. No story word, person, item or place
coordinate in code; positions and colours come from `engine.content.layouts`. Errors are thrown as `Error` with a message naming the
value. Comments say why, briefly. Files from earlier cards are here: `core/` (`tiled.js`, `content.js`, `state.js`, `story.js`,
`hero.js`, `clock.js`, ...), `systems/map.js` and `systems/actors.js` (card V2WA), and the base: `config.js`, `gfx/screen.js`,
`gfx/text.js`, `gfx/draw.js`, `gfx/fx.js`, `input.js` (card V2BA).

**What walk.js uses of the engine** (the systems of card V2WA and the base): `engine.map` (`load(id)`, `current()`, `setBlocks(names)`,
`solid(x, y)`), `engine.actors` (`setPlaces(list)`, `setThings(list)`, `put(who, x, y, facing)` (promises), `face(who, dir)`,
`step(who, dir)` (a promise), `at(x, y)`, `where(who)`), `engine.fx` (`fade('out' | 'in')` a promise, `overlay(def)`,
`isBlack()`), `engine.runner.run(steps)` (a promise; runs a script), `engine.content` (`pack`, `overlays`, `maps`), `engine.state`.

**File.** `systems/walk.js` only. Change nothing else.

**Do.**

Fill `mode.press(action)` in `systems/walk.js` (part 1b; keep `enter`, `refresh`, `busy` of part 1a). `press` returns a promise,
resolved when what the key started is over. `action` is one of `up`, `down`, `left`, `right`, `a`, `b`, `start`. In this part
`a`, `b`, `start` do nothing. **While `busy()` is true an arrow press is kept as the next step** (only the last one; Rowan takes it as soon as the step ends, so holding an arrow walks smoothly without a stop on each tile; Opus review 4, F2). Entering a map drops a kept press, so he never walks straight back out through the door; other keys pressed while busy are ignored.

For an arrow, with `m = engine.map.current()`, `pack = engine.content.pack`, `state = engine.state`, Rowan at
`engine.actors.where('rowan')`, and the next cell `x, y` one tile in that direction:

1. Turn: `engine.actors.face('rowan', dir)`, and `setAt(state, m.id, his x, his y, dir)`.
2. **A door** on the next cell (`doorAt(m, x, y)`, the door `d = m.doors[name]`):
   - if `d.dir` is set and is not this arrow: nothing more happens (the cellar stairs open only with up);
   - `line = lockFor(pack, m.id + '#' + name, state, !d.to)` (the last argument says the door has no room, so the pack's `doors` line
     answers); if there is a line: `await engine.runner.run([{say: [line]}])` and he stays;
   - else if `d.to`: `await engine.actors.step('rowan', dir)` (onto the door), then `await enter(d.to, m.id)`;
   - else nothing.
3. **An exit** on the next cell (`exitAt(m, x, y)`): `line = gateFor(pack, m.id, name, state)`; a line: run it as above, he stays.
   Otherwise the exit leads to the `to` of the pack's gate for this map and exit (`pack.gates`, `map` and `exit` equal); step onto the
   exit, then `await enter(to, m.id)`. No gate with a `to`: throw `Error('exit leads nowhere: "<map>#<exit>"')`.
4. **A solid cell** (`engine.map.solid(x, y)`): he does not step. If the cell is in one of the map's blocks (`m.blocks[name].cells`),
   the gate naming that block answers: `gateFor(pack, m.id, blockName, state)`; its line is run as above (the drawn gate on the east
   road stops him with the road's line).
5. **Someone or something solid** there (`engine.actors.at(x, y)` not `null` and its `solid` true): he does not step.
6. Otherwise: `await engine.actors.step('rowan', dir)`, then `setAt(state, m.id, x, y, dir)`.

`busy()` is true from the start of a press to its end (the travel's `enter` keeps it true until the new map has faded in).

**Acceptance test.** `node plans/v2-walk-b/tests/step-541.mjs` (about 20 s: Node with stand-ins, then headless Chromium with the real
drawing layer, `input.js`, `systems/map.js` and `systems/actors.js`: real arrow keys take Rowan into his house and out).
Syntax first: `node --check systems/walk.js`.
