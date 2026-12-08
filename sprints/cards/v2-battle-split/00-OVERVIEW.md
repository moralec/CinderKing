# Card V2BS: the battle's shared end (steps 958-959)

Card C4 of the action battle (design `docs/designs/action-battle/design_draft.md`, piece 6; record `docs/design-records/action-battle.md`,
approved). Queue after V2AD.

**Why.** The menu battle and the arena must end a fight the same way: Rowan's HP written back, the fight marked seen, the spoils (XP,
gold, things) from the fight's own dice, then the HUD, the gain pop-ups and, for a loss, the defeat. Today all of that sits inside
the menu battle's `turn()` and `close()`. This card pulls it out into exported functions with **no change in behaviour**, so the arena
(card V2AM) calls the same ones. The draught list is shared the same way.

**What it copies.** Nothing new: a refactor of `systems/battle.js`.

| step | files | what |
|---|---|---|
| 958 | `systems/battle.js` | `export drinkable(item)`, `export potionList(state, items)`; the Item list uses it |
| 959 | `systems/battle.js` | `export settle(engine, {foe, result, hp, dice, seen})` -> `{gains, levels}`; `export finish(engine, result, gains)`; `turn()` and `close()` call them |

**Left out, against the design's table:** a pure `drink(hp, maxHp, heal)`. The cap on a heal is already in `act()` (core/battle-rules.js)
and in `step()` (core/arena.js, card V2AC); a third copy would be one more place for the three to drift apart.

**The tests:** `tests/step-958.mjs` and `tests/step-959.mjs`, Node, on the card's stand-ins (`tests/mk.mjs`, `tests/fakes.mjs`,
`assets/game/` from card V2FD). Both replay **240 fights recorded on the battle before this card** (`assets/golden-fights.json`: bat,
rat, giant rat; seeds 1 to 16; attack, draught, run, low HP and a level-up), key for key: the same lines, HP, bag, XP, gold, seen
list, gains and result.

**Fail, then pass** (6 Dec, scratch copy with V2LD and V2AD applied; the reference diffs rebuild the file exactly):

| test | before | +958 | +959 |
|---|---|---|---|
| step 958 | FAIL | pass | pass |
| step 959 | FAIL | FAIL | pass |

All 240 recorded fights are the same at every column. **Older tests:** see V2AM's overview.
