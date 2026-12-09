# Card V2BW: no game name in the arena's space message (step 992)

The suite's boundary check (tests/lift.mjs lift.boundary, 9 Dec): "1 game word(s) in the engine: rowan at engine/core/content.js:446".
The arena's check of `arena.space` names the hero in its error text ("so Rowan can reach a foe"). The engine names no game's people:
the message says "the hero" instead. Nothing else changes.

Test: `tests/step-992.mjs` (reads core/content.js; no browser). Fails before, passes with the reference diff.

## Rules

Touch only `core/content.js`. Never edit a test. Do not create `data/`.
