# Step 523: core/content.js part 2: load a map, resolve a place (loadMap, resolve)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. Files from earlier cards
are here (`core/rng.js`, `clock.js`, `state.js`, `bag.js`, `cond.js`, `story.js`, `hero.js` and the others of cards V2CA to V2CE). `core/tiled.js` was written by the steps before this one.

**File.** `core/content.js` only. Change nothing else.

**Do.**

Add to `core/content.js` (part 2; keep `ContentError` and `loadContent`). Import only `parseMap` and `placeOf` from `./tiled.js`.

- `loadMap(content, id, getJson)`: a promise of the `GameMap` of map `id`, kept in `content.maps[id]`.
  - A map already in `content.maps` is given again at once, without reading anything.
  - `id` must be in `content.game.maps`, else `ContentError` with file `'data/game.json'`, field `'maps'`.
  - The file is `'data/maps/<id>.tmj'`; if it cannot be read: `ContentError('cannot load "<path>"', path, null)`.
  - Parse it with `parseMap`; if that throws, throw `ContentError` with file the map's path and a message that contains
    `parseMap`'s message.
  - The parsed map's `id` must be `id`, else `ContentError` with file the map's path, field `'id'`.
  - The pictures' paths in the file are relative to the map file's folder, as Tiled writes them. Resolve `ground` and `over` (when not
    `null`) against `'data/maps'`: `'../../assets/maps/brindlemere.png'` becomes `'assets/maps/brindlemere.png'` (each `..` drops one
    folder, `.` is ignored). Store the resolved paths in the `GameMap`.
- `resolve(content, ref)`: `ref` is a place `'map#name'`. Returns `{map, x, y, facing}`: `map` the part before `#`, and `x`, `y`,
  `facing` from `placeOf` of that loaded map. A ref without `#` throws an `Error` naming the ref; a map not in `content.maps` throws
  `Error('map not loaded: "<map>"')`; a name the map lacks throws (from `placeOf`).

**Acceptance test.** `node plans/v2-walk-a/tests/step-523.mjs` (seconds). Syntax first: `node --check core/content.js`.
