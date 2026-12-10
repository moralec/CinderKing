# Card V2RY: hold Y to run, B only back (step 989)

The author, 8 Dec: "Y run to hold, X map, A act, B back and start options" (and before it: "if we are moving from A / B to A / B /
X / Y all controls should do something ... maybe we can do a run with Y as in Mario?"). Specified in full by the author, so no
design record (design-first skip: a change the operator has specified in full). Queue after V2M2 (it builds on V2M1's config.js,
input.js and walk.js).

| step | files | what |
|---|---|---|
| 989 | `config.js`, `input.js`, `systems/walk.js` | the action `y`: Shift on the keyboard, pad button 3; held, never repeated; the walk runs on Y held instead of B |

**Test:** `tests/step-989.mjs`: step-806's run checks with Y in B's place, B held no longer runs, the keys and the pad. Fails 8 on
V2M2's reference (scratch m2), passes on the reference (scratch yref); the diff rebuilds the three files exactly.

**Superseded when it lands:** step-806 (v2-small-fixes-a, B held runs) and step-918 (v2-hero-walk, section 3: B held runs).

**On the handheld:** pad button 3 is the standard mapping's top button; which physical button it is on the RG40XXV (Y should be the
left one on its Nintendo-style layout) is read on the device, with the map's X, before the card's data is relied on.

**Data with it** (game folder, not in the card): the Controls page gets a Y row ("Hold to run", keys Shift, pad Y) and B's row reads
"Back, close"; with the map's X row from V2M2's data switch.

## Rules

Touch only the three files. Never edit a test.
