# Review: engine v2 core, cards A, B, E, D (8 files)

Date 27 Nov 2026. Scratch copy: `~/Work/cinder-review/core-1/` (a copy of `game-v2/` with the four cards in `plans/`).
Nothing in `game-v2/` or git was touched. The full diff of the fixes is `review-tests/fixes.diff`.

**Tests.** Before the fixes, all 26 step tests passed (step-411 skipped, superseded by step-415). After the fixes, 25 pass and
**step-446 fails on two lines that check the old quest rule** (F3 below: lines 26 and 28 expect "Quest added" on `to: 'on'` and none
on the first `advance`). Those two lines are superseded by `review-tests/r2-effects.mjs` the same way step-415 superseded step-411.
Four review tests were added (`review-tests/r1-bag.mjs`, `r2-effects.mjs`, `r3-cond-story-hero.mjs`, `r4-flow.mjs`, plus `_lib.mjs`).
All four pass on the fixed copy and fail on the original code (33 failed checks). Run from the folder:
`for t in review-tests/r*.mjs; do node $t; done`.

**How the files fit.** The imports match the cards: `cond` uses `bag` (`has`, `armed`); `story` uses `cond` and `state` (`isUsed`,
`questStatus`); `effects` uses `state`, `bag` and `hero`. Nothing names Phaser, `window` or `document`, and there are no default
exports. `newState` gives exactly A7's 13 top-level keys plus `hero.name` and `hero.cls`. It also adds one key inside `at`, `at.spot`
(see the spec gaps). `story` always passes `pack.quests` to `cond`, except in `repliesFor` and `entryFor` (F5). `r4-flow.mjs` runs
the files together on the Prologue path: new state, start script, Orwyn's hand-over, the chest's gear worn, derived numbers, full heal.
That path failed on the original code at F1 and F3.

## Verdicts

| File | Verdict |
|---|---|
| `core/rng.js` | accept with a known fix pending (card C) |
| `core/clock.js` | accept |
| `core/state.js` | accept with fixes |
| `core/bag.js` | accept with fixes |
| `core/cond.js` | accept with fixes |
| `core/story.js` | accept with fixes |
| `core/hero.js` | accept with fixes |
| `core/effects.js` | accept with fixes |

None needs a redo. Most of the bugs came from the cards, not the writer: it followed each step page closely, and the problems lie
*between* pages, or in a card rule that went stale.

## Findings by file

### rng.js
- **Known, high (not fixed; card C):** `next()` is skewed. Line 14 is a garbled Mulberry32 (`t ^= t + (t >>> 7) | 0` in place of
  `t ^= t + Math.imul(t ^ (t >>> 7), t | 61)`), so `int(20)` mostly gives 0.
- **Low (for card C):** `s += 0x6D2B79F5` is never truncated. `s` keeps growing as a float, and after about 5 million calls it loses
  precision, so `seed()` stops resuming the sequence exactly. Keep it as `s = (s + 0x6D2B79F5) | 0`.
- **Low:** a seed that is not a number becomes 0 without a word (`seed | 0`). D0 asks for an Error.

### clock.js
- **Low (proposed):** `after(NaN)` or `after(undefined)` never resolves, so the script that awaits it hangs. It should throw
  naming the value. No other findings.

### state.js
- **Medium, fixed (F4):** `moveQuest` with an unknown `to` either changed nothing and returned `{first: false}` (quest on) or crashed
  with a TypeError (quest off). Now it throws `unknown quest move: "<to>"`. This also catches a `note` step written quest-first
  (`{"quest": id, "note": ...}`), which `effects` reads as a `quest` command with no `to`.
- **Low (proposed):** `advance` on a quest that is done still adds one to the stage. The spec says nothing either way.
- Card-defined, not a writer bug: `at` carries `spot` with `x`/`y` null, `hero.hp` is null, `rng` is 1. See the spec gaps.

### bag.js
- **High, fixed (F1):** `wear` threw `cannot wear` for every plain SRD weapon, armour and shield. In `game/data/srd/items.json`
  `rapier`, `leather-armor` and `shield` have `kind` but no `slot`; only magic items carry `slot`. So the Prologue chest's gear could
  never be worn, and the card's test missed it because its fake items all had `slot`. `hero.whatIf` already uses the rule "slot,
  else kind when it is weapon, armor or shield"; `wear` now uses the same rule.
- **Medium, fixed (F6):** `add`/`remove` accepted any `n`. `add(s, id, -3)` stored a negative count, and `remove(s, 'absent', 0)`
  stored `NaN`. Both now throw `bad count` unless `n` is a whole number of at least 1. ("Counts never negative" is D3's own test.)
- **Low, fixed (F7):** `rows` silently dropped bag or worn ids that have no item data. Now it throws `unknown item: "<id>"`, as D0
  asks. `store.js` is meant to drop unknown ids on load, so one reaching here is a bug.
- **Low (card rule):** `wear` of an id that is not in the bag still wears it, which creates the item. Step 414 allows this ("from the
  bag (if there)"). The spec should say whether it must throw.

### cond.js
- **Medium, fixed (F5):** `chapter-N` with no `quests` crashed (`Object.keys(undefined)`), and `story.js` hid that by passing `{}`,
  which makes the answer always false. Now `cond` throws `condition "chapter-N" needs the pack's quests`.
- **Low, fixed (F8):** `parse` given something that is not a string threw a TypeError. It now throws `unknown condition: <value>`.
- **Low (proposed):** `stage:q:3-1` (a > b) parses and is never true. It should throw.
- `when === []` is always false, but it does no harm: `[].every` is true. The vectors match `tools/story/tests/cond-vectors.json`
  byte for byte.

### story.js
- **Medium, fixed (F5):** `repliesFor` and `entryFor` defaulted `quests` to `{}` (the card asked for it), so a `chapter-N` reply or
  `says` entry was silently false when a caller followed D5's signature, which has no `quests`. They now pass `quests` through, so
  such a condition throws unless the pack's quests are given. Every other condition works as before.
- **High, proposed (spec decision):** `thingsOn` gives `solid: true` (the default) for a thing whose `show` is false. After the oak
  shield is picked up (`not:used:oak-shield`), the reeds cell stays an invisible wall. The brass key's nest has the same problem;
  the moonpetal draught sets `solid: false`. Proposed rule: a thing with a `show` that is false now is not solid.
- **Low (proposed):** `placesOn` and `thingsOn` skip an `at` with no `#` without a word. It should throw naming it. `lockFor`
  returns `undefined` rather than `null` when a door entry has no `line`. `showIsTrue` returns false for a `show` of an unexpected
  type; it could simply call `cond`.
- **Note:** a thing's `once` entries all share one used-key (`thing.id`), so after one `once` entry runs, a second one on the same
  thing can never answer. That fits the Prologue, but the spec should state it.

### hero.js
- **Low, fixed (F10):** `grantXp` on a hero with no `cls` set `hp` to `NaN` on a level-up. `_maxHp` now throws `unknown class`, like
  `derive` does. (`newState` adds `cls` only when the manifest has it.)
- `_maxHp` repeats `derive`'s max-HP formula, so the two copies can drift. That is acceptable at this size.
- The golden numbers match: steps 440 to 445, and r4 on the real SRD records (AC 15, +5, `1d8+3`).

### effects.js
- **High, fixed (F3):** "Quest added" fired when a quest went from off to on (card D step 446). DESIGN 5.2 says it "shows 'Quest
  added' on its first advance", and D2's `moveQuest` returns `{first}` for exactly that. Under card B's rule (quests switch on at
  stage 0), the Prologue's `start` script switches `lost-things` on at New game, under black. The old rule would show the banner
  there, not at Orwyn's hand-over. Card D's rule predates card B. Now `questAdded` comes from `moveQuest(...).first`, and the unused
  `questStatus` import is dropped (D4 does not list it). **Step-446's lines 26 and 28 encode the old rule and now fail.**
- **High, fixed (F2):** `give` with `line` returned early and **skipped the `xp`**, and with it the level-up. Now `line` replaces
  only the received line; the XP is granted and the level-up lines follow it.
- **Low, fixed (F9):** `note` on a quest id that is not in the pack was stored, and since the journal lists only the pack's quests
  it was never seen. Now it throws `unknown quest`, like `quest` does.
- **Low (proposed):** a negative `gold` in `give` is ignored without a word, and a negative `gold` in `take` adds gold. Both should
  throw. `{"give": "rapier"}` (a string, not a list) throws `unknown item: "r"`, which is loud but misleading.
- **Note:** the command word is `Object.keys(step)[0]`, so the result depends on JSON key order (A4.4 makes the order a rule). The
  compiler must always emit the word first. F4 now catches the most likely slip.

## Spec gaps and ambiguities to settle on the spec pages

1. **D4 and DESIGN 5.2, "Quest added":** write the rule into D4 as "`questAdded` when `moveQuest` returns `first`". Fix card D's
   step 446 text and test lines 26 and 28.
2. **D3 `wear`:** D3 says "throws if the item has no `slot`", but the SRD data has no `slot` on plain gear. Write one slot rule for
   `bag.wear` and `hero.whatIf` (slot, else kind when it is weapon, armor or shield). Better still, the data checker or loader
   could fill in `slot`, so the rule lives in one place. Also say whether wearing an id not in the bag throws.
3. **D5 signatures:** `repliesFor(talk, state, quests)`, `entryFor(thing, state, quests)` and `lockFor(pack, doorRef, state,
   noRoom)` all have an extra argument the page lacks. Add them, and say that `quests` is required when the data may use
   `chapter-N`. (Or pass the pack instead of `quests`.)
4. **D5 `thingsOn`:** is a hidden thing solid? (Proposed: no.)
5. **D5 `entryFor`:** state that `once` uses the thing's id, so one `once` entry per thing.
6. **D5 `journal` and stage 0:** a quest switched on at stage 0 (before Orwyn gives it) already appears on the journal's quest list,
   with `text: null`. It should probably appear only from stage 1, or once done, to match "Quest added".
7. **D2 `newState` and A7:** A7's `at` is `{map, x, y, facing}`, but the state has `at.spot` and null `x`/`y` until the map is
   loaded. Either add `spot` to A7, or have `main.js` resolve the spot before the first save. D2 says "the starting hero", yet `hp`
   is null until someone heals to full, and `rules` is accepted but unused. Say who sets the starting HP (`newState` with
   `hero.js`? `main.js`?). `rng: 1` is fixed: say where a New game's seed comes from.
8. **A7 and the hero:** add `hero.name` and `hero.cls` to A7 (step 449 added them, and `derive` needs `cls`).
9. **D4 "Uses":** add `count` (bag) and `derive` (hero). `effects` needs both (`take` checks counts; `heal` needs `maxHp`).
10. **D1 `chapter-N`:** it is answered against the *current* pack's `quests` only. Every pack that gates on `chapter-N` must list
    that chapter's main quest (the Prologue pack lists `the-restless-crypt`). Say so, or have `content.js` pass all packs' quests.
11. **D2 `moveQuest`:** say what `advance` and `on` do on a quest that is done (throw, or nothing).
12. **D0 errors, numeric arguments:** say whether core functions check numeric arguments (`after(ms)`, `add(n)`, `makeRng(seed)`).
    Today the cards check them in some places and not in others.

## For the next cards
- Card C (rng): fix line 14 and truncate `s`. Its test should check the spread of `int(n)`, not only determinism.
- Cards that build fakes should copy real records from `game/data/srd/items.json`, not invent tidy ones. F1 got past step 414 only
  because the fake rapier had a `slot`.
- Card D's step-446 test needs lines 26 and 28 replaced (see `review-tests/r2-effects.mjs`).
