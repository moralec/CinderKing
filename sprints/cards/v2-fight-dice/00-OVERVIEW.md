# Card V2FD: a fight's own dice, and one rule for every attack (steps 949-951)

Card C0 of the action battle (design `docs/designs/action-battle/design_draft.md`, record `docs/design-records/action-battle.md`).
**Queue only after the design is approved** (the record's `status: approved`).

**Why.** The arena that later cards build settles each attack on its own, in real time. Two things must hold before it can: one rule
for an attack (d20 against AC, then damage), and dice that do not leak. Today the menu battle writes the rule out three times inside
`core/battle-rules.js`, and `systems/battle.js` rolls everything on the world's dice (`engine.rng`), so a fight's length decides
every roll that comes after it. This card adds `strike(attacker, defender, dice)` and `fightDice(world)` and makes the menu battle
use both. **Nothing on screen changes.** The rolls inside a fight come from the fight's own dice now, so a seeded play-through sees
different fights than before (the encounters and defeats after them repeat again from now on).

**What it copies.** The seeding of `core/wander.js` (the engine's own: wanderers keep their own seeds so the battle rolls do not
move). The attack rule is the SRD 5.1 attack roll the battle already uses. Nothing from Solarus or Tuxemon in this card.

| step | files | what |
|---|---|---|
| 949 | `core/battle-rules.js` | `strike(attacker, defender, dice)` → `{d20, hit, crit, dmg}`; `doAttack` and `foeAnswer` go through it, same draws in the same order |
| 950 | `core/battle-rules.js` | `fightDice(world)` → `makeRng(world.int(2147483647))`; one draw from the world, nothing else |
| 951 | `systems/battle.js` | `fight()` makes `dice = fightDice(engine.rng)`; the fight, its wordings, a potion's heal and the spoils roll on it; `engine.rng` appears once |

**The tests:** `tests/step-949.mjs` to `tests/step-951.mjs`, Node, no browser, run from the build folder as
`node plans/v2-fight-dice/tests/step-N.mjs`. 949 checks `strike` with scripted dice and replays 200 seeded fights recorded from the
engine before this card (`assets/golden-act.json`: attack, item, run, bosses; won, lost and fled), event for event, with the same
dice left over. 950 checks that the world is asked once, `int(2147483647)`, and that the fight's dice are `makeRng` of it. 951 drives
the battle screen with the card's stand-ins (`tests/mk.mjs`, `tests/fakes.mjs` and `assets/game/`, copied from card V2BE) and counts
every call on `engine.rng`: exactly one for a won fight, a fled one, a lost one at 1 HP and one with a potion drunk; the same seed
gives the same fight line for line.

**Fail, then pass** (run 6 Dec on a scratch copy of `engine/` as in the working tree, with CinderKing's `data/` and `assets/` over
it and every card in `plans/`, each step's reference diff applied with `patch -p1` in step order):

| test | before | +949 | +950 | +951 |
|---|---|---|---|---|
| step 949 | FAIL | pass | pass | pass |
| step 950 | FAIL | FAIL | pass | pass |
| step 951 | FAIL | FAIL | FAIL | pass |

**Older tests** (the same day, the way `sprints/v2pipe.sh` runs them: every landed card's step tests not in
`sprints/v2-superseded.txt`, and `test/review/r*.mjs`): before V2FD 238 pass and 13 fail; after V2FD 237 pass and 14 fail. The 13
failed before the card too. The one new failure is **step-671** (card V2XA): its check "view().lastRoll is the last d20 rolled"
compares `lastRoll` with Rowan's roll, which only holds when the rat falls before it answers. With seed 11 on the world's dice it
fell; on the fight's own dice it lives and answers, and `lastRoll` is rightly its roll. **After landing, add `step-671` to
`sprints/v2-superseded.txt`** (its other checks pass), as V2CB did for a behaviour a later card changed.

**After landing (Claude side):** rerun `tests/chapter1-play.mjs`, `tests/play.mjs` and the v2 suite on CinderKing; a script that
counted on a seed's particular fight may need its seed or its potions changed.
