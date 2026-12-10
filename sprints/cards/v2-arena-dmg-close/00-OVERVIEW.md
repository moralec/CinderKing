# Card V2DC: the damage numbers go with the fight. One step, 1002, after V2DB.

The suite after V2DB found the panels' damage numbers (card V2DN) left on the screen when a fight closed while one still showed.
`close()` in `systems/arena.js` now takes them away with the rest of the fight's words. Red/green checked engine-only (9 Dec):
the test fails on the engine at V2SE (5 texts left) and passes with the reference diff; steps 998 and 999 still pass.
