# Card V2MR: the map page can leave out the road names (step 991)

Play notes 8 Dec, the author on the handheld: "On the map, i suggest we remove the names of the adjacent areas as they take too much
space". `layouts.worldmap.area.roads === false`: the area page writes no neighbour names at its roads, and draws no box behind them.
No `roads` key, or true: the names stay as now (step 986 still checks them).

CinderKing's data gets `layouts.worldmap.area.roads: false` by hand (inert until this card lands).

Test: `tests/step-991.mjs` (headless browser, CinderKing's folder as the game; V2M1's helper from the card folder when the build has
no plans/v2-map-m1). Checked 8 Dec in an engine-only build: 2 failures before, passes with the reference diff; step 986 still passes.

## Rules

Touch only `pages/worldmap.js`. Never edit a test. Do not create `data/`.
