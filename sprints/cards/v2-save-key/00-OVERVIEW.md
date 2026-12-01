# Card V2NS: the save under the game's own name (steps 923-926)

Engine rework, Half 1, Phase 1.1 "Names out", row 1.1.5 and "The save's name" (docs/designs/engine-rework/design.md; approved 30 Nov,
record docs/design-records/engine-rework.md). The design's **card 4**. Queue after V2NR has landed (both touch `hook.js`: the
cards-same-file rule; its tests also play the sample game from New game).

| step | files | what |
|---|---|---|
| 923 | `core/store.js` | `SAVE_KEY` goes; `keyOf(content)` = `content.game.save_key`; `hasSave(storage, content)`, `writeSave(state, storage, when, content)`, `readSave(storage, content)` use it |
| 924 | `core/content.js` | `loadContent` throws `ContentError(... save_key ..., 'data/game.json', 'save_key')` when `save_key` is missing or empty |
| 925 | `pages/title.js`, `pages/menu.js` | `hasSave(engine.storage, engine.content)`; the Save page's `writeSave(..., engine.content)` |
| 926 | `hook.js` | `actions.save`: `writeSave(..., engine.content)` (`main.js:374` and the hook's load already pass the content to `readSave`) |

CinderKing's `data/game.json` already has `"save_key": "cinderking.save"` (Phase 1.0, row 1.0.5), so no save moves; the sample game's
is `sample.save`. Between steps 923 and 926 the game cannot start (the title calls `hasSave` without the content): the card lands only
as a whole.

**Tests:**

- `tests/step-923.mjs` (Node): with the sample's content, `writeSave` stores under `sample.save` and nothing else, returns true;
  `hasSave` is true; `readSave` returns the state ("Tamsin", nothing dropped). With only a `cinderking.save` entry, `hasSave` for the
  sample is false and `readSave` null, while CinderKing sees it. Kept save 6 (`assets/P-6-morning.json`, a copy of
  `tests/saves/P-6-morning.json`: the runner's build has no `tests/saves/`) reads with nothing dropped and the file's state (stamp left
  out); CinderKing writes under `cinderking.save`. `store.js` exports no `SAVE_KEY`.
- `tests/step-924.mjs` (Node): the sample game loads; a `game.json` without `save_key`, with `""`, with `5`: each throws a ContentError,
  field `save_key`, file `data/game.json`, one line naming both.
- `tests/step-925.mjs` (browser, sample game): the Save page stores under `sample.save` only; with only a `cinderking.save` the title
  offers no Continue; with a `sample.save` it does.
- `tests/step-926.mjs` (browser, sample game): the hook's save stores under `sample.save` only; its load reads it back (the hero at the
  saved cell).

Fail, then pass: each FAILS on the current tree, on the tree with V2NA, V2NW and V2NR landed, and on the tree with this card's earlier
steps in (925 and 926 there: "Cannot read properties of undefined (reading 'game')" from `keyOf`); each PASSES with the reference
(`save-key.diff`).

**The design's search** (rows 1.1.6-1.1.10: `SAVE_KEY`, `cinderking.save`, `hasSave(`, `writeSave(`, `loadContent(` over
`sprints/cards/*/tests/` and `game-v2/test/review/`) has 14 hits; steps 640 and 700 are already superseded. Run, the reference breaks
eleven tests (five more than the design's rows 1.1.6-1.1.9 name: 641, 642, 646, 701 and r30, through two stand-in game folders and one stage):

| test | breaks because | repair (in `after-landing.patch`) |
|---|---|---|
| `game-v2/test/review/r26-store.mjs` (row 1.1.6) | `hasSave(store(...))`, `writeSave(s, st, when)`: no content | pass `content` (lines 29, 33, 49); its stand-in game gets `save_key` (below) |
| `game-v2/test/review/r15-tiled-content.mjs` (row 1.1.7) | its stand-in `game.json` (line 68) has no `save_key` | add `save_key: 'room.save'` |
| `sprints/cards/v2-walk-a/tests/step-522.mjs` (row 1.1.8) | its stand-in `game.json` (line 18) has no `save_key` | add `save_key: 'cinderking.save'` |
| `sprints/cards/v2-m4-a/tests/step-704.mjs` (row 1.1.9) | imports `SAVE_KEY`; `hasSave(e.storage)` | `hasSave(e.storage, e.content)`; `removeItem(e.content.game.save_key)` |
| `sprints/cards/v2-replies-once/tests/step-821.mjs` (row 1.1.9) | `S.SAVE_KEY` (4), `writeSave`/`hasSave` without content | `game.save_key` (the build's own `data/game.json`); pass `content` |
| `sprints/cards/v2-chapter/tests/step-869.mjs` (row 1.1.9) | `St.SAVE_KEY` (3), `writeSave`/`hasSave` without content | `content.game.save_key`; pass `content` |
| `sprints/cards/v2-pages-a/tests/step-641.mjs` (row 1.1.10) | `writeSave(x, st, when)` (3); stand-in game without `save_key` | pass `content`; the stand-in game below |
| `sprints/cards/v2-pages-a/tests/step-642.mjs` (row 1.1.10) | stand-in game `plans/v2-pages-a/assets/game` has no `save_key`: no Continue | the stand-in game below |
| `sprints/cards/v2-pages-a/tests/step-646.mjs` (row 1.1.10) | the same: the Save page writes under `undefined` | the stand-in game below |
| `game-v2/test/review/r30-pages-browser.mjs` (row 1.1.10) | its stage (from card v2-pages-b) has a `game` with no `save_key`: the menu's Save writes under `undefined` | set `__stage.engine.content.game.save_key = 'cinderking.save'` in its set-up |
| `sprints/cards/v2-m4-a/tests/step-701.mjs` (row 1.1.10; not a search hit) | stand-in game `plans/v2-m4-a/assets/game` has no `save_key`: loadContent stops | the stand-in game below |
| stand-in games `sprints/cards/v2-pages-a/assets/game/data/game.json`, `sprints/cards/v2-m4-a/assets/game/data/game.json` | | add `"save_key": "cinderking.save"` |

Search hits that do not break: `step-868` (its stand-ins read the build's own `game.json`, which has `save_key`), `r31-pages-real`
(the real game, `cinderking.save` unchanged). Each repaired test was run on the reference tree with the patch applied, and passes;
nothing is retired, so `sprints/v2-superseded.txt` and `tests/RETIRED-PINS.md` do not change.

**After landing (Claude):** `patch -p1 < sprints/cards/v2-save-key/after-landing.patch` from the repository root, then the step tests
and review tests again, and `node tests/run.mjs --v2 --game game-v2 --only story,lift`.

Suggested queue entry (not queued; after V2NR has landed):
`{"round": "V2NS", "folder": "v2-save-key", "theme": "engine-v2", "steps": [923, 924, 925, 926], "needs": [], "check": "node plans/v2-save-key/tests/step-926.mjs", "cap": 120, "retries": 0, "stop_on_fail": true, "start_dir": "/home/moralec/Work/CinderKing/game-v2"}`
