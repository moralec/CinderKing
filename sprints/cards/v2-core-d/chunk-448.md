# Step 448: core/effects.js part 3: give xp (levels) and heal

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). Every file of `core/` is plain
JavaScript: an ES module with **named exports only** (no default export), **no browser things** (no `window`, `document`, `Phaser`),
so it runs in Node. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. The files written by
the last cards are here: `core/rng.js`, `core/clock.js`, `core/state.js`, `core/bag.js`, `core/cond.js`, `core/hero.js` (steps 440-445).

**File.** `core/effects.js` only. Change nothing else.

**Do.**

Add to `core/effects.js` (part 3; keep parts 1 and 2). This finishes the file.

A `Step` is one command object whose **first key is its word** (`{"give": ["rapier"], "gold": 5}`). `content` has `items` (id to
item data, with `name`), `texts` (`data/texts.json`: `"received": "Rowan received {items}."`, `"level_up": "Rowan is now level
{level}."`), `pack.quests` (`{id: {name, kind, chapter}}`) and `srd.rules`. `applyEffect` returns `{lines, questAdded, levels}`: the
lines the runner should narrate, the name of a quest that was just added (or `null`), and the levels gained (0 when none). It shows
nothing itself.

- `give` with `xp` above 0: after the items and gold, `levels = grantXp(state.hero, xp, content.srd.rules)` (from `./hero.js`). Add one
  line per level gained, after the received line: `texts.level_up` with `{level}` replaced by each new level in turn (from level 1
  to 3: "Rowan is now level 2.", "Rowan is now level 3."). `levels` in the result is that number.
- `{"heal": "full"}` or `{"heal": n}`: the maximum is `derive(state.hero, content.items, content.srd.rules).maxHp`; then
  `healHero(state.hero, step.heal, maxHp)`. No lines.

Import only `grantXp`, `healHero`, `derive` from `./hero.js`.

**Acceptance test.** `node plans/v2-core-d/tests/step-448.mjs` (seconds). Syntax first: `node --check core/effects.js`.
