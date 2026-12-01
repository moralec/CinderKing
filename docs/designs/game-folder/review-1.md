# Review 1 of R1 "CinderKing gets a game folder of its own" (draft 1)

A cold read, checked against the code on branch `game-folder` (5750cf7). Line numbers are today's.

## Blockers

**1. The boundary check fails as soon as `cinderking` appears in the engine or the compiler.** (blocker)
`tests/lift.mjs:45` puts `OLD_BUNDLE = 'CinderKing'` in every game's words, and `wordRe` (`:88`) matches it case-insensitively
on word boundaries. `cinderking.save` is also CinderKing's `save_key`. `lift.boundary` reads `game-v2/package.json`,
`game-v2/test/data-check.mjs` and `tests/lib/*.mjs` (`engineFiles`, `:122-134`). `lift.boundary.compiler` reads strings in every
`tools/story/*.py` (`:137-145`). The draft puts the literal `../cinderking` in three of those places:
- D4: `package.json` `ship` is `--content ../cinderking`;
- D3: the default in `data-check.mjs`;
- D5: the `--content` defaults in `compile.py:543`, `storytree.py:28,462` and the paths in `item_stories.py:74,85`.

All of these are hits, and `tests/boundary-allow.txt` is empty. They also go against the draft's own aim ("an engine with no
CinderKing in it").
*Fix:* keep the game's name out of the engine and the compiler.
- `data-check.mjs` and the compiler take `--content` with no default (or one read from an env var, or a repo-level file).
- The CinderKing `ship` command lives outside `game-v2/`, for example in `tools/` or a root script. `r13-ship.mjs:9-11` then reads
  that command instead of `pkg.scripts.ship`.
- Or decide on allow-list lines, with their reasons, in the design.

**2. The review tests are not covered: 29 of the 52 read CinderKing's data from the folder they run in.** (blocker)
D3 names only `_game.mjs`. `game-v2/test/review/README.md` marks 29 tests "game": they read `game-v2/data`. Direct reads relative
to the working folder (`game-v2`):
- `r15-tiled-content.mjs:8,113`
- `r24-hidden-thing.mjs:7`
- `r28-sheet-title-menu.mjs:17`
- `r30-pages-browser.mjs:61`
- `r39-journal-stage0.mjs:9`
- `r40-audio-missing.mjs:11`
- `r41-counter-talk.mjs:12`
- `r43-paths-walkable.mjs:47,50,62`: the ground picture is read from `assets/maps/...` relative to the working folder.

Other routes to the same data:
- `r22-main-handlers.mjs:10` uses `new URL('../../data/maps/brindlemere.tmj', import.meta.url)`.
- `_battle.mjs:16` uses `F.loadGame(process.cwd())`, and r33-r36 go through it.
- `r25-subpath.mjs:11-13` serves the repo root and opens `/game-v2/index.html`, so the data is fetched at `/game-v2/data/...`. That
  is not under `/data/`, so D3's prefix rule never applies (see 5).

*Fix:* add a `CONTENT` for the review tests (env `CINDER_CONTENT`, default from the repo layout, kept out of the engine-scanned files)
and list every file above in D3. Give r25 a rule for a sub-path: "<page folder>/data/ and <page folder>/assets/".

**3. `tests/lift.mjs` reads the game's data from `ctx.dir` (the engine folder) in five places.** (blocker)
- `:204` and `:217`: `gameWords(ctx.dir)` reads `data/game.json`, so both boundary tests throw.
- `:239` and `:319`: `engineOf(ctx.dir)`. Its `contentDir` defaults to `engineDir`.
- `:392`: `ctx.dir/data/game.json`.

D3 changes only `loadData`. *Fix:* `run.mjs` puts the content folder in `ctx`, for example `ctx.content`. Each of the five lines
uses it, and so does `engineOf(ENGINE_DIR, ctx.content)`. `Session.start` (harness `:228-231`) also needs a `content` option,
not just `serve`.

## Should-fix

**4. The "nothing missed" guard cannot see most of the paths that break.** (should-fix)
`grep "game-v2/\(data\|assets\)"` finds only literal strings. These paths are built from parts, and the guard misses all of them:
- `os.path.join(ROOT, "game-v2", "data", ...)` in `item_stories.py:74,85`, `test_gate.py:10`, `test_sources.py:14`,
  `test_ids.py:15,162` and `test_emit_engine.py:23`;
- `GAME = os.path.join(ROOT, "game-v2")` in `helpers.py:14`, `stub.py:29` and `storytree.py:28`;
- `path.join(..., 'data', ...)` and reads relative to the working folder (findings 2 and 3);
- `sprints/v2pipe.sh` (finding 7).

*Fix:* for the proof, rely on running everything (finding 9). Also grep for `"game-v2"` as a path part, for `process.cwd()`, and for
`'data/` or `'assets/` reads in tests.

**5. D3's serving rule needs to be exact.** (should-fix)
- (a) Order. An `overlay` must still beat the content folder. `lift.chapters.play` (`lift.mjs:332-334`) overlays `/data/game.json`
  and `/data/story/C1.json`, and `--bundle` overlays `/dist/game.js`.
- (b) The root check `f.startsWith(root)` (harness `:28`) must accept the content root too.
- (c) To match `build.mjs:78-84`, `/data/` should come from the content folder only. `/assets/` should fall back to the engine only
  for `ENGINE_ASSETS`. A wider fallback lets a stray `game-v2/assets/x.png`, or a `game-v2/data/` that a card wrote back (finding 7),
  work unbundled and 404 in `ship/`. Export `ENGINE_ASSETS` from `build.mjs`. `data-check.mjs:47` has its own copy and could use it too.
- (d) Match on the path prefix only, so that `/test/review/assets/game.html` (the review page) is still served from the engine.

**6. The story tests' `helpers.GAME` is both the engine and the content folder.** (should-fix)
It is used for engine files in `test_schema.py:19` and `:55` and as the engine argument of `load_packs.mjs` (`test_any_chapter.py:319`).
It is used for CinderKing's data in `test_names.py:119`, `test_any_chapter.py:20,287,332`, `test_schema.py:62-63` and `helpers.py:33,76`.
`stub.py:77-78` copies `GAME/data` and links `GAME/assets`, and the `lift.chapters.*` tests run on what it builds.
Repointing `GAME` breaks the engine uses. *Fix:* split it into `ENGINE` and `CONTENT` in `helpers.py` and `stub.py`, and say so in D5.
"Fixtures that name game-v2/data" undersells the change.

**7. The card pipeline is left pointing at the old layout.** (should-fix)
`sprints/v2pipe.sh` is not mentioned:
- `:9` copies a card's touched files to `game-v2/$f`. Cards touch `data/...`: v2-book-reader, v2-signs, v2-items-card and 7 more.
  After the move such a card would write `game-v2/data/` back.
- `:10-13` run the review tests in a temporary copy of `game-v2` only. That copy has no data after the move.
- `queue.json` cards have `start_dir: .../game-v2`. The entries have no status field, so "future cards only" (D5) cannot be told
  apart from the rest.

*Fix:* add v2pipe.sh to D5. Map `data/` and `assets/` touches to `cinderking/`, and give the review run its content folder.
Or state that the pipeline is retired.

**8. `bundle` needs an explicit command.** (should-fix)
`build.mjs:62` writes `--bundle-only` output to `--out`, which defaults to the content folder. `--content ../cinderking --bundle-only`
would write `cinderking/dist/game.js`. Write `--content <c> --bundle-only --out .` into D4. `game-v2/dist/` is not in
`game-v2/.gitignore`, so add it there. `--content .` stops working after the move, because `game-v2/data/game.json` is gone.

**9. The "nothing changed" proof has gaps.** (should-fix)
- (a) Compare the list of files in `ship/` (no file added or lost), not only the hashes. Include `index.html` and
  `index-bundle.html`: they get their titles from `game.json`.
- (b) "Apart from the build's own timestamps": `build.mjs` writes no timestamps. The output should be identical, so drop that
  exception.
- (c) Running the review tests from `game-v2` already fails today for every test that reads `plans/` (`game-v2/plans/` is empty).
  The real run is v2pipe's copy with the cards copied into `plans/` (`v2pipe.sh:10`). Define the before and after run that way and
  record the "before" list of FAIL lines.
- (d) Name the old build's run too (`node tests/run.mjs`, `game/`). The changed harness serves it, so it should show no change.
- (e) `dist/game.js` being identical is expected because no engine code changes. It says nothing about the serving change. The
  suite proves that part.

## Nits

**10. File counts.** 134 files are tracked under `game-v2/assets`. The engine keeps 6 (2 fonts and 4 icons), so 128 move, not 132.
The `assets/ui` check (D2) holds. Engine code names only `ui:pin`, `ui:coin`, `ui:heart` and `ui:star` (`pages/hud.js:68-83`). Every
other `ui:*` picture is named only in data (`items.json`, `layouts.json`, the packs, `shops.json`). The other 15 are game pictures.

**11. Defaults relative to the script.** "Defaults to `../cinderking`" should mean relative to the script's own folder, not the
working folder. `data-check.mjs:22` and `run.mjs:49` resolve against the working folder today.

**12. `book-mock` needs no content folder.** It loads only the engine's fonts and `dev/book-pics` (`book-mock.js:8-9,513`). Only
`dev/walk` (`walk-test.mjs:15`, `walk.js:28`) does.

**13. Live text the plan does not list:**
- `story/drafts/BOOK-*.md` and `FROM-THE-OLD-GAME.md` link `../../game-v2/assets/books/...` (about 48 links). These are the live
  story sources.
- `game-v2/test/review/README.md`, `tools/story/README.md:17,25,281,287`, and the docstring in `bookdraft.py:12`.
- The wait messages in `tests/play.mjs:42` and `tests/v2.mjs:26`.
- `.gitignore:29`.
- `data/story/emit-engine-report.md:6` (also in `tools/story/out/`) names `game-v2/data/maps/...`. It is shipped. Recompiling
  changes it, which affects the hash proof. Decide whether to recompile or leave it.

**14. A filesystem copy is not clean.** Copying `game-v2/` still copies `ship/`, `ship-sample/` and `dist/` (gitignored, but on
disk). That is CinderKing's built game. D4 keeps `ship/` in the engine folder on purpose; say so next to the "copying game-v2/"
claim.
