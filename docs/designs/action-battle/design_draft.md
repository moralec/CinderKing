# Action battles: a one-against-one arena

*   **Author:** Carlos Morales (decisions); Claude (draft)
*   **Status:** in review (see the record)
*   **Date:** 2026-12-06 (revised the same day after the review)
*   **Record:** [docs/design-records/action-battle.md](../../design-records/action-battle.md)
*   **Brief:** [concepts_brief.md](concepts_brief.md) · **Review:** [consolidated_review_report.md](consolidated_review_report.md)

--------------------------------------------------------------------------------

## Overview

Every fight in The Cinder King today is a menu battle (engine/systems/battle.js): Rowan and the foe stand still, the
player picks Attack, Item or Run, and one call settles Rowan's swing and the foe's answer together. This design replaces
that with a small arena in which Rowan walks freely around one walled screen and fights one foe, in the manner of the
Zelda games and Solarus's enemies. The A button attacks; the B button pauses and opens Item and Run (Run is missing
against bosses). There is no dodge: every attack that counts, Rowan's or the foe's, is settled by a d20 against armour
class, as the menu battle settles it today. The author played [the mock-up](https://claude.ai/artifact/1mTCtT38ZaAEUzGWUCRJMa)
and asked for it to become part of the engine.

How fights start and end does not change: `engine.battle.fight(foeId, {boss, as, backdrop, id})` keeps its arguments
and return values (`'won'`, `'lost'` or `'fled'`), so story fight steps, encounters, bosses chosen by story flags, gain
pop-ups and defeat keep working. The engine holds no game names; the arena pictures, foe behaviour and battle words live
in the game folder (cinderking/data).

## The Problem

1.  **Fights are the least lively part of the game.** Walking, talking and the map move; a fight is a list of words. The
    author first asked for movement as in Pokémon, then for a one-against-one battle with animation and free movement,
    and after playing the arena mock-up said it was a lot of fun and asked for it to be built properly.
2.  **Movement must not take the place of the dice.** The author's rule: "speed can only delay the outcome and the real
    result will depend mostly on numbers". The mock-up broke this in two ways: a dodge roll gave immunity, and a foe's
    lunge aimed at where Rowan had stood, so one step aside made it miss with no roll. A real-time battle that keeps
    D&D 5e (SRD 5.1) odds needs exact rules for when an attack counts, how often blows can fall, and what healing costs.
3.  **Real time threatens the tests.** The engine runs on wall-clock time, and one stream of dice (`engine.rng`, the world
    dice) serves fights, encounters, defeat and some looks. In real time the number of dice drawn in a fight would vary with
    frame timing, so every later roll in a play-through would differ between runs and between the desktop and the RG40XXV
    handheld. The play-through tests (tests/chapter1-play.mjs and others) depend on repeatable results.
4.  **The handheld is the target.** The game runs at 60 fps on the RG40XXV through Phaser. The mock-up was a plain
    canvas in a desktop browser and proves nothing about the device.

## Goals

*   Every fight in the Prologue and Chapter 1 runs in the arena when game.json says `"battle": "arena"`; the menu battle
    still runs when it says `"menu"` (or nothing), until the arena passes every test. Then the menu battle is removed.
*   No change to how fights start or end. walk.js and the story steps in main.js do not change (main.js only gains the
    arena in its frame list and the looks dice). `active()` and `win()` keep their meaning,
    `view()` gains an `arena` field, and the test hook gains `actions.arenaStep(n, keys)` and forwards `view().arena`.
*   Odds stay D&D: hit and damage come from the rules used today (core/battle-rules.js `checkHit`, `damageWithCrit`,
    `damageOnce`, `spoils`), through one pure `strike(attacker, defender, dice)`. One hidden round clock per fight (from
    1.2 to 1.5 s, one number in the data) allows at most one settled attack per side per round.
*   An attack is committed when it starts, and a committed attack always rolls (the rules table below).
*   Same seed, same keys, same result: the arena advances in fixed steps of 1/60 s, a fight draws its own dice from a stream
    seeded by one draw from the world dice, and looks (screen flashes, gain specks) never draw from the world dice.
*   The chapter bosses stay inside today's balance band: tests/balance.mjs fights each one in the arena many times and the
    win rate stays between 40 % and 85 %, as it does for the menu battle today.
*   60 fps on the RG40XXV during a fight, measured on the device (95th-percentile frame time at most 16.7 ms).
*   Arenas painted per kind of place, chosen by data; bosses get their own arena, attacks from a distance and changes of
    behaviour as they weaken (a later addendum to this design).
*   New art for the foes the Prologue and Chapter 1 use (16 in today's story packs), within the approved price (about
    $4.50, at most $6, priced again before buying and spent only after this design is approved); a foe with no frames shows its still portrait, bobbing, and the data check lists it.
*   Battle words (Hit!, Miss!, Critical!, the B menu) come from texts.json; controls are taught once in an (i) help popup,
    never in Rowan's thoughts; no key hints on screen.

## Non-Goals

*   A dodge, a block or invulnerability frames. The blink and knockback after a hit are looks only.
*   A party, or more than one foe at a time.
*   Advantage or disadvantage from position (attacking from behind, high ground).
*   Changes to encounter zones, rates, bosses chosen by flags, defeat, gain pop-ups or the story compiler.
*   Art for the whole SRD monster list; new art for Rowan (he uses his walk frames, a drawn slash and a tint).
*   Copying source from Solarus or Tuxemon (both GPLv3; the engine is MIT). Their behaviour and state design are copied
    and named in PROVENANCE.md.

## Open Questions

*   **The tuning numbers**: the round (1.2 or 1.5 s), Rowan's speed and reach, and each foe's speed, reach, tell, recover and
    bold time. Settled at the tuning gate (G1 below): the author plays on the device and the numbers go into the data before
    any test moves to the arena, because every change of them changes every seeded play-through.
*   **Boss phases**: which bosses get ranged attacks and phases, and at what HP. Settled with the author in a short design
    addendum written from the beat sheets (story/sheets/), approved before its card is written.

## Critical User Journeys (CUJs)

### CUJ 1: A wandering foe in Thornwood

*   **Given**: `"battle": "arena"`; Rowan walks Thornwood; the encounter roll picks a wolf.
*   **When**: the screen fades into the forest arena; Rowan presses A while the wolf is still out of reach; the wolf
    approaches and flashes red with "!" (its tell) while Rowan is within reach; Rowan walks away during the tell.
*   **Then**: the first swing is a slash with no die (out of reach, it does not count) and uses his round. The wolf's
    strike was committed when its tell began, so it still rolls: the arena holds still, a die tumbles over Rowan and shows
    its face, then one result label (Hit!, Miss! or Critical!) and, on a hit, the damage floats over him, he blinks and is
    pushed back 8 pixels. Rowan presses A within reach; his swing rolls the same way. When the wolf's HP reaches 0 the
    arena fades, Rowan is back where he stood, the gains float over him on the map, and `fight()` returns `'won'`.

### CUJ 2: Drinking and running under pressure

*   **Given**: Rowan is low on HP in an arena fight with a Risen; a draught is in the bag.
*   **When**: the Risen is not in its tell; the player presses B, picks Item, then the draught.
*   **Then**: the arena was paused while the menu was open. On closing, Rowan heals at once, then stands drinking for one
    round; a strike the Risen commits in that round rolls as usual. Pressing B during the Risen's tell does nothing. Later
    the player picks Run: a failed roll costs Rowan one round standing, as a drink does; a good roll ends the fight `'fled'`.

### CUJ 3: Keeping away does not win

*   **Given**: Rowan walks faster than a Risen.
*   **When**: the player keeps Rowan out of reach for 4 seconds with no attack rolled by either side; or swings and steps
    back each round.
*   **Then**: in the first case the Risen turns bold: its next tell starts when Rowan is within twice the reach. In the
    second, both sides use the longer of their two reaches, so whenever Rowan's swing counts the Risen can strike back. The
    walls of the one-screen arena stop Rowan from leaving.

### CUJ 4: A boss fight from the story

*   **Given**: the story reaches a fight step with a boss (for example the Gate Warden in the catacombs).
*   **When**: `fight('gate-warden', {boss: true, backdrop: ...})` runs.
*   **Then**: the boss's own arena appears; the B menu offers Item only; the boss's behaviour comes from data. A loss
    returns `'lost'` and defeat runs as today.

### CUJ 5: A repeatable play-through

*   **Core claim**: the same seed and the same keys, step by step, give the same events. A test seeds the world dice, starts
    a fight and drives it only with `actions.arenaStep(n, keys)`; run twice, every fight has the same rolls and outcome, the
    world dice move by one draw per fight, and every later roll in the play-through matches.
*   **Screen claim**: the screen turns frames into the same steps at any frame rate. Fed scripted key presses with frame
    times of 1/30 s and of 1/60 s, the screen ends the same fight at the same step with the same result.

## Technical Plan (Architecture)

### Shape

The battle splits into a pure arena (rules, positions, timers, dice; no Phaser, no drawing) and a thin screen that draws
it and feeds it keys, the pattern the engine already uses for animals (core/herd.js, pure; systems/animals.js, the
screen). The pure part runs in Node, so unit tests drive it without a browser. `fight()` keeps its arguments and return
values.

```text
 main.js (story step) ─┐
 walk.js (encounter) ──┼─► systems/battle.js  fight(foeId, opts) ──► 'won' | 'lost' | 'fled'
 hook.js (tests) ──────┘     seeds the fight dice: fightDice(engine.rng), one world draw
                             │ game.json "battle"
              ┌──────────────┴──────────────┐
           "menu"                        "arena"
   today's menu battle            systems/arena.js  (screen: Phaser; frames → fixed steps)
   (kept until the end)                  │  keys per step; draws the state
              │                          ▼
              │                    core/arena.js     (pure state machine)
              │                          │  an attack that counts → strike()
              ▼                          ▼
              └──────────────► core/battle-rules.js  strike(), checkHit, damageWithCrit, damageOnce, spoils
```

### The pieces and their interfaces

The exact shapes are fixed by each card's reference diff; these are the signatures.

1.  **`strike(attacker, defender, dice)`** in core/battle-rules.js → `{d20, hit, crit, dmg}`. Pure. `attacker =
    {bonus, damage}`, `defender = {ac}`. Rolls a d20, applies `checkHit`; a crit uses `damageWithCrit`, a plain hit
    `damageOnce`; damage is at least 1. The menu battle's `doAttack` and `foeAnswer` call it, with the same draws in the
    same order, so the 200 recorded fights in the card's test give the same results as before (card C0, written).

2.  **The fight dice.** `fightDice(worldDice) = makeRng(worldDice.int(2147483647))`: the fight's own dice, as wanderers
    have their own (core/wander.js), seeded by one draw from the world dice when the fight opens. Every roll in the fight
    (attacks, the draught's heal, the Run roll, the wording of lines, spoils) uses them, so a fight of any length moves the
    world dice by exactly one draw. This goes in first (card C0) and applies to the menu battle too.

3.  **Looks dice.** The screen effects (main.js passes `random: () => engine.rng.next()` to fx, which draws it on a
    wall-clock loop for overlay flashes) and the gain specks (systems/gains.js) draw from the world dice today, so a fight in
    a storm room would move the world dice by an amount tied to its length. They move to their own looks stream, made at
    boot from `Math.random` (never from the world dice, so seeded play-throughs do not shift) and never saved. Rule: nothing draws from the world dice while a fight is open except `fightDice`, once.

4.  **`core/arena.js`, the pure arena** (card C1, written). `newArena({room, hero, foe, dice, boss, flee})` → state;
    `step(state, keys)` → events; `canPause(state)` → whether the B menu may open. `keys = {dx, dy, a, drink, run}`: `dx`
    and `dy` are -1, 0 or 1 (diagonals allowed), `a` is true on the step of a press, `drink` is the heal of a draught
    chosen in the B menu, `run` is true when Run was chosen. Events: `swing`, `short`, `tell {bold}`, `roll {by, d20, hit,
    crit, dmg}`, `hurt {who, dmg, crit, hp}`, `bold`, `drink {heal, hp}`, `run_fail`, `no_run`, `over {result}`. The
    hero's states (after Solarus's hero: free, sword swinging) are `free`, `swing`, `still` (drinking or after a failed
    Run). The foe's states (after Solarus's enemies: walk to the hero, attack, recover; Tuxemon gives the data shape) are
    `enter`, `approach`, `tell`, `recover`, `dead`.

5.  **`systems/arena.js`, the screen.** `createArena(engine)` → `{open(spec), update(ms), view(), stepN(n, keys),
    winNow(), close()}`. `open` builds the `newArena` input from the data: `hero.moves = {...arena.hero, round: arena.round}`, `foe.moves =
    {...moves.default, ...moves[foeId], round: arena.round}` (minus `frames`), the room from `arena.room`, the picture from
    `arenas.bosses[foeId]`, else `arenas[backdrop]`, else `arenas.default`. It draws the picture at screen (0, 0) (the picture
    is `room.w` × `room.h`), then the sprites, and resolves with the result when the fight ends. `update(ms)` is called every frame from main.js's frame list with the frame's time and
    turns it into steps (below). `stepN` serves the hook. It reads the bag's draughts, rolls their heal from the fight dice
    and hands it to `step()` as `drink`.

6.  **`systems/battle.js`, the switch.** `fight()` keeps its checks (the foe exists, its picture exists), derives Rowan's
    numbers, seeds the fight dice, and then runs the menu battle or the arena by `game.battle`. The end of a fight (spoils,
    gains, level-up, lines, writing Rowan's HP back, closing) is pulled out into shared functions first, with no change to
    behaviour, so both battles use the same ones (card C4).

### The arena's rules

These are the rules C1 implements and its tests check. Words used in them: an attack is **committed** when it starts and
can no longer be avoided; it **rolls** when its d20 is drawn; it is **settled** when its damage is applied at the end of
the hold. **Reach** is a distance only.

| # | Rule |
|---|---|
| 1 | **Reach** is the straight distance between the two bodies' centre points, in pixels, compared with `<=`. Facing does not count. Both sides use the **longer** of the two reaches (the hero's from battle.json, the foe's from its moves): whenever the hero can hit the foe, the foe can hit him (the author's choice, 6 Dec). |
| 2 | **The round.** One round length per fight (battle.json `arena.round`), used by both sides. A side may start an attack only when its round has run out; starting one restarts it. Both rounds are ready at the start. |
| 3 | **The hero's swing.** A press of A with the round ready starts a 0.25 s swing and restarts the round. If the foe is within reach at the press, the swing is committed and rolls when it ends, wherever the foe has gone. If not, it is a short swing: a slash with no die. A short swing still uses the round (mashing A out of reach is not free) and does not reset bold. |
| 4 | **The foe's strike.** A foe approaching with its round ready starts its tell the step the hero is within reach (twice the reach when bold). The strike is committed then. At the end of the tell the foe lunges to 12 px from the hero and the strike rolls, wherever he has walked. Then it recovers, then approaches again. |
| 5 | **The hold.** A roll starts a hold of 19 steps (0.32 s, the die tumbling). The hold freezes every timer and position. At its end the damage is applied, the hit body blinks and is pushed, and the fight ends if a side is at 0 HP. Two rolls never share a hold: if the hero's swing rolls, the foe's step waits until the hold ends. |
| 6 | **0 HP.** The fight ends at the end of the hold that brought a side to 0. A strike committed by that side, or against it, is dropped. |
| 7 | **Bold.** A count of steps since the last roll by either side (holds and the B menu do not count). At the foe's `bold` time (4 s) the foe turns bold: its next tell needs only twice the reach. A bold tell still needs a ready round. Any roll restarts the count (the step of the roll counts as 1); the bold strike clears bold. |
| 8 | **Draught and Run.** Chosen in the B menu. A draught heals at once (never above max HP), then the hero stands still for one round, unable to walk or swing. A failed Run also costs one round standing. A good Run ends the fight `'fled'`. Against a boss, Run is not offered. Neither is possible during a tell. |
| 9 | **The B menu** opens only when `canPause` is true: the hero free, no tell, no hold, the fight not over. While it is open no step runs. |
| 10 | **Bodies** never come closer than 12 px; walls stop both. The lunge and the 8 px knockback move the real positions (the smallest reach, 24 px, keeps a pushed hero within the reach of the foe that struck him). Blink and knockback give no protection. |
| 11 | **Enter.** The foe waits on its start spot for its `enter` time (the screen fades it in) and cannot attack until then. The hero may walk meanwhile; the data check requires the start spots to be farther apart than twice the longest reach plus the hero's speed times the longest `enter`, so he cannot reach a foe that is still entering. |

The arena's pace is not the menu battle's strict alternation: a slow foe (tell plus recover longer than the round)
attacks less often than the hero. That is part of each foe's character and is tuned at G1; the balance band checks the result.

### Fixed steps, the frame loop and the tests

*   **Frames.** main.js pushes `engine.arena.update` into its frame list (`everyFrame`, as the gains, hint and animals do)
    with the time since the last frame from `clock.now()`. `update` adds it to a running total and runs one step for each
    whole 1/60 s in it, keeping the remainder; the total is kept in whole microseconds, so 1/30 s frames always give
    exactly two steps; at most 4 steps a frame, and time beyond that is dropped (a stall slows the
    fight rather than jumping it). Durations in the data are seconds, turned into steps as `Math.max(1, Math.round(s * 60))`.
*   **Keys.** Each step reads the held arrows with `input.down()`. A and B are edge presses; a press is kept until the next step
    that runs, and handed to that step only. Arrows held when the fight opens move Rowan from the first step; an A or B press made before
    the arena opened is dropped. The arena opens as an input mode named `'battle'`, as the menu battle does, so tests that
    look for that name keep working.
*   **Tests.** The first `actions.arenaStep(n, keys)` in a fight switches that fight to stepping by the hook only: from then
    on frames draw it but never step it. Play-throughs, the auto-fight helper and the balance test use only `arenaStep`,
    with keys given per step, so their results do not depend on the frame rate. `arenaStep(n, keys)` runs up to n steps
    in one call (stopping at the end of the fight) and returns the events. `dx` and `dy` hold for all n steps; `a`,
    `drink` and `run` apply to the first step only. `drink` is an item id from the bag: as in the B menu, the screen rolls
    its heal from the fight dice and removes it from the bag. `drink` and `run` are refused (no step taken, an error
    returned) when `canPause` is false.
*   **Drawing.** Each arena is one painted picture (floor and walls) drawn with `engine.draw.image` when the arena opens;
    no new drawing API. Each frame moves only Rowan's and the foe's sprites, the die and its face, the result label, the
    floating damage and two HP bars. AC is not shown. A crit's sparks are capped at 16.

### The B menu

| When B is pressed | What happens |
|---|---|
| hero free, no tell, no hold (`canPause`) | the arena pauses; the menu shows Item, and Run unless the foe is a boss |
| during a tell, a hold, a swing or standing | nothing |
| Item, with draughts in the bag | the bag's draught list (the menu battle's list, shared); a pick rolls the heal from the fight dice, then the menu closes and the step takes `drink` |
| Item, with none | the battle word for "Nothing to drink."; the menu stays |
| Run | the menu closes; the step takes `run`; the flee chance is battle.json `arena.flee` (0.6, today's value) |
| B again, or no choice | the menu closes and the fight resumes; nothing is spent |

Removing Run against bosses applies to the arena only; the menu battle keeps its line for it until it is removed.

### What `fight()` does today, and what each part becomes

| Duty today | In the arena |
|---|---|
| check the foe and its picture | shared, unchanged |
| derive Rowan's numbers (HP, AC, attack, damage) | shared |
| seed the fight dice | shared (C0) |
| opening line | dropped: the arena opens with no telling box |
| the log of lines (`view().log`) and `lastRoll` | `log` holds one short entry per roll (`"hero d20 14 hit 7"`); `lastRoll` is the last roll event |
| Rowan's HP written back to the state | today it is written after every turn; in the arena, at the end of the fight. During a fight the hero's HP is read from `view().arena` (the auto-fight helper and balance read it there, not from `party[0].hp`) |
| spoils, gains, level-up | shared; the gains float over Rowan on the map after the arena closes, as today |
| won, fled and level-up lines | the won and fled lines are dropped (the fade says it); the level-up line is shown after the gains, as today |
| `markSeen` for the fight | shared |
| `win()` (tests: end as won) | the arena's `winNow()`: the foe's HP to 0 at once, then the shared end |

### Data (in the game folder; the engine names no foe or place)

The new fields go into files the engine already loads, so no new file is mandatory:

| Where | Field | Type, unit | Required | Default, merge |
|---|---|---|---|---|
| game.json | `battle` | `"menu"` or `"arena"` | no | `"menu"` |
| battle.json | `arena.round` | number, s (1.2 to 1.5) | when `battle` is `"arena"` | |
| battle.json | `arena.flee` | number, 0 to 1 | no | 0.6 |
| battle.json | `arena.room` | `{w, h, wall}` px, `hero` and `foe` start spots `[x, y]` px | when `"arena"` | |
| battle.json | `arena.hero` | `{speed px/s, reach px, swing s}` | when `"arena"` | |
| battle.json | `moves.default`, `moves.<monster id>` | `{speed px/s, reach px (at least 24), enter s, tell s, recover s, bold s}`, optional `frames` | `default` when `"arena"` | a monster's entry over `default`, field by field |
| battle.json | `moves.<id>.frames` | `{sheet, size [w, h], walk [..], tell [..], hurt [..]}` frame numbers, as animals.json's frames | no | none: the still portrait, bobbing 2 px |
| backdrops.json | `arenas.default`, `arenas.<biome>` | `{picture}`, a png path | `default` when `"arena"` | by the fight's backdrop name, else `default` |
| backdrops.json | `arenas.bosses.<monster id>` | `{picture}` | no | by biome |

Foe speed in px/s is the arena's own number, not SRD `speed.walk`. srd/monsters.json does not change. The checks are
hand-written in core/content.js, as for the other files, and each failure is a `ContentError` naming the field:
`battle` not one of the two words; `"arena"` without `arena.round`, `arena.room`, `arena.hero`, `moves.default` or
`arenas.default`; a number out of range or of the wrong type; a start spot
inside a wall; start spots closer than twice the longest reach; a reach under 24 px. Boss fields (ranged attacks, phases) are left to the boss addendum. Looks timings (hold, blink, push) are
constants in core/arena.js.

**Battle words** (texts.json, plain strings, under `battle`): `hit` "Hit!", `miss` "Miss!", `crit` "Critical!", and the
existing `item`, `run` and `none`. **Layouts** (layouts.json `arena`): the two HP bars, the die and label spot, the B
menu box. **The (i) popup**: on the first arena fight, before the foe enters, `engine.talk.say` with `help` rows
(texts.json `battle.controls_help`), guarded by a `state.seen.ids` entry `help:arena` (as `markSeen` does), `open` awaits `say` before the
first step, and neither frames nor `arenaStep` step the fight until it closes. `battle.controls_help` holds `pages` (one
short page) and `help` (a list of rows, each within `layouts.talk.help.cols`).

**Rowan's looks**: his walk frames from cast.json, a drawn slash arc for a swing, a red tint for a hurt, a blue tint while
drinking. No new art for him.

### Tests

*   **Unit (Node):** `strike()` against the recorded menu fights; the fight dice draw once; every rule in the table above
    (C1's three step tests, including a hit-and-step-back policy that must still draw the foe's strikes).
*   **Screen (browser stage of the card):** the arena opens from fixture data; the same scripted presses with 1/30 s and
    1/60 s frames end the same fight at the same step; `arenaStep` stops the frames from stepping.
*   **Play-throughs:** one shared helper, tests/lib/autofight.mjs, plays an arena fight through `arenaStep`: walk towards
    the foe, press A within reach, drink a draught below a set HP. chapter1-play, play, ui, story and the replay helper
    use it instead of reading the menu.
*   **Balance:** tests/balance.mjs keeps its browser walk to each chapter boss and its 40 % to 85 % band; its fights run
    in the arena through the auto-fight helper and `arenaStep` (many steps per call), instead of pressing A in the menu.

### What is copied, and from where

Behaviour and state names only, never source (Solarus and Tuxemon are GPLv3; the engine is MIT). Solarus: hero states
(free, sword swinging), enemies that walk to the hero, attack and recover, knockback and the blink after a hit. Tuxemon:
a monster's moves as data. Zelda (A Link to the Past): one-screen fights with tells. Each card names its sources in
PROVENANCE.md.

## Risks and Mitigations

| Risk | Mitigation | Owner |
|---|---|---|
| The local model writes a real-time state machine badly | pure core, Node tests, one rule per step, reference diffs proved before queueing; core/herd.js as the pattern | C1 to C6 |
| Tuning changes break every seeded play-through | the numbers are fixed at the tuning gate before any test moves to the arena | G1 |
| The device cannot hold 60 fps | a worst-case arena run on the device right after the screen card; cut sparks and floating damage first, never the fixed step | G1 |
| Play-throughs fail under the auto-fight helper | the helper drinks below a set HP; the switch stays on `"menu"` until every play-through passes on `"arena"` | C7 |
| Art costs more than $6 | priced before buying; the author's OK; stand-ins (the bobbing portrait) carry on meanwhile | C9 |

## Alternatives Considered

*   **Keep the menu battle and add movement as a look only** (lunges and shakes, the author's first ask). Rejected by the
    author after the arena mock-up: the fight is still a list.
*   **A dodge roll with invulnerability** (the mock-up as played, and Solarus's hero). Rejected: movement would decide the
    outcome, against "speed can only delay the outcome".
*   **Free attack speed, re-balanced** (no round clock). Rejected: mashing A wins, and levels and the SRD numbers matter less.
*   **Other remedies for hit-and-step-back:** bold reset only by the foe's own strike, or Rowan slowed after a swing.
    Rejected by the author's choice of shared reach: the first shows up as a delay, the second makes speed matter more.
*   **A side-on stand-off line** (left and right only, half the art). Rejected: it reads as a duel on rails rather than a
    fight in a place, and the author played and chose the free arena.
*   **Time-scaled steps (each frame's time multiplies the speeds) or recording and replaying frames.** Rejected: scaled
    steps give different positions at different frame rates, so the same keys could give different rolls; replay needs
    the recording kept with each test. The fixed step gives the same steps everywhere.
*   **Replace the menu battle at once.** Rejected: every play-through test reads the menu today; the switch lets the arena
    land card by card with the game still playable.
*   **Port Solarus's enemy code or Tuxemon's combat.** Rejected: both GPLv3, the engine MIT. Behaviour only.

## Detailed Implementation

Engine code is written by the local model (Qwen3.6-35B) from cards in `sprints/cards/`, in the format of the earlier
v2 cards: one chunk per step, each with a Node test that fails before the step and passes after it, and a reference diff
proved on a scratch copy (fail, then pass, and every earlier card's tests still pass). The pipeline (`sprints/v2pipe.sh`)
copies a card's `data/` and `assets/` into `cinderking/` and every other path into `engine/`, and commits on its branch;
nothing is pushed. A card has **landed** when the pipeline has copied and committed it; **Claude side** means work
Claude does in this repository by hand, not through the local model. **Paths in the engine cards are relative to `engine/`** (`core/arena.js`, `test/data-check.mjs`);
repo-level tests (`tests/`) and game data are changed on the Claude side, after the card that reads them has landed. Each
card's reference diff fixes the exact shapes (arguments, events, state fields, step order). Steps continue the queue from
949. No card is queued until this design is approved.

The order differs from the brief's: the pure core comes before the data and the screen, and the end-of-fight duties are
pulled out of the menu battle before the screen needs them, so every card can be built and tested on its own.

| card | step | files | the step's test passes when |
|---|---|---|---|
| C0 `v2-fight-dice` (written) | 949 | `core/battle-rules.js`, `systems/battle.js` | `strike()` gives the scripted results; `doAttack` and `foeAnswer` go through it; 200 recorded fights give the same results as before |
| | 950 | `core/battle-rules.js` | `fightDice` draws from the world dice exactly once and gives a working stream |
| | 951 | `systems/battle.js` | a won, a fled, a lost (at 1 HP) and a draught fight each move the world dice by exactly one draw |
| C1 `v2-arena-core` (written) | 952 | `core/arena.js` (new) | `newArena` checks every number and names the bad one; both sides take the longer reach; the hero walks at his speed and is stopped by walls; the foe enters and walks to him |
| | 953 | `core/arena.js` | rules 1 to 7 and 10: a committed strike rolls after the hero walks away; a short swing rolls nothing; the hold freezes all; no side rolls twice in a round; bold after the foe's bold time; hit-and-step-back still draws the foe's strikes |
| | 954 | `core/arena.js` | rules 8 and 9 and the end: a draught costs a round, Run is a roll and absent for bosses, neither during a tell; won, lost, fled; 200 whole fights end, the same seed the same way |
| C2 `v2-looks-dice` | 955 | `main.js`, `systems/gains.js` | with an fx storm flashing and gain specks shown, `engine.rng` does not move |
| C3 `v2-arena-data` | 956 | `core/content.js` | the sample game loads with and without the new fields; each bad case in the Data section is a `ContentError` naming its field |
| | 957 | `test/data-check.mjs` | the check lists foes with no frames and backdrops with no arena (they use `default`); it reports a frame list naming a frame outside its sheet (read from the PNG's size) and start spots too close (rule 11) |
| C4 `v2-battle-split` | 958 | `systems/battle.js` | the potion list, `drinkable` and a pure `drink(hp, maxHp, heal)` are exported; the menu battle's recorded fights are unchanged |
| | 959 | `systems/battle.js` | the end duties (spoils, gains, level-up, HP write-back, `markSeen`, close) are one shared function; the menu battle's recorded fights and the battle step tests are unchanged |
| C5 `v2-arena-screen` | 960 | `systems/arena.js` (new) | on the card's browser stage, with fixture data in the card's `assets/game/`: `open` builds the `newArena` input as piece 5 says (the shared round on both sides, a foe's moves over `default`, the picture by boss, biome, default); the picture is drawn once at (0, 0); the sprites (or the bobbing portrait) stand on the start spots |
| | 961 | `systems/arena.js` | `update(ms)` turns frames into steps (1/30 s and 1/60 s frames end the same scripted fight, presses on even steps, at the same step; at most 4 steps a frame; a press is never dropped); arrows held, A as an edge press; the die, label, damage and bars are drawn from the events |
| | 962 | `main.js` | the arena's `update` is in the frame list with the frame's time |
| C6 `v2-arena-menu` | 963 | `systems/arena.js` | the B menu follows its table; a draught's heal comes from the fight dice and the draught leaves the bag; labels come from texts.json; on the first arena fight the (i) popup opens before the first step and nothing steps until it closes, then `help:arena` is seen |
| | 964 | `systems/battle.js` | `fight()` runs the arena when `game.battle` is `"arena"` and returns the same three words; `view().arena`; `win()` ends an arena fight; Rowan's HP is written back at the end |
| | 965 | `hook.js` | `actions.arenaStep(n, keys)` steps the fight and stops the frames stepping it; `dx`/`dy` hold for all n steps, `a`/`drink`/`run` only the first; `drink` takes an item id; `drink` and `run` are refused when `canPause` is false; the hook's `battle` getter carries `arena` |
| G1 tuning and device gate (Claude side, with the author) | - | `cinderking/data/battle.json`, `backdrops.json`, `game.json` | the author plays on the device and the round and every Prologue and Chapter 1 foe's numbers are fixed; a scripted 60 s worst-case fight (16 sparks, two animated sprites, die, label, bars) runs at a 95th-percentile frame time of 16.7 ms or less on the device |
| C7 tests (Claude side) | - | `tests/lib/autofight.mjs` (new), `tests/chapter1-play.mjs`, `tests/play.mjs`, `tests/ui.mjs`, `tests/story.mjs`, `tests/lib/replay-rpg.mjs`, `tests/balance.mjs` | every play-through passes with `"battle": "arena"`, and each chapter boss stays in the 40 % to 85 % band. The helper presses A while a talk box is open (the (i) popup), reads HP from `battle.arena`, and has a never-drink setting (the band is measured with no draughts); balance.mjs and replay-rpg.mjs are moved from `'win'`/`'lose'` to the `'won'`/`'lost'` the engine gives, and replay-rpg reads the arena's `lastRoll` |
| C8 bosses | later | addendum, then a card | a short design addendum (ranged attacks and phases, from the beat sheets) approved before its card is written; steps numbered then |
| C9 foe art (Claude side, paid) | - | `cinderking/assets/foes/*.png`, `cinderking/data/battle.json` frames, `art/` | bought only after this design is approved, about $4.50 (at most $6), with the price shown first; the data check lists no missing frames for the 16 foes and no backdrop without an arena; the device check re-run |
| C10 `v2-arena-only` (step numbers given when written) | - | `systems/battle.js`, `core/battle-rules.js`, `hook.js` | the menu battle and the switch are gone; `act()` and `simulate()` are removed unless still used; the step tests that read the menu battle (the v2-battle-* cards, step-951) are listed in sprints/v2-superseded.txt and RETIRED-PINS.md; engine/test/review/r7-battle.mjs is rewritten for the arena; tests/run.mjs --v2, chapter1-play, play, ui, story and balance pass. `game.json` loses `battle` on the Claude side |

**After C0 lands (Claude side):** add step-671 (its last roll depends on the seed) to sprints/v2-superseded.txt; re-run
the seeded play-throughs, whose later rolls change once, and update their expectations.

**Game folder (Claude side, after C3 lands, one bullet per file):**
*   `cinderking/data/game.json`: `"battle": "menu"` (switched to `"arena"` at C7).
*   `cinderking/data/battle.json`: `arena` (round 1.3 s, flee 0.6, room, hero speed 62 px/s, reach 26 px, swing 0.25 s) and
    `moves` (from the mock-up: Risen speed 20 px/s, reach 26 px, tell 0.75 s; wolf speed 52 px/s, reach 40 px, tell 0.45 s;
    the rest at G1).
*   `cinderking/data/backdrops.json`: `arenas` with one picture per biome and `default`.
*   `cinderking/data/texts.json`: `battle.hit`, `battle.miss`, `battle.crit`, `battle.controls_help` (`pages` and `help` rows; plain
    strings, shown to the author for review before C7).
*   `cinderking/data/layouts.json`: `arena` (bars, die and label spot, B menu box).
*   `PROVENANCE.md`: the sources of each card. `docs/BACKLOG.md`: a link to this design.
