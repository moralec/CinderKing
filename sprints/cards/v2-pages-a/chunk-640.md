# Step 640: core/store.js part 1: the save's key and version; is there a save; write one (SAVE_KEY, SAVE_VERSION, hasSave, writeSave)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, page D14 and DESIGN 7.4). Every
file of `core/` is plain JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no
`window`, `document`, `localStorage`, `Phaser`), so it runs in Node. Errors are thrown as `Error` with a message naming the value.
Comments say why, briefly. The core files of earlier cards are here (`core/state.js`, `core/bag.js`, `core/hero.js`, `core/story.js`,
...); this file imports none of them.

**What a save is** (APPENDIX-A A7): one JSON text under one key, holding only what happened. Its keys, and no others:
`save` (the version number), `saved` (an ISO date string), `playtime`, `at`, `hero`, `bag`, `gold`, `flags`, `quests`, `notes`,
`used`, `seen`, `rng`. The game state (`core/state.js` `newState`) has exactly these keys. The store never touches `localStorage`
itself: it is given a **storage object** with `getItem(key)` (a string or `null`) and `setItem(key, text)` (which may throw, for
example when the browser's storage is full).

**File.** `core/store.js` only. Change nothing else.

**Do.**

Create `core/store.js` (part 1 of 2; about 180 lines in all). It imports nothing. Export:

- `SAVE_KEY`: the string `'cinderking.save'`.
- `SAVE_VERSION`: the number `2` (the `save` number of `data/game.json`; a later step checks they agree).
- `hasSave(storage)`: `true` when `storage.getItem(SAVE_KEY)` holds a save this game can read, else `false`. A save can be read when
  the text parses as JSON, is a plain object (not an array, not `null`), and its `save` is a whole number from 1 to `SAVE_VERSION`.
  Anything else (no text, broken JSON, `"save": 3` from a newer game, no `save`) is `false`, never an error.
- `writeSave(state, storage, when)`: `when` is an ISO date string (`'2026-12-03T19:20:11Z'`). Sets `state.saved = when`, then
  writes with `storage.setItem(SAVE_KEY, text)` the JSON of a new object with **only the save's keys above**, taken from the state,
  with `save` = `SAVE_VERSION` and `saved` = `when` (any other key the state carries is left out). Returns `true`. If `setItem`
  throws, returns `false` (the game goes on; the page says the save failed). `when` that is not a string throws naming it.

**Acceptance test.** `node plans/v2-pages-a/tests/step-640.mjs` (seconds; Node, with a storage object kept in memory). Syntax first:
`node --check core/store.js`.
