# Card V2ABF: view() names `help` again (step 988, a fix after V2AB)

Card V2AB landed (abe2252) with `help: helping` missing from `view()`; step-963 (v2-arena-menu) fails on it. The game does not read
`view().help` (only the tests and the hook do), so play is unaffected. One line in `systems/arena.js`.

Test: `tests/step-988.mjs` runs step-963 and step-980. Checked: fails on the landed engine (abe2252), passes with the line back.

## Rules

Touch only `systems/arena.js`. Never edit a test.
