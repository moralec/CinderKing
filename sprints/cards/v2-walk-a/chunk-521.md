# Step 521: core/tiled.js part 2: ask the map (kindAt, doorAt, exitAt, zonesAt, placeOf)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. Files from earlier cards
are here (`core/rng.js`, `clock.js`, `state.js`, `bag.js`, `cond.js`, `story.js`, `hero.js` and the others of cards V2CA to V2CE).

**File.** `core/tiled.js` only. Change nothing else.

**Do.**

Add to `core/tiled.js` (part 2; keep `parseMap` as it is). Each takes a `GameMap` from `parseMap` and whole cell numbers:

- `kindAt(map, x, y)`: `'walk'`, `'solid'`, `'water'` or `'door'` for the walk number 1, 2, 3, 4 of that cell. Outside the map
  (`x < 0`, `y < 0`, `x >= w`, `y >= h`) is `'solid'`.
- `doorAt(map, x, y)`: the name of the door on that cell, or `null`.
- `exitAt(map, x, y)`: the name of the exit whose `cells` hold that cell, or `null`.
- `zonesAt(map, x, y)`: the names of the zones with a rectangle holding that cell (`x0 <= x <= x1`, `y0 <= y <= y1`), each name once,
  in the order of `map.zones`; `[]` for none.
- `placeOf(map, name)`: where a named place is, as `{x, y, facing}`:
  - a spot: its cell, `facing: 'down'`;
  - a door: its `out` cell, facing away from the door (the direction from the door's cell to the out cell: out below the door is
    `'down'`, above is `'up'`, right is `'right'`, left is `'left'`);
  - any other name throws `Error('map "<id>" has no place "<name>"')`.

**Acceptance test.** `node plans/v2-walk-a/tests/step-521.mjs` (seconds). Syntax first: `node --check core/tiled.js`.
