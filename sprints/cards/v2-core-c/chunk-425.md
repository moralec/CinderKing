# Step 425: core/battle-rules.js part 1: a new fight and an attack (newFight, act)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last cards are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`, `core/cond.js`.

**File.** `core/battle-rules.js` only. Change nothing else.

**Do.**

Create `core/battle-rules.js` (part 1 of 3; about 260 lines in all). A fight as data, by the SRD's rules. It never draws, waits or
words anything: it returns **events** whose `kind` is a key of `data/battle.json` `lines` (the screen picks the words). It uses no
`Math.random`: every die comes from the `rng` it is given (an object from `core/rng.js`: `rng.int(n)` is a whole number 0 to n-1,
`rng.roll(dice)` rolls a string like `'1d8+3'`, `rng.next()` is a number in [0, 1)). Export for this step:

- `newFight(heroNow, foe, rng, opts)`: `heroNow` is `{hp, maxHp, ac, attack, damage}` (`attack` the hero's attack bonus, a number;
  `damage` a dice string like `'1d8+3'`). `foe` is one monster of `data/srd/monsters.json`: it uses `foe.hp`, `foe.ac`, and its first
  attack `foe.attacks[0]` (`bonus` a number, `damage` a dice string like `'1d4+2'` or a plain number string like `'1'`). `opts` may be
  missing: `{boss, as, flee}`. Returns a **fight** object with at least:
  `{heroHp: heroNow.hp, foeHp: foe.hp, round: 0, over: null, boss: !!opts.boss, log: [start event]}`; keep in it whatever `act` needs
  (a copy of the hero numbers, the foe, the rng, `as` = `opts.as` or `foe.name`, `flee` = `opts.flee` or 0.6). Do not change
  `heroNow` or `foe`.
- **An event** is always `{kind, roll, dmg, hp}`. The start event is `{kind: 'start', roll: null, dmg: 0, hp: foe.hp}`.
- **One attack roll** (the same rule for both sides): `d20 = rng.int(20) + 1`. It hits when `d20` is 20, or when `d20` is not 1 and
  `d20 + bonus >= the target's AC`. A 20 is a critical hit. Damage on a hit:
  - a dice string `NdS` or `NdS+K` / `NdS-K`: `rng.roll(dice)`; on a critical hit add a second roll of the dice alone,
    `rng.roll('<N>d<S>')` (the dice twice, the `K` once). A plain number string (no `d`) is that number, critical or not.
  - a hit does **at least 1** damage. A miss does 0 and rolls no damage.
- `act(fight, action)`: for this step only `{type: 'attack'}`. Returns the list of events of the hero's move and the foe's answer,
  and also pushes them onto `fight.log`. Adds 1 to `fight.round`.
  - The hero attacks the foe (bonus `heroNow.attack`, the foe's `ac`, damage `heroNow.damage`): event kind `hero_hit`, `hero_crit`
    or `hero_miss`, `roll` = the d20, `dmg` = the damage (0 on a miss), `hp` = the foe's HP after it (`foeHp` never below 0).
  - If the foe is down to 0: `fight.over = 'won'`, and the foe does not answer.
  - Otherwise the foe answers (its first attack's bonus and damage against the hero's `ac`): `foe_hit`, `foe_crit` or `foe_miss`,
    `hp` = the hero's HP after it (`heroHp` never below 0). If the hero is down to 0: `fight.over = 'lost'`.
  - `act` on a fight that is over throws `Error('fight is over: "<over>"')`; an action type it does not know throws
    `Error('unknown action: "<type>"')`.

This step imports nothing.

**Acceptance test.** `node plans/v2-core-c/tests/step-425.mjs` (seconds). Syntax first: `node --check core/battle-rules.js`.
