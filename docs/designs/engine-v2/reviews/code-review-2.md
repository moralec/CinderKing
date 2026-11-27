# Review 2: engine v2 core, card C (textfit, shop-rules, battle-rules, rng)

Date 27 Nov 2026. Scratch copy: `~/Work/cinder-review/core-2/` (a fresh copy of `game-v2/` with cards A to E in
`plans/`). Nothing in `game-v2/` or git was touched. The full diff of the fixes is `review-tests/fixes.diff` (four files: the
three under review that needed fixes, plus one line in `hero.js`, F8).

**Tests.** Before the fixes, all 34 step tests passed (step-411 skipped) and the four review-1 tests in `test/review/` passed.
After the fixes, all 34 still pass, the review-1 tests still pass, and the win rates of step-427 are still inside the bands.
I added four review tests: `review-tests/r5-rng.mjs`, `r6-textfit.mjs`, `r7-battle.mjs`, `r8-shop.mjs` (with `_lib.mjs` copied
from review 1). r5 to r7 pass on the fixed copy and fail on the original code (25 failed checks). r8 passes on both: it checks
that shop-rules and bag work together on the real SRD items. Run them from the folder:
`for t in review-tests/r*.mjs; do node $t; done`.

I also checked `textfit.js` against `tools/story/fit.py` (D6 says fit.py is checked against it). I ran 612 cases: every golden
page, plus `...`, `?!` and a long word, each with and without a name, with and without a face, and with 0, 2 or 4 replies. The
fixed file matches fit.py on all 612 (rows, height, top, face, fits). The original differed on 135 (F2, F3).

**How the files fit.** The imports match the cards. `shop-rules` imports exactly `count`, `add`, `remove` and `addGold` from
`bag.js`, and changes gold and bag only through them. `battle-rules` imports only `makeRng`. `textfit` and `rng` import nothing.
There are only named exports, nothing names Phaser, `window` or `document`, and there is no `Math.random`.
- **battle-rules and hero.js:** `derive` returns `{maxHp, ac, attack, damage}`, so `heroNow` is that plus `hp`. `derive` writes
  damage as `NdS`, `NdS+K`, `NdS-K` or a plain number, and `rng.roll` and battle-rules read all four. They also read every
  monster attack in the SRD data (`NdS[+K]` or `"1"`). Two places did not fit: a weapon whose damage already has a `+K` (F8),
  and the `hp: null` that `newState` leaves for the hero (F4).
- **battle-rules and rng:** every die comes from the given rng, in a fixed order (hero d20, hero damage, foe d20, foe damage).
  So the same seed gives the same log and the same `seed()` (r7).
- **rng spread:** after the fix, `int(n)` passes a chi-square test at the 99.9% level for n = 2, 6, 20 and 100 with three
  seeds, including a negative seed. The state stays a 32-bit whole number, as review 1 asked.

## Verdicts

| File | Verdict |
|---|---|
| `core/rng.js` | accept with fixes (F1, F6) |
| `core/textfit.js` | accept with fixes (F2, F3) |
| `core/shop-rules.js` | accept (no code change; one spec gap to settle, S3) |
| `core/battle-rules.js` | accept with fixes (F4, F5, F7) |
| `core/hero.js` (already reviewed) | one more fix (F8), found because battle-rules rolls its damage string |

None needs a redo. The writer followed the pages closely. Of the real faults, F1 was a line of the card that the writer did not
carry out and the step test did not check. F2 and F3 were two places where the code differs from the page's own rule.

## Findings by file

### rng.js
- **Medium, fixed (F1):** the state was never kept to 32 bits. Line 12 was still `var t = s += 0x6D2B79F5`, but step 424 says
  `s = (s + 0x6D2B79F5) | 0`, and review 1 asked for the same. The mixing step that was missing is now there, so the spread is
  right. But `s` grew as a float: `seed()` was already 5494697446 after three calls, and from call 4,917,759 on the sequence
  stopped being Mulberry32, because the float loses precision. The saved seed would then no longer resume the same sequence.
  Step-424's test checks the spread and the first numbers, not the state, so this got through. Fixed as the card says.
- **Low, fixed (F6):** these are D0 checks that review 1 listed as proposed. Each case below now throws an error that names the
  value:
  - `makeRng('abc')` used to become seed 0 without a word. Now it throws `bad seed`, as does any seed that is not a whole
    number.
  - `int(0)` gave 0 and `int(-3)` gave a negative number. Now they throw `bad int range`.
  - `roll(3)` threw a TypeError. Now it throws `bad dice: "3"`.
  - `roll('1d0')` was always 1 and `roll('0d6')` was always 0. Both now throw `bad dice`.
- **Note:** after F1, `seed()` can be negative (a signed 32-bit number). `store.js` must accept a negative whole number for
  `rng`.

### textfit.js
- **Medium, fixed (F2):** `rows` returned `[]` when the sentence pattern found nothing. Step 420 says "the whole text is one
  piece", and fit.py does the same. The data has such a page: in `game/data/world.json`, Ulf the Quiet's first line is `"..."`.
  The box would have shown his name with no words. `?!` was lost the same way.
- **Medium, fixed (F3):** `fitPage` with a face and no name put 0 rows beside the face (`withFace && name ? rows_beside - 1 : 0`).
  The page says `rows_beside - (name ? 1 : 0)`. So a nameless page with a portrait laid out 29-letter rows under the 48 px face,
  and the rows overlapped the picture. The height was usually the same, so a height-only check misses it. The golden pages never
  have a face without a name, which is why step 421 passed.
- **Low (note):** words are split on any whitespace (`\s+`), but the page says "split on spaces". `\s+` is what fit.py does, so
  it is the right choice, and the page should say so. A `measure` with a missing number gives `NaN` heights and `fits: false`
  without a word (proposed: check the 12 numbers once). In the first-word branch, `limit` is computed and never used (dead code).

### shop-rules.js
- No faults against the card. Buying with exactly the price leaves 0 gold. A worn thing cannot be sold, because `count` leaves
  worn things out. An item with no price cannot be bought (it throws) or sold (`{ok: false}`). r8 checks all of this on the real
  SRD records.
- **Low (note):** `buy` ignores the result of `addGold`. That is safe only because the gold is checked first, and a comment
  would say so.
- **Low (proposed):** `items[id]` is a plain lookup, so an id like `constructor` finds `Object`'s prototype. `wares` then throws
  `not for sale` where it should say `unknown item`. `bag.rows` and `hero.itemData` use the same lookup. `Object.hasOwn` in all
  three would close it.
- **Spec gap, medium (S3):** SRD prices are not always whole numbers (`club` 0.1, `torch` 0.01, `rations-1-day` 0.5). Mabel's
  stock includes the club, the quarterstaff, the torch and the rations. Buying three clubs from 15 gp leaves
  `14.700000000000001` gold, which the HUD would show as it is. `sellPrice` rounds these down to 0, so they cannot be sold back.
  The current game has the same float gold (`G.gold -= item.cost_gp`). The fix is a rule, not code. See S3.

### battle-rules.js
- **Medium, fixed (F4):** `newFight` took any numbers. Review 1 (gap 7) found that a new game's hero has `hp: null` until a
  heal. With that hero, the fight began, and the first hit gave `Math.max(0, null - 3) = 0`, so the fight was lost. A foe with
  no attack failed with a TypeError in the middle of the fight. Now `newFight` checks `hp`, `maxHp`, `ac`, `attack` (numbers,
  `hp` at least 1), `damage` (a string) and the foe's `hp`, `ac` and first attack. A bad value throws naming the field or the
  foe's id.
- **Low, fixed (F5):** step 425 asks the fight to keep `as` and `flee`. The writer stored them as `_as` and `_flee`, so
  `systems/battle.js`, written from its own card, would read `fight.as` and get `undefined`. They are now `fight.as` and
  `fight.flee`.
- **Low, fixed (F7):**
  - A drink took `restored = min(heal, maxHp - heroHp)`. When `heroHp` was above `maxHp`, that was negative, so the drink
    lowered HP and reported a negative `dmg`.
  - A negative or missing `heal` did the same, or gave `NaN`. Now `restored` is never below 0, and `heal` must be a whole number
    of at least 0.
  - `simulate(..., 0, seed)` returned `rounds: NaN`. Now it throws.
- **Low (note):** `doAttack` has its own copy of the foe's answer, so `foeAnswer` exists twice, and `round` is counted at the
  start of one and the end of the other. The results are right today, but the two copies can drift apart. Proposed:
  `doAttack` calls `foeAnswer`, and `act` counts the round once.
- **Note:** `opts.flee` uses `!== undefined` where the card says `||`. So `flee: 0` means "never gets away" instead of falling
  back to 0.6. This is better than the card; the page should say which.

### hero.js (cross-file, found through battle-rules)
- **Low, latent, fixed (F8):** in `derive`, `dice = dmgText.slice(0, m[0].length)` is the whole damage text, because `m[0]` is
  the whole match. So a weapon written `1d8+1` gave `1d8+1+4`, and `rng.roll` throws `bad dice` on that at the first hit. No
  plain SRD weapon has a `+K` today (magic weapons use `base` plus `effect`), so nothing breaks yet. Fixed to cut off the `+K`.
  Steps 440 to 445 still pass.

## Spec gaps and ambiguities to settle on the spec pages

1. **D8 signatures and the Fight shape:** `spoils(foe, rng)` gained `rate` in the card. `opts` gained `flee`. The Fight should
   list `as` and `flee` (the screen needs `as` for the words). Write all three on D8.
2. **D8 and D21, who sets `heroNow.hp`:** this ties to review 1 gap 7, `hero.hp` being null on a new game. `newFight` now
   throws on it. D21 or D2 must say that the hero's HP is set (full) before the first fight.
3. **D9, gold:** is gold a whole number? SRD prices go down to 0.01 gp. Options:
   - Round prices up to whole gp when the data is built (the data checker), and keep gold whole.
   - Or keep gold in copper.

   Then say that items under 2 gp sell for 0 (cannot be sold), or give them a floor of 1.
4. **D9, what cannot be sold:** today "no price" is the only way to make something unsellable, for example a quest item. Say
   that pack items with no `cost_gp` cannot be sold, so that no `quest` flag is needed.
5. **D6:**
   - Write "split on whitespace" (as fit.py does).
   - Write "text the pattern cannot read is one piece".
   - Write "a nameless page with a face keeps all `rows_beside` rows".
   - Add one golden case for each: `...`, and a narration page with a face, if the game can show one.
6. **D10:** say that `seed()` is a signed 32-bit whole number. Say that `makeRng`, `int` and `roll` throw on bad arguments
   (this answers review 1 gap 12 for rng).
7. **D0, tests:** D0 puts the Node tests in `game-v2/test/<file>.test.mjs`, but the card's tests live in `plans/` and
   `game-v2/test/` has only the review tests. Say whether the step tests (or these review tests) move into `game-v2/test/` when
   the card lands.

## For the next cards
- A step test should check every rule its page states. Step 424 stated the 32-bit state and did not test it (F1). Step 421 had
  no case with a face and no name (F3), and step 420 had no `...` case (F2).
- `systems/battle.js` (D21) should build `heroNow` from `derive` plus `state.hero.hp`, and read `fight.as` for the foe's name.
- Fakes should keep copying real data. r7's odd weapon is made up on purpose to show F8. The real SRD weapons are all plain
  dice.
