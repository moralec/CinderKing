# Step 412: core/state.js part 2: used things, notes, where Rowan is, whose line comes next

Feature: **engine v2** (code). The game is being rewritten as a small engine (design: CinderKing docs/designs/engine-v2/). Every file
of `core/` is plain JavaScript: an ES module with **named exports only** (no default export), no classes needed, **no browser
things** (no `window`, `document`, `Phaser`), so it runs in Node. Errors are thrown as `Error` with a message naming the value.
Comments say why, briefly.

**File.** `core/state.js` only. Create the folder if it is missing. Change nothing else.

**Do.**

Add to `core/state.js` (part 2; keep part 1 as it is). Exports:

- `markUsed(state, id)` / `isUsed(state, id)`: adds `id` to `state.used` once / true when it is there.
- `addNote(state, quest, text)`: appends `text` to `state.notes[quest]` (making the list if needed), in order; the same text twice is kept twice.
- `setAt(state, map, x, y, facing)`: sets `state.at` to `{map, spot: null, x, y, facing}`.
- `turn(state, who)`: which of a person's plain lines comes next: `state.seen.lines[who]`, 0 at first.
- `setTurn(state, who, n)`: sets `state.seen.lines[who] = n`.
Each change touches only its own key.

**Acceptance test.** `node plans/v2-core-a/tests/step-412.mjs` (seconds). Syntax first: `node --check core/state.js`.
