# Step 641: core/store.js part 2: read a save back, upgraded and cleaned (readSave, UPGRADES)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/, page D14 and DESIGN 7.4). Every
file of `core/` is plain JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no
`window`, `document`, `localStorage`, `Phaser`), so it runs in Node. Errors are thrown as `Error` with a message naming the value.
Comments say why, briefly. The core files of earlier cards are here; this file imports none of them.

**The save rules** (DESIGN 7.4): ids are forever; a save carries a version number and is brought up to date by a list of small
upgrade functions, one version at a time; **unknown things are dropped, never a crash** (the caller writes the log line).

**What `content` holds here** (APPENDIX-A A1, A4): `content.game` (`save`: the version number, `maps`: the map ids, `start`:
`{at: 'map#place', facing}`), `content.items` (one table, item id to item data), `content.pack.quests` (quest id to quest data).

**File.** `core/store.js` only. Change nothing else.

**Do.**

Add to `core/store.js` (part 2; keep `SAVE_KEY`, `SAVE_VERSION`, `hasSave`, `writeSave` as they are). Export:

- `UPGRADES`: a list of functions; `UPGRADES[n - 1]` takes a save of version `n` and returns a **new** object of version `n + 1`
  (never changing the one it was given). For now it holds one function, version 1 to 2: a version 1 save had no `notes` and no
  `seen`; the new object is a copy with `notes: {}` added when it is missing, `seen: {covers: [], lines: {}}` added when it is
  missing, and `save: 2`.
- `readSave(storage, content)`: returns `{state, dropped}` or `null`.
  1. If `content.game.save` is not `SAVE_VERSION`, throw `Error` naming that number (the game and the store disagree).
  2. Read the text under `SAVE_KEY`; when there is no save this game can read (exactly when `hasSave` is false), return `null`.
  3. Upgrade step by step: while its `save` is below `SAVE_VERSION`, replace it with `UPGRADES[save - 1](it)`; if an upgrade does
     not give exactly the next version, throw naming the version it was given.
  4. Drop what the content no longer has, listing each in `dropped` (strings, in this order):
     - every id of `bag` that `content.items` lacks: removed, listed as `'item:<id>'`;
     - every slot of `hero.worn` whose id `content.items` lacks: the slot removed, listed as `'item:<id>'`;
     - every quest id of `quests` or `notes` that `content.pack.quests` lacks: removed from both, listed once as `'quest:<id>'`;
     - when `at.map` is not in `content.game.maps`: `at` becomes the start, `{map, spot, x: null, y: null, facing}` from
       `content.game.start.at` (`'map#spot'`) and `content.game.start.facing`, listed as `'map:<id>'`.
  5. Return `{state: <the save, now version SAVE_VERSION>, dropped}` (`dropped` is `[]` when nothing was dropped).

**Acceptance test.** `node plans/v2-pages-a/tests/step-641.mjs` (seconds; Node). Syntax first: `node --check core/store.js`.
