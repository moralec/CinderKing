# Step 446: core/effects.js part 1: EFFECTS; set-flag, quest and note

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last cards are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`, `core/cond.js`, `core/hero.js` (steps 440-445).

**File.** `core/effects.js` only. Change nothing else.

**Do.**

Create `core/effects.js` (part 1 of 3; about 130 lines in all). It applies the commands that change the state.

A `Step` is one command object whose **first key is its word** (`{"give": ["rapier"], "gold": 5}`). `content` has `items` (id to
item data, with `name`), `texts` (`data/texts.json`: `"received": "Rowan received {items}."`, `"level_up": "Rowan is now level
{level}."`), `pack.quests` (`{id: {name, kind, chapter}}`) and `srd.rules`. `applyEffect` returns `{lines, questAdded, levels}`: the
lines the runner should narrate, the name of a quest that was just added (or `null`), and the levels gained (0 when none). It shows
nothing itself.

Exports for this step:

- `EFFECTS`: exactly `['set-flag', 'quest', 'note', 'give', 'take', 'heal']`.
- `applyEffect(step, state, content)`: the word is `Object.keys(step)[0]`; a word not in `EFFECTS` throws
  `Error('not an effect: "<word>"')`. For this part (each returns `{lines: [], questAdded: null, levels: 0}` unless said):
  - `{"set-flag": f}`: `setFlag(state, f)`.
  - `{"quest": id, "to": "on" | "advance" | "done"}`: `id` must be in `content.pack.quests`, else throw `Error('unknown quest: "<id>"')`
    before changing anything. Note `questStatus(state, id)` before, then `moveQuest(state, id, to)`. If the status went from `'off'`
    to `'on'`, `questAdded` is the quest's `name`.
  - `{"note": text, "quest": id}`: `addNote(state, id, text)`.
  - `give`, `take`, `heal` come in parts 2 and 3; until then they may throw.

Import only `setFlag`, `moveQuest`, `addNote`, `questStatus` from `./state.js`.

**Acceptance test.** `node plans/v2-core-d/tests/step-446.mjs` (seconds). Syntax first: `node --check core/effects.js`.
