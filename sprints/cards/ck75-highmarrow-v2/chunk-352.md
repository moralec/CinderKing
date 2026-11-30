# Step 352: the roads to Highmarrow from the north, east and west end at the cliffs

Feature: **highmarrow** (a few lines of code)

**The change** (the author, 25 Nov: one road up, from the south). In Hollowhorn Hills (its south edge), Larkspur Fields (its east edge)
and Gallows Heath (its west edge) the road that led to Highmarrow now ends at the cliffs: a step onto that exit cell says a line (the
file's `closed`) and Rowan turns back, as at Brindlemere's closed roads in the Prologue.

**Files.** `js/highmarrow.js` only.

**What exists.** `js/closed.js`: `Closed.at(map, x, y)` reads `DB.world.closed` (entries `{ zone, exits: { side: line }, until }`) and stops
a step onto a closed exit; `until: 'never'` is never reached, so these stay closed.

**Do.** In the SETUP of `js/highmarrow.js`, before the `console.error` line, ADD:

```
DB.world.closed = (DB.world.closed || []).concat(d.closed.map(e => ({ ...e, exits: { ...e.exits } })))
```

**Contract.** After START: `DB.world.closed` holds the three entries of the file (and the Prologue's, unchanged); the warps of those
three maps to `highmarrow` stay gone (step 350). With the keys, standing next to the exit cell of each: the step
onto it says the file's line, and Rowan stays where he was.

**Traps.** Do not edit `data/world.json` (the Prologue's own closed roads are there). `exits` of those three maps stay as they are: the
closed cell is found through them.

**Acceptance test.** `node plans/ck75-highmarrow-v2/tests/chunk-352.mjs` (about 4 min).
