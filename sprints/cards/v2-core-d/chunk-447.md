# Step 447: core/effects.js part 2: give and take

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last cards are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`, `core/cond.js`, `core/hero.js` (steps 440-445).

**File.** `core/effects.js` only. Change nothing else.

**Do.**

Add to `core/effects.js` (part 2; keep part 1).

A `Step` is one command object whose **first key is its word** (`{"give": ["rapier"], "gold": 5}`). `content` has `items` (id to
item data, with `name`), `texts` (`data/texts.json`: `"received": "Rowan received {items}."`, `"level_up": "Rowan is now level
{level}."`), `pack.quests` (`{id: {name, kind, chapter}}`) and `srd.rules`. `applyEffect` returns `{lines, questAdded, levels}`: the
lines the runner should narrate, the name of a quest that was just added (or `null`), and the levels gained (0 when none). It shows
nothing itself.

- `{"give": [ids], "gold": n, "line": "..."}` (`gold`, `line` optional; `xp` comes in part 3): every id must be in `content.items`,
  else throw `Error('unknown item: "<id>"')` before changing anything. `add(state, id)` once per entry (an id listed twice adds 2).
  When `gold` is above 0, `addGold(state, gold)`.
  **Lines:** with `line`, exactly `[line]`. Otherwise, when something was given (an item or gold above 0), one line: `texts.received`
  with `{items}` replaced by the parts joined: the items' names in list order, then `'<n> gp'` for gold; one part `A`, two `A and B`,
  more `A, B and C`. Nothing given (empty list, 0 gold): no line.
- `{"take": [ids], "gold": n}`: check first, change after: for each id, the bag must hold as many as the list names (`count`), else
  throw `Error('cannot take: "<id>"')`; `gold` above `state.gold` throws `Error('not enough gold: <n>')`. Then `remove(state, id)`
  once per entry and `addGold(state, -gold)`. No lines.

Import also `add`, `remove`, `addGold`, `count` from `./bag.js` (only these).

**Acceptance test.** `node plans/v2-core-d/tests/step-447.mjs` (seconds). Syntax first: `node --check core/effects.js`.
