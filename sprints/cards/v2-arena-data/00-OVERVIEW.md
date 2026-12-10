# Card V2AD: the arena's data, checked (steps 956-957)

Card C3 of the action battle (design `docs/designs/action-battle/design_draft.md`, "Data"; record `docs/design-records/action-battle.md`,
approved). Queue after V2LD.

**Why.** The arena reads its numbers and pictures from the game folder (the engine names no foe or place): `game.json` `battle`,
`battle.json` `arena` and `moves`, `backdrops.json` `arenas`. A wrong number there must be found when the game loads, by name, not
as a foe that walks through a wall. Step 956 checks every field when it is present, and requires the arena's fields when `battle` is
`"arena"`; each failure is a `ContentError` naming its dotted field. Step 957 checks what the loader cannot see: the pictures (a frame
outside its sheet, read from the PNG's size; a sheet that is not whole frames; a missing picture) and rule 11 (start spots more than
2 x the longest reach + the hero's speed x the longest `enter` apart), and lists the foes still without frames and the backdrops
without an arena picture. **CinderKing has none of these fields yet, so nothing changes for it** (its data-check still passes).

**What it copies.** The engine's own checks in `core/content.js` and `test/data-check.mjs`. Nothing from Solarus or Tuxemon.

| step | files | what |
|---|---|---|
| 956 | `core/content.js` | `_checkArena(...)`, step 4a of the load: types, ranges, required fields, spots inside the walls and apart; `ARENA_MIN_REACH = 24` |
| 957 | `test/data-check.mjs` | section "the arena": frames inside their sheets, whole-frame sheets, pictures present, rule 11; gap lines for foes without frames and backdrops without an arena |

**The tests:** `tests/step-956.mjs` (the engine's sample game, loaded with and without the fields, then one bad case at a time) and
`tests/step-957.mjs` (copies the sample game, writes real PNGs, runs data-check), Node, from the build folder.

**Fail, then pass** (6 Dec, scratch copy as for V2LD, with V2LD applied; the reference diffs rebuild the files exactly):

| test | before | +956 | +957 |
|---|---|---|---|
| step 956 | FAIL | pass | pass |
| step 957 | FAIL | FAIL | pass |

**Older tests:** see V2AM's overview: the run over all five cards (V2LD to V2AM) applied in order.
