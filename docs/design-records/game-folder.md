---
design: game-folder
status: in-review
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

## Review findings

| # | Finding | Outcome | Note |
|---|---|---|---|
