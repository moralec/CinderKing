# Engine v2, card A: the pure core (steps 409-414)

The author approved a rewrite of the game as a small engine of our own (CinderKing docs/design-records/engine-v2.md, 27 Nov). These six steps write its first four files, which are pure logic and run in Node: `core/rng.js` (seeded random numbers), `clock.js` (a clock the screen ticks), `state.js` (the one game state, in two parts) and `bag.js` (the bag, gold and what Rowan wears, in two parts). Each step's page gives the exact exports; its test checks them. Write only the file the step names.
