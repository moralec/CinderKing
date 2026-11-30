# Step 426: core/battle-rules.js part 2: a drink and running away

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last cards are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`, `core/cond.js`.

**File.** `core/battle-rules.js` only. Change nothing else.

**Do.**

Add to `act` in `core/battle-rules.js` (part 2; keep `newFight` and the attack). Two more actions; **each costs the hero his turn**,
so after it the foe answers exactly as after an attack (`foe_hit` / `foe_crit` / `foe_miss`, and `over = 'lost'` at 0 HP), except
when the hero got away. Both add 1 to `fight.round` and push their events onto `fight.log`, like the attack.

- `{type: 'item', heal: n}` (a potion already rolled by the caller): `heroHp` goes up by `n`, but never above the hero's `maxHp`.
  Event `{kind: 'drink', roll: null, dmg: <HP actually restored>, hp: <heroHp after>}`, then the foe's answer.
- `{type: 'run'}`:
  - against a **boss** (`fight.boss` true) it never works and rolls nothing: event `{kind: 'boss_flee', roll: null, dmg: 0, hp:
    heroHp}`, then the foe's answer.
  - otherwise one `rng.next()`: when it is **less than** the fight's `flee` chance (0.6 unless `opts.flee` gave another), the hero
    gets away: `fight.over = 'fled'` and `act` returns `[]` (no foe answer). Else event `{kind: 'flee_fail', roll: null, dmg: 0, hp:
    heroHp}`, then the foe's answer.

**Acceptance test.** `node plans/v2-core-c/tests/step-426.mjs` (seconds). Syntax first: `node --check core/battle-rules.js`.
