# Step 414: core/bag.js part 2: wearing, taking off, armed, the Items list

Feature: **engine v2** (code). The game is being rewritten as a small engine (design: CinderKing docs/designs/engine-v2/). Every file
of `core/` is plain JavaScript: an ES module with **named exports only** (no default export), no classes needed, **no browser
things** (no `window`, `document`, `Phaser`), so it runs in Node. Errors are thrown as `Error` with a message naming the value.
Comments say why, briefly.

**File.** `core/bag.js` only. Create the folder if it is missing. Change nothing else.

**Do.**

Add to `core/bag.js` (part 2; keep part 1). Exports:

- `wear(state, id, item)`: `item` is the item's data (`{slot, name, kind}`); throws `Error('cannot wear: "<id>"')` if it has no `slot`.
  Moves one `id` from the bag (if there) to `state.hero.worn[item.slot]`; whatever was in that slot goes back to the bag. Returns
  `{slot, was}` (`was` the id replaced, or null).
- `takeOff(state, slot)`: moves the worn thing back to the bag; returns its id, or null if the slot was empty.
- `armed(state)`: true when a weapon is worn (`worn.weapon`).
- `rows(state, items)`: `items` is id to item data. Returns `[{id, name, count, worn, kind}]` for everything worn (count 1, worn true)
  and everything in the bag (worn false), worn first, then by name.

**Acceptance test.** `node plans/v2-core-a/tests/step-414.mjs` (seconds). Syntax first: `node --check core/bag.js`.
