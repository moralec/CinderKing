# Card V2AM: the B menu, the switch and the hook (steps 963-965)

Card C6 of the action battle (design `docs/designs/action-battle/design_draft.md`, "The B menu", piece 6, "What `fight()` does today"
and the tests' hook; record `docs/design-records/action-battle.md`, approved). Queue after V2AS.

**Why.** With this card the arena can be switched on: `game.json` `"battle": "arena"` makes `engine.battle.fight(foe, opts)`, the one
entry for story steps, encounters and the hook, play the fight in the arena and return the same three words (won, lost, fled), with
the same end as the menu battle (card V2BS). B opens Item and Run (no Run against a boss) only when the rules allow a pause, and the
fight waits while the menu is open; a draught's heal is rolled on the fight's own dice and it leaves the bag. The controls are taught
once, in an (i) help box, on the first arena fight, before the first step. The test hook steps a fight by itself
(`actions.arenaStep`), so play-throughs never depend on the frame rate. **CinderKing has no `"battle"` in game.json, so it keeps the
menu battle**: the switch is turned on later, on the Claude side, once its data and play-throughs are ready (G1, C7).

**What it copies.** The menu battle's own Item list and end (shared since V2BS); the (i) help of `systems/talk.js` (`say` with
`help` rows, guarded by a `state.seen.ids` entry, as `markSeen` does). No code from Solarus or Tuxemon.

| step | files | what |
|---|---|---|
| 963 | `systems/arena.js` | the B menu and its table; a draught rolled on the fight's dice and taken from the bag; the (i) help once (`help:arena`), nothing steps while it is open; `stepN` takes `drink` as an item id and refuses drink and run without a pause; `winNow()` |
| 964 | `systems/battle.js` | `fight()` runs the arena when `game.battle` is `"arena"`; the shared end; a level-up's line after the gains; `view().arena` |
| 965 | `hook.js` | `actions.arenaStep(n, keys)` -> `{ok, events, arena}` or `{ok: false, why}`; `battle.arena` |

**For the author:** in the arena the won and fled lines are dropped (as the design says), but a level-up is still told: its line
(texts.json `level_up`) comes as a game message after the gain pop-ups, since the pop-ups have no level kind.

**The tests:** `tests/step-963.mjs` to `tests/step-965.mjs`, Node, on V2AS's stage (`tests/_stage.mjs`, `mk.mjs`, `fakes.mjs`, the
card's `assets/game/`, the same as V2AS's). 963 holds the help box open and finds no step taken by frames or `stepN` until it closes;
964 plays fights to their end at three seeds (Rowan's HP written back, the world's dice moved by exactly one draw), a loss handed
to the defeat, a level-up's line, and the menu battle still running with `"menu"` or no `"battle"`; 965 installs `hook.js` with a
plain `window` and steps a fight through it.

**Fail, then pass** (6 Dec, scratch copy with V2LD, V2AD, V2BS and V2AS applied; the reference diffs rebuild the files exactly;
V2AS's tests pass at every column):

| test | before | +963 | +964 | +965 |
|---|---|---|---|---|
| step 963 | FAIL | pass | pass | pass |
| step 964 | FAIL | FAIL | pass | pass |
| step 965 | FAIL | FAIL | FAIL | pass |

**Older tests, over the five cards** (the way `sprints/v2pipe.sh` runs them, with V2LD to V2AM all applied, against the same build
before any of them): before 246 pass and 11 fail (step-955 among them); with
all five, 256 pass and 11 fail. The 10 old failures are the same, and step-955 passes. The one new failure was **step-702**: it
compares the hook's `battle` exactly with `{active, log, lastRoll, result}`, and step 965 had added `arena: null`. Step 965 now adds
`arena` only once an arena fight has opened, so a game on the menu battle sees the old four members. Step-702 passes after the fix;
the whole run was not repeated (the fix only touches the hook's getter, and 965's and 702's tests were rerun).
