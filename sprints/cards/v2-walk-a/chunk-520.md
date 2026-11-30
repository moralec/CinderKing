# Step 520: core/tiled.js part 1: read a Tiled map (parseMap)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. Files from earlier cards
are here (`core/rng.js`, `clock.js`, `state.js`, `bag.js`, `cond.js`, `story.js`, `hero.js` and the others of cards V2CA to V2CE).

**File.** `core/tiled.js` only. Change nothing else.

**Do.**

Create `core/tiled.js` (part 1 of 2; about 120 lines in all). It reads a map file in Tiled's JSON format (APPENDIX-A A2) into the
engine's own map object. It never loads a picture. Export for this step:

- `parseMap(tmj)`: `tmj` is the parsed JSON of a `.tmj` file. Returns a `GameMap`:
  `{id, name, w, h, tile, ground, over, walk, doors, exits, blocks, zones, spots}`.
  - `id`, `name`: the map properties `id` and `name` (`tmj.properties` is a list of `{name, type, value}`); `name` defaults to `id`.
  - `w`, `h`: `tmj.width`, `tmj.height` (in tiles); `tile`: `tmj.tilewidth` (16).
  - `ground`: the `image` string of the image layer named `ground` (required); `over`: the `image` of the image layer named `over`, or
    `null` when there is none. Keep the strings exactly as written (they are paths relative to the map file).
  - `walk`: a `Uint8Array` of `w * h` numbers, row by row, from the `data` of the tile layer named `walk` (1 walk, 2 solid, 3 water,
    4 door).
  - Objects: every object of every `objectgroup` layer, by its `type`. Pixel positions are divided by `tile` (whole cells):
    - `door`: `doors[name] = {x, y, out: {x, y}, to, dir}`. `out` comes from the property `out` (`"43,33"`); `to` from the property
      `to` (`'map#place'`) or `null`; `dir` from the property `dir` (`up`, `down`, `left`, `right`) or `null`.
    - `exit` and `block`: `exits[name] = {cells}` / `blocks[name] = {cells}`: `cells` is every cell the rectangle covers, as `{x, y}`,
      row by row (top row first, left to right). A 16 x 32 object at x 1008, y 48 is `[{x: 63, y: 3}, {x: 63, y: 4}]`.
    - `zone`: `zones[name]` is a list of `{x0, y0, x1, y1}` (the first and last cell, both included); several objects may share a name.
    - `spot`: `spots[name] = {x, y}` (a point object; its cell).
    - Maps with none of a kind have an empty object for it (`exits: {}`).
  - Errors, each an `Error` whose message names the map's id and what is wrong: not a map (`type` is not `'map'`); no `id`
    property; no `ground` layer (message says `ground`); no `walk` layer (message says `walk`); a `walk` layer whose `data` is not
    `w * h` long or holds a number other than 1 to 4 (message says `walk`); a door without an `out` property (message names the door
    and says `door`); a `dir` that is not one of the four; an object of any other type (message names the object); two doors, exits,
    blocks or spots with the same name.

**Acceptance test.** `node plans/v2-walk-a/tests/step-520.mjs` (seconds; it reads the exported maps
`plans/v2-walk-a/assets/game/data/maps/brindlemere.tmj` and `rowan-house.tmj`). Syntax first: `node --check core/tiled.js`.
