# R1: CinderKing gets a game folder of its own

Draft 1, 1 Dec 2026. Step R1 of the second refactor (docs/BACKLOG.md). Record: docs/design-records/game-folder.md.

## What and why

`game-v2/` is now an engine that builds any game folder (Half 1). The sample game already has a folder of its own
(`game-v2/test/sample-game/`), but CinderKing's own data and pictures still sit inside the engine: `game-v2/data/` (30 files: game.json,
cast, items, texts, 8 maps, the story pack P) and the game's part of `game-v2/assets/` (books, people, portraits, maps, foes, sfx and
the rest: 132 files). R1 moves them out, so that:

- copying `game-v2/` copies an engine with no CinderKing in it;
- Chapter 1's files land straight in CinderKing's folder (the reason R1 goes before Chapter 1).

**It is a move. No behaviour changes.** The built game (`ship/`) is byte-for-byte what it is today, apart from the build's own
timestamps.

**What it copies.** Tuxemon keeps each game's content in `mods/<game>/`, apart from the engine's code. Solarus runs a quest folder
(`solarus-run <quest>`) that the engine never contains. Here the engine is `game-v2/` and the quest is `cinderking/`.

## Decisions

- **D1. Where.** `cinderking/` at the repo root (the author, 1 Dec), with `data/` and `assets/` inside, the same shape as the sample game.
  The sample game stays where it is: it is the engine's own test.
- **D2. What moves.** With `git mv` (history follows the files):
  - all of `game-v2/data/` goes to `cinderking/data/`;
  - all of `game-v2/assets/` goes to `cinderking/assets/`, except the engine's own pictures that `build.mjs` already names
    (`ENGINE_ASSETS`: `assets/fonts/`, `assets/ui/{pin,coin,heart,star}.png`), which stay with the engine.

  If one of the 19 files in `assets/ui/` other than those four is actually an engine picture (drawn by engine code for every game),
  it stays too. The step checks each one against the code before moving it.
- **D3. How CinderKing runs unbundled (the author, 1 Dec: serve both folders).** It runs the way `build.mjs` lays a game out, without
  a build: the engine's files come from `game-v2/`, and the game folder's `data/` and `assets/` are served over them. A game picture
  wins over an engine picture with the same path, as in the build.
  - `tests/lib/harness.mjs` `serve(dir, …)` gains `content`: a request under `/data/` or `/assets/` is looked up in the content folder
    first, then in the engine.
  - `tests/run.mjs` gains `--content <game folder>`. It defaults to `../cinderking` with `--v2`. The data the suite checks
    (`loadData`) is read from the content folder.
  - `game-v2/test/review/_game.mjs` and the dev pages (`dev/walk`, `dev/book-mock`) serve the same way.
  - `game-v2/test/data-check.mjs` already takes `--content`; only its default changes (to `../cinderking`).
- **D4. The build and the port.** `package.json`: `ship` becomes `node build.mjs --content ../cinderking --out ship`, and `bundle`
  writes `game-v2/dist/game.js` as before. `ship/` stays in `game-v2/`, so the Powerboat port and the handheld deploy notes do not change.
- **D5. Tools that write or read the game's files** follow the move:
  - `tools/story/compile.py` and `storytree.py`: the `--content` default becomes `cinderking/`;
  - `emit_engine.py` still reads `game-v2/core/schema.json` (the schema is the engine's);
  - `item_stories.py`, `tools/maps/export_tmj.py`, `roofmask.py`: paths and help text;
  - the story tests' fixtures that name `game-v2/data`;
  - `sprints/queue.json`: future cards only, not finished ones.
- **D6. What is not touched.** Finished cards (`sprints/cards/*`), past design docs and logs keep the paths they had: they are the
  record. `board/` scripts are local review tools; any that break are fixed when next used. Live docs are updated: `docs/WHERE.md`
  (a `cinderking/` row; `game-v2/` becomes "the engine and its sample game"), `game-v2/README.md`, `PROVENANCE.md` (63 paths,
  rewritten mechanically), `HANDOVER.md`, `MEMORY.md`.

## Steps (one branch, `game-folder`; each a commit)

1. Serving: `harness.serve` with `content`, and `run.mjs --content`. Tested first with the folder **not yet moved**
   (`--content game-v2`), so this commit changes nothing visible.
2. The move (`git mv`) plus the path changes in D3 to D5. Structural only.
3. Docs (D6).

## How we know nothing changed

- Before step 1, build `ship/` and record a hash of every file in it. After step 3, rebuild: every hash in `data/`, `assets/` and
  `vendor/` must be the same, and `dist/game.js` must be identical (the bundle has no game data in it).
- The full v2 suite (`node tests/run.mjs --v2`), the story tests (`python3 -m pytest tools/story/tests`), `data-check.mjs` on both
  games, the review tests (`game-v2/test/review`) and the sample game's build: the same results as on `main` before the move.
- A handheld test is optional (the screen does not change, and the `ship/` hashes prove it). The author decides.

## Risks

- **A path missed.** Something reads `game-v2/data` or `game-v2/assets` and nobody notices. Guard: after the move,
  `grep -rn "game-v2/\(data\|assets\)"` over live code (not the D6 record folders) must come back empty, and the suite must be green.
- **Sprint runner cards.** A card's `start_dir`/`check` naming the old paths. Only queued cards are rewritten. None is queued now.
