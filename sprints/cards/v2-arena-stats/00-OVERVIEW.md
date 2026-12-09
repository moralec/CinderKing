# Card V2DS: the arena's numbers from the D&D stats (step 996)

Design: docs/designs/action-battle/addendum-g-from-stats.md, approved 9 Dec ("this is awesome"; the formulas in the engine and the
knobs in data: "approved"). The author: "make the parameters (long reach for example) something that we can deduce directly from the
stats in D&D. So it fits the lore and the rules seamlessly." After Tuxemon: a monster's battle numbers by formula from its stats.

Card V2RD (addendum F) is in. This card adds `core/arena-stats.js` (pure: KNOBS, mod, knobs, fastest, foeMoves, dexFor, heroMoves),
uses it in `systems/arena.js` arenaInput (a number written in battle.json wins), lets `core/content.js` accept the numbers left out
and check `arena.from_stats` (and the arena sound moment `dodge`, which V2RD plays), and makes `test/data-check.mjs`'s start-spot rule
use the derived numbers. CinderKing's data drops its hand-set numbers after it lands.

Test: `tests/step-996.mjs` (node only; part 3 copies CinderKing's data to a temp folder). Checked 9 Dec on V2RD's reference build:
fails before, passes with the reference diff. Old tests 956 and 960 were changed the same day to drop only what addendum G removes
(moves.default required; arenaInput throwing with no moves; exact moves objects); they pass before and after.

## Rules

Touch only the four files. Never edit a test. Do not create `data/`.
