# Step 821: core/store.js: the replies asked are saved and read back (an old save: asked [])

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file is an ES module with
**named exports only** (no default export). Files of `core/` are pure (no imports of drawing, no `Phaser`, `window`, `document`); files
of `systems/` and `pages/` draw **only through the engine object** they are given (`engine.draw`, `engine.text`, `engine.screen`), so
their tests run them in Node with stand-ins. No story word or colour in code: colours come from `engine.content.layouts`. Errors are
thrown as `Error` with a message naming the value. Comments say why, briefly. Every file of the game exists and is reviewed (cards
V2CA to V2SG): change only the file this step names, and keep everything else in it as it is.

**Why.** Step 820 added `state.asked` (the ids of the replies Rowan has asked). A reply that is gone after it was asked must stay gone
after Save and Continue, so the save keeps the list. Saves written before this card have no `asked`; they must still load (no new
save version: the list simply starts empty).

**The file today** (D14): `SAVE_KEYS` lists the keys a save record holds (`'save', 'saved', 'playtime', 'at', 'hero', 'bag', 'gold',
'flags', 'quests', 'notes', 'used', 'seen', 'rng'`); `writeSave(state, storage, when)` writes exactly those keys. `parse(text)` (used
by both `hasSave` and `readSave`) reads the JSON, upgrades an old version step by step (`UPGRADES`), then refuses (returns `null`)
a save that `broken(s)` finds wrong (`broken` checks each key the game relies on, e.g. `isStrList(s.flags)`, `isStrList(s.used)`).
`SAVE_VERSION` is 2.

**File.** `core/store.js` only.

**Do.**

1. `SAVE_KEYS`: add `'asked'` (after `'used'`), so `writeSave` writes `state.asked`.
2. In `parse`, after the upgrades and before `broken`: when the save has no `asked` (`undefined`), set `asked` to `[]`. Do **not**
   change `SAVE_VERSION` and add no upgrade.
3. In `broken`: `asked` that is not a list of strings makes the save broken (as `used` does; you may return `'flags'` or
   `'asked'`). So `hasSave` is `false` and `readSave` returns `null` for such a save, and never throws.

Everything else (the dropping of unknown items, quests and maps; `hasSave`; the other checks) stays exactly as it is.

**Acceptance test.** `node plans/v2-replies-once/tests/step-821.mjs` (seconds: the real store with a storage stand-in and the build
folder's own `data/`). Syntax first: `node --check core/store.js`.
