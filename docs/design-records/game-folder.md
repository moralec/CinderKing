---
design: game-folder
status: approved
review: docs/designs/game-folder/review-1.md
approved-by: operator
approved-on: 2026-12-01
approval-quote: yes
opened-on: 2026-12-01
needs-design-because: 2. a changed data shape something else reads (where the game's data and pictures live, read by the build, the suite, the story compiler and the map tools)
---

# R1: CinderKing gets a game folder of its own

Step R1 of the second refactor (docs/BACKLOG.md). CinderKing's data and pictures move out of the engine (`game-v2/`) into
`cinderking/` at the repo root, the same shape as the sample game. It is a move, with no behaviour change. Full draft:
docs/designs/game-folder/DESIGN.md.

Settled with the author, 1 Dec (questions in session):
- the folder is `cinderking/` at the root (not `games/cinderking/`);
- CinderKing runs unbundled by serving both folders (the engine, with the game's data/ and assets/ over it), not by building first;
- the review is a short design plus one fresh-context reviewer, not full EGM.

Amended in step 1, after approval (1 Dec): the review tests and card step tests run in a laid-out copy (engine + game folder, the
build's layout, as `v2pipe.sh` already makes) instead of reading `$CONTENT` through a helper. The cards' own frozen helpers serve
their working folder, and finished cards are never edited (DESIGN.md D4, the amended bullet). Reported to the author with step 1.

## Review findings

| # | Finding | Outcome | Note |
|---|---|---|---|
| 1 | The boundary checks (`tests/lift.mjs:45`, empty allow-list) fail on "cinderking" written into engine or compiler files as a default | fixed | D3: `--content` required in the engine, tests/lib and tools/story; CinderKing's `ship` moves to `cinderking/package.json`; only `tests/run.mjs` defaults to it (the author's yes, 1 Dec) |
| 2 | 29 of 52 review tests read CinderKing's data (relative reads, `../../data`, `_battle.mjs`, r25's `/game-v2/data/`); D3 named only `_game.mjs` | fixed | D4: one `content()` helper from `$CONTENT`; every review test reads and serves through it |
| 3 | `tests/lift.mjs` reads data from the engine folder in 5 places; `Session.start` needs `content` too | fixed | D4: `ctx.content`, read by loadData, lift, play, v2; `Session.start({ content })` |
| 4 | The grep guard misses paths built from parts and reads relative to the working folder | fixed | Guard also greps the joined forms; `lift.boundary` and the suite are part of the guard |
| 5 | The serving rule is underspecified (overlay priority, root check, ENGINE_ASSETS-only fallback, prefix match) | fixed | D4: the four-step lookup order, prefix-only, ENGINE_ASSETS exported from build.mjs |
| 6 | The story tests' `helpers.GAME` means both engine and content (and `stub.py`) | fixed | D5: split into ENGINE and CONTENT |
| 7 | `sprints/v2pipe.sh` copies card data into `game-v2/` and runs review tests on a copy with no data | fixed | D5: data/assets go to `cinderking/`, `CONTENT` and `--content` set; queue.json needs no change (start_dir is the engine) |
| 8 | `bundle` without `--out .` writes into the content folder; `game-v2/dist/` not ignored | fixed | D3: `--bundle-only --out .`; `game-v2/dist/` in .gitignore |
| 9 | Proof gaps: compare the file list, no timestamp exception, review tests fail from game-v2 today, include the old game/ suite | fixed | "How we know nothing changed" rewritten |
| 10 | 128 asset files move, not 132 (ENGINE_ASSETS complete) | fixed | Count corrected |
| 11 | Default paths should resolve from the script's folder | fixed | D4, last line |
| 12 | book-mock needs no content folder; only dev/walk does | fixed | D4 |
| 13 | Live text not listed (BOOK-*.md links, two READMEs, wait messages, .gitignore:29, shipped emit-engine-report.md) | fixed | D6 lists them; the shipped report is left as a generated record (editing it would change a shipped file) |
| 14 | A plain copy of game-v2/ still carries ship/, ship-sample/, dist/ | rejected | They are git-ignored build outputs; "copy the engine" means its tracked files (D6) |
