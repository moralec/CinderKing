# Step 413: core/bag.js part 1: counting, adding and removing things; gold

Feature: **engine v2** (code). The game is being rewritten as a small engine (design: CinderKing docs/designs/engine-v2/). Every file
of `core/` is plain JavaScript: an ES module with **named exports only** (no default export), no classes needed, **no browser
things** (no `window`, `document`, `Phaser`), so it runs in Node. Errors are thrown as `Error` with a message naming the value.
Comments say why, briefly.

**File.** `core/bag.js` only. Create the folder if it is missing. Change nothing else.

**Do.**

Create `core/bag.js` (part 1 of 2; the whole file is about 110 lines). The bag, the gold and what Rowan wears; it never
works out armour class or attack. `state.bag` is `{id: count}`; `state.hero.worn` is `{slot: id}`. Exports for this step:

- `count(state, id)`: how many are in the bag (0 if none; worn things don't count).
- `has(state, id)`: true when it is in the bag or worn.
- `add(state, id, n = 1)`: adds `n` to the bag.
- `remove(state, id, n = 1)`: removes `n`; returns false and changes nothing when there are fewer than `n`; deletes the key at 0; else true.
- `addGold(state, n)`: `n` may be negative; returns false and changes nothing if the gold would go below 0; else true.

**Acceptance test.** `node plans/v2-core-a/tests/step-413.mjs` (seconds). Syntax first: `node --check core/bag.js`.
