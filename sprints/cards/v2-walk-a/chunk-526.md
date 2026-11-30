# Step 526: systems/actors.js part 1: people, Rowan and things on the map (createActors)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` is an ES
module with **named exports only** (no default export). It draws **only through the engine object** it is given (`engine.screen`,
`engine.draw`, `engine.text`: the drawing layer of pages D31-D33): no `Phaser`, no `window`, no `document`, so its tests can run it in
Node with stand-ins and in headless Chromium with the real drawing layer. No story word, person, item or place coordinate in code.
Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. Files from earlier cards are here: `core/`
(`tiled.js` and `content.js` from the steps before this one, `clock.js`, `state.js`, `story.js`, ...), and the base: `config.js`,
`gfx/screen.js`, `gfx/text.js`, `gfx/draw.js`, `gfx/fx.js`, `input.js` (card V2BA).

**The drawing layer, as used here** (pages D31, D33): `engine.screen.loadImage(key, url)` and `engine.screen.loadSheet(key, url, fw,
fh)` return promises; `engine.screen.free(key)`; `engine.screen.getJson(path)`. `engine.draw.image(layer, key, x, y)` and
`engine.draw.sprite(layer, key, frame, x, y)` draw a picture with its **top-left corner** at screen point `x, y` and return a handle
`{move(x, y), frame(n), depth(n), show(on), destroy()}`; on one layer a higher depth is drawn in front. Layers used: `ground`,
`actors`, `over`. `engine.config.SCREEN` is `{W: 320, H: 240}`, `engine.config.TILE` 16, `engine.config.WALK_MS` the time of one step.

**File.** `systems/actors.js` only. Change nothing else.

**Do.**

Create `systems/actors.js` (part 1 of 3; about 300 lines in all). It draws Rowan, the people and the things on the map: their sheets,
facing, and who is drawn in front. It never decides what anyone says or whether a step is allowed. It imports nothing; it uses
`engine.map` (`toScreen`, `lookAt`), `engine.screen`, `engine.draw`, `engine.content.cast` and `engine.config.TILE`.

**The cast** (`engine.content.cast`, APPENDIX-A A3): `cast.frame` is `{w: 48, h: 48, count: 10, feet: 44, stand: {down: 0, left: 3,
right: 5, up: 7}, walk: {down: [1, 2], left: [4], right: [6], up: [8, 9]}}` (the frames of every sheet); `cast.people[who].sheet` is a
person's sheet; `cast.hero.sheets` maps Rowan's sheet keys (`'rowan-0'` ...) to sheets. Rowan's id is `'rowan'`; until
`setOutfit` he uses the first key of `cast.hero.sheets`.

**Where a sprite goes.** A person on cell `x, y` has feet at map pixel `(x * TILE + TILE / 2, y * TILE + TILE)`. Their sprite's
top-left is `engine.map.toScreen(feet)` minus `(frame.w / 2, frame.feet)`, on the layer `'actors'`, with depth = the feet's y in map
pixels (lower on the map is in front). A thing on cell `x, y` is drawn whole with its top-left at `toScreen(x * TILE, y * TILE)`,
depth `y * TILE + TILE`. **Whenever Rowan is put or moves,** call `engine.map.lookAt` with his tile's centre
`(x * TILE + TILE / 2, y * TILE + TILE / 2)`, then move every sprite and thing to its new screen point.

`createActors(engine)` returns (this step):

- `put(who, x, y, facing, pose)`: a promise. Puts `who` (`'rowan'` or a cast person) on cell `x, y` facing `facing` (default: the
  facing they had, else `'down'`), drawn with the standing frame `cast.frame.stand[facing]`. The sheet is loaded first with
  `engine.screen.loadSheet(key, path, frame.w, frame.h)`, key `'sheet:<who>'` for a person, `'sheet:<outfit key>'` for Rowan
  (`'sheet:rowan-0'`). Putting someone already on the map replaces their sprite. `x` `null` takes them off the map (sprite destroyed).
  `pose` is kept but drawn as standing for now. A `who` not in the cast rejects naming it.
- `setPlaces(list)`: a promise. `list` is `[{who, x, y, facing, pose}]`; puts each one; people on the map who are not in the list
  leave it. Rowan is never removed by `setPlaces`. Someone not in the cast rejects naming them.
- `setThings(list)`: a promise. `list` is `[{id, x, y, sprite, solid}]`; replaces all things (old handles destroyed). A `sprite`
  `'folder:name'` is the picture `'assets/<folder>/<name>.png'`, loaded with `engine.screen.loadImage(sprite, path)` and drawn with
  `engine.draw.image('actors', sprite, ...)`. A thing whose `sprite` is `null` is not drawn but is still there.
- `face(who, dir)`: turns them: standing frame for `dir`.
- `at(x, y)`: `{kind: 'person', id, solid: true}` for anyone on that cell (Rowan too, id `'rowan'`), else
  `{kind: 'thing', id, solid}` (`solid` is `false` only when the thing says `solid: false`), else `null`.
- `where(who)`: `{x, y, facing}`, or `null` when not on the map.
- `setOutfit(key)`: a promise. Rowan's sheet becomes `cast.hero.sheets[key]` (key `'sheet:<key>'`); if he is on the map he is drawn
  again from it at the same cell and facing (the old sprite destroyed). A key the cast lacks rejects naming it.

**Acceptance test.** `node plans/v2-walk-a/tests/step-526.mjs` (seconds; Node, with stand-ins for the screen, draw and map).
Syntax first: `node --check systems/actors.js`.
