# Card V2RC: what the arrow shows, A uses; doors are wider and take A (steps 890–892)

The author, 29 Nov:
- "Lets make the entrances to the houses wider, so you can enter if you are at n, n-1 or n+1 on the x axis."
- "In fact, if the yellow arrow appears you should be able to interact with things from that location."
- "Entering a house should also be acceptable with A."

Today the yellow arrow (systems/hint.js) looks up to `layouts.hint.near` (2) steps away, diagonals included, and also points at doors
into rooms. A (systems/walk.js) only uses the faced cell, a counter, or the four cells around Rowan, and never a door. So the arrow
can point at something A will not use. This card makes both use one choice, lets A go through a door, and lets a door be walked into
from the cells either side of the one in front of it.

| step | file(s) | what |
|---|---|---|
| 890 | `systems/reach.js` (new), `systems/hint.js` | `reachTarget(engine)`: the arrow's choice as today, in one place; `facingToward(from, x, y)`. The arrow draws from it. |
| 891 | `systems/walk.js` | A acts on `reachTarget`: Rowan turns toward it (the larger axis), then talks, runs the thing's entry or the counter's keeper as today; a door: its lock line or in (a step onto it when it is next to him in a straight line). New helper `throughDoor`. |
| 892 | `systems/walk.js` | Walking into the wall beside a door (the door one cell to the side of the wall cell, opening this way): as walking into the door (its lock line, or in, without a step). |

No data changes: `layouts.hint.near` is already 2. Every Brindlemere house door has walls on both sides, no `dir`, and an `out` cell
below it, so standing at the out cell's left or right and walking up enters.

`shot-arrow-door.png`: the reference, Rowan one cell right of Orwyn's door step, the arrow over the door (A or walking up goes in).

**Tests:** `tests/step-890.mjs` … `step-892.mjs` (real game; shared set-up in `tests/_reach.mjs`). Each FAILS on the current working
tree and PASSES with the reference applied in order.

**Kept:** the uncommitted `resumed` hook on the walk mode in the working tree's systems/walk.js (the diffs apply on top of it).

**Changes by design with this card (for the main session):** see the report: step 865's "with nothing beside him, A does nothing"
now means "nothing within reach" (two steps), and the main suite / review results with the reference.
