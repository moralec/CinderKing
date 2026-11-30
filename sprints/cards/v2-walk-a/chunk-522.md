# Step 522: core/content.js part 1: load the game's files (ContentError, loadContent)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. Files from earlier cards
are here (`core/rng.js`, `clock.js`, `state.js`, `bag.js`, `cond.js`, `story.js`, `hero.js` and the others of cards V2CA to V2CE). `core/tiled.js` was written by the steps before this one.

**File.** `core/content.js` only. Change nothing else.

**Do.**

Create `core/content.js` (part 1 of 2; about 200 lines in all). It loads `data/game.json` and every file it lists, and checks only
versions and that the ids about to be used exist (shapes are the data checker's job). It reads files only through the function it is
given (no `fetch`). Export for this step:

- `ContentError(message, file, field)`: a plain function (no class) that returns an `Error` with `message`, `name = 'ContentError'`,
  `file` (a path) and `field` (`null` when not given). It must also work when called with `new`.
- `loadContent(getJson)`: `getJson(path)` returns a promise of the parsed JSON of that path. Returns a promise of the `Content`:
  `{game, cast, items, shops, texts, layouts, audio, overlays, covers, backdrops, battle, defeat, srd: {rules, items, monsters}, pack, maps: {}}`.
  1. Read `'data/game.json'` first: that is `game`. Its `game` key must be `1`, else `ContentError` with file `'data/game.json'`,
     field `'game'`.
  2. Read each path of `game.files` (`cast`, `items`, ..., `defeat`), and the three of `game.files.srd` into `srd`. Read nothing
     else, guess no path.
  3. Read the first pack, `game.packs[0].file`, as `pack`.
  4. Versions: the files `cast`, `items`, `shops`, `texts`, `layouts`, `audio`, `overlays` must each have their own name as a key
     with the value `1` (`{"cast": 1, ...}`); the pack must have `"pack": 1`. Otherwise `ContentError` with that file's path and the
     key as field (`'data/cast.json'`, `'cast'`). `covers`, `backdrops`, `battle`, `defeat` and the `srd` files have no version.
  5. The map of `game.start.at` (the part before `#`) must be in `game.maps`, else `ContentError` with file `'data/game.json'`,
     field `'start.at'`.
  6. A file that cannot be read (`getJson` rejects) is `ContentError('cannot load "<path>"', path, null)`.
  7. **`items` in the Content is one table by id** (APPENDIX-A A5: "the engine reads both as one table"): every record of the SRD
     file's `items` list (`srd.items.items`, each with an `id`) and every record of the story file's `list` (`data/items.json`
     `list`), as `{id: record}`. A story item with the same id as an SRD one replaces it. `srd.items` stays the file as read. The
     other engine files (`core/effects.js`, `core/hero.js`, `core/shop-rules.js`, the HUD and pages) read items as `content.items[id]`.

**Acceptance test.** `node plans/v2-walk-a/tests/step-522.mjs` (seconds). Syntax first: `node --check core/content.js`.
