# R1: CinderKing gets a game folder of its own

Draft 2, 1 Dec 2026, after review 1 (`review-1.md`: 14 findings, each answered in the record). Step R1 of the second refactor
(docs/BACKLOG.md). Record: docs/design-records/game-folder.md.

## What and why

`game-v2/` is now an engine that builds any game folder (Half 1). The sample game already has a folder of its own
(`game-v2/test/sample-game/`), but CinderKing's own data and pictures still sit inside the engine: `game-v2/data/` (30 files: game.json,
cast, items, texts, 8 maps, the story pack P) and the game's part of `game-v2/assets/` (128 files: books, people, portraits, maps, foes,
sfx and the rest). R1 moves them out, so that:

- copying the engine's sources copies no CinderKing;
- Chapter 1's files land straight in CinderKing's folder (the reason R1 goes before Chapter 1).

**It is a move. No behaviour changes.** The built game is the same, file for file, as it is today (see "How we know nothing changed").

**What it copies.** Tuxemon keeps each game's content in `mods/<game>/`, apart from the engine's code. Solarus runs a quest folder
(`solarus-run <quest>`) that the engine never contains, and the engine has no default quest. Here the engine is `game-v2/` and the quest
is `cinderking/`.

## Decisions

- **D1. Where.** `cinderking/` at the repo root (the author, 1 Dec), with `data/` and `assets/` inside, the same shape as the sample game.
  The sample game stays where it is: it is the engine's own test.
- **D2. What moves.** Moved with `git mv` so history follows the files:
  - all of `game-v2/data/` goes to `cinderking/data/`;
  - all of `game-v2/assets/` goes to `cinderking/assets/`, except the engine's own pictures in `build.mjs`'s `ENGINE_ASSETS`
    (`assets/fonts/`, `assets/ui/{pin,coin,heart,star}.png`).

  **Found in step 2:**
  - `game-v2/dev/book-pics/` (the books' picture sources) is CinderKing content too. The story compiler reads it from the game folder
    (`emit_engine.py` `book_pic`), so it moved to `cinderking/dev/book-pics/`.
  - The build ran esbuild from whatever folder it was started in, and the bundle's path comments followed that folder.
    `build.mjs` now runs esbuild from the engine's parent folder, so `npm run ship` from `cinderking/` gives the same bytes.

  - Frozen card tests (steps 763, 781, 798, 800, 810) run `node test/data-check.mjs` with no argument, and review test r13 runs
    `npm run ship` in a laid-out copy. So the engine keeps "the game is the folder you run in" as its default, which is what
    Solarus does with no quest path, and which names no game: `data-check.mjs` without `--content` checks the engine folder
    itself, and `game-v2/package.json` `ship` is `--content .`. In the repo's engine folder, which holds no data, both say so.
    CinderKing's own build is `npm run ship` in `cinderking/`.
  - Card test `step-790` (V2BR, finished) runs `compile.py P` without `--content`. D3 makes `--content` required, so it is listed in
    `sprints/v2-superseded.txt`. `lift.compiler.gate` (the Prologue compiles to the committed pack, byte for byte) and
    `lift.compiler.unit` keep checking what it checked.

  Review 1 checked the list. Engine code names only those four `ui:` pictures; the other 15 in `assets/ui/` are named only in data.
- **D3. No game name in the engine or the compiler: `--content` is required there (review 1, finding 1).** Today `lift.boundary`
  and `lift.boundary.compiler` fail on the word "cinderking" in `game-v2/` sources, `tests/lib/*.mjs`, `tools/build.mjs` and
  `tools/story/*.py`. So none of them gets a default game, which is Solarus's rule:
  - `game-v2/test/data-check.mjs` (its default today is the engine folder, which will hold no game);
  - `tools/story/compile.py` and `storytree.py`;
  - `tests/lib/harness.mjs` and `tests/lib/v2data.mjs`;
  - `game-v2/package.json`: `bundle` becomes `node build.mjs --bundle-only --out .`, and `ship` is removed from it.

  CinderKing's own commands live with CinderKing:
  - `cinderking/package.json` holds `ship` (`node ../game-v2/build.mjs --content . --out ../game-v2/ship`);
  - `tests/run.mjs`, which is CinderKing's own suite and is not scanned, defaults `--content` to `../cinderking`.

  `ship/` stays at `game-v2/ship`, so the Powerboat port and the handheld notes do not change. `game-v2/dist/` is added to `.gitignore`.
- **D4. How CinderKing runs unbundled (the author, 1 Dec: serve both folders).** The served layout is what `build.mjs` would write, without a build:
  - `build.mjs` exports `ENGINE_ASSETS`.
  - `harness.serve(dir, { content, overlay })` and `Session.start(dir, { content, … })` look up each request in this order:
    1. an overlay entry (as today; `--bundle` and `lift.chapters.play` rely on it);
    2. a path that **starts with** `/data/`: the content folder only;
    3. a path that starts with `/assets/`: the content folder, then the engine, but the engine only for `ENGINE_ASSETS`;
    4. anything else: the engine folder.

    Only the path prefix is matched, so `/test/review/assets/game.html` still comes from the engine. The harness's root check accepts both roots.
  - `tests/run.mjs --content <folder>` puts it on `ctx.content`. `loadData`, `lift.mjs` (its five reads, `:204 :217 :239 :319 :392`),
    `play.mjs` and `v2.mjs` read the game from `ctx.content`, never from `ctx.dir`.
  - The review tests (`game-v2/test/review/`): 29 of the 52 read the game's data, through relative reads, `../../data` (r22),
    `_battle.mjs`, `_game.mjs`, and r25's `/game-v2/data/`. They get one helper in a shared file, `content()`, that reads
    `process.env.CONTENT` (required: no default, by D3). Each test reads data through `content()` and serves through `serve(…, { content })`.
  - **Amended in step 1 (1 Dec), replacing the `content()` helper above:** the review tests and the cards' step tests run in a
    **laid-out copy**: the engine with the game folder's `data/` and `assets/` copied over it, which is the layout `build.mjs`
    writes. `v2pipe.sh` already makes such a scratch copy. The reason is that the cards' own helpers serve and read their working
    folder (`sprints/cards/v2-base-b/tests/browser.mjs:11` serves `process.cwd()`), and finished cards are records that are never
    edited (D6). So the review tests need no change, and no `CONTENT` variable is read by them.
  - `game-v2/dev/walk` serves the same way. `book-mock` loads only engine fonts and needs nothing.
  - Every default path is resolved from the script's own folder, never the working folder.
- **D5. Tools and the card pipeline follow the move.**
  - The story tools' and tests' `GAME` is split into `ENGINE` (`game-v2`, for `core/schema.json` and `cond.js`) and `CONTENT`
    (`cinderking`, set in the tests' helpers and `stub.py`, never in `tools/story/*.py`).
  - Path fixes, including paths built from parts (`os.path.join(ROOT, "game-v2", "data")`): `item_stories.py`, `tools/maps/export_tmj.py`, `roofmask.py`.
  - `sprints/v2pipe.sh`:
    - a card's `data/…` and `assets/…` files are copied into `cinderking/`, its code into `game-v2/`;
    - the review tests in its scratch copy run with `CONTENT=$CK/cinderking`;
    - the suite runs with `--content cinderking`.
  - `sprints/queue.json` has no status field. Its entries' `start_dir` is the engine, which does not move, so nothing in it changes.
- **D6. What is not touched, and what is.**
  - **Not touched.** These keep their old paths because they are the record: finished cards (`sprints/cards/*`), past design
    docs, logs, and the shipped `cinderking/data/story/emit-engine-report.md` (a generated report, renewed at the next compile;
    editing it would change a shipped file). `board/` scripts are local review tools; any that break are fixed when next used.
  - **Updated:**
    - `docs/WHERE.md`: a `cinderking/` row, and `game-v2/` becomes "the engine and its sample game";
    - `game-v2/README.md`, `game-v2/test/review/README.md`, `tools/story/README.md`;
    - `PROVENANCE.md` (63 paths) and the picture links in `story/drafts/BOOK-*.md` (about 48), rewritten mechanically;
    - the wait messages in `tests/play.mjs` and `tests/v2.mjs`;
    - `.gitignore:29`, `HANDOVER.md`, `MEMORY.md`.
  - Not in scope: a plain `cp -r game-v2` still carries the git-ignored `ship/`, `ship-sample/` and `dist/`. "Copy the engine" means its tracked files.

## Steps (one branch, `game-folder`; each a commit)

1. The two-folder serving (D4) and `--content` (D3, D4), tested with the folder **not yet moved** (`--content game-v2`). Nothing
   visible changes, and the suite and review tests give the baseline's results.
2. The move (`git mv`) plus the path changes in D3 to D5. Structural only.
3. Docs (D6).

## How we know nothing changed

The baseline was taken on `main` before any change (in the session's scratch folder).
- **Build.** Rebuild `ship/`. The **list** of files and the hash of every file must equal the baseline's (168 files), and the same
  for the sample game's build (54). The build writes no timestamps, so there is no exception.
- **Tests.** Each must give the same results as on `main`:
  - the full v2 suite (`node tests/run.mjs --v2`);
  - the story tests;
  - `data-check.mjs` on both games;
  - the old `game/` suite (`node tests/run.mjs`);
  - the review tests, run the way `v2pipe.sh` runs them (a scratch copy with the cards' plans; run from `game-v2/` they fail today
    because `plans/` is empty).
- **Guard.** No live file names the old locations. That means a grep for `game-v2/(data|assets)` **and** for
  `"game-v2", "data"` / `"game-v2", "assets"`, plus `lift.boundary` passing, plus the suite green, over everything outside the D6 record folders.
- **Handheld.** A handheld test is optional: the `ship/` hashes prove the screen cannot change. The author decides.
