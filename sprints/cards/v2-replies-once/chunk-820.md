# Step 820: core/state.js: the replies asked (asked: [], markAsked, wasAsked)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file is an ES module with
**named exports only** (no default export). Files of `core/` are pure (no imports of drawing, no `Phaser`, `window`, `document`); files
of `systems/` and `pages/` draw **only through the engine object** they are given (`engine.draw`, `engine.text`, `engine.screen`), so
their tests run them in Node with stand-ins. No story word or colour in code: colours come from `engine.content.layouts`. Errors are
thrown as `Error` with a message naming the value. Comments say why, briefly. Every file of the game exists and is reviewed (cards
V2CA to V2SG): change only the file this step names, and keep everything else in it as it is.

**Why** (the author, 27 Nov: "once you ask a quesiton once ... you should not be able to ask it again. Insted either it dissapear or a
follow-up appears"). A reply of a talk may carry an `id` (step 824 gives them). The game must remember which of those ids Rowan has
asked, in the state, so it is saved with the game (step 821) and the talk shows the reply differently next time (steps 822-823).

**The file today** (D2): `newState(game, rules)` returns the state with, among others, `flags: []`, `quests: {}`, `notes: {}`,
`used: []`, `seen`, `rng`; `markUsed(state, id)` / `isUsed(state, id)` keep the list `used` (each id once). Other exports:
`setFlag`, `questStatus`, `questStage`, `moveQuest`, `addNote`, `setAt`, `turn`, `setTurn`.

**File.** `core/state.js` only.

**Do.**

1. `newState`: the state gets one more key, `asked: []` (a list of reply ids; put it right after `used`). Every other key stays as it is.
2. `markAsked(state, id)` (new export): adds `id` to `state.asked` once (a second call with the same id changes nothing). A state
   made before this step (a save loaded from before) has no `asked`: then it creates the list first (`state.asked = [id]`). Returns
   nothing.
3. `wasAsked(state, id)` (new export): `true` when `id` is in `state.asked`; `false` otherwise, also when the state has no
   `asked` at all (never throws for that).

Keep every other export exactly as it is (`markUsed` and `used` are not touched: `asked` is its own list).

**Acceptance test.** `node plans/v2-replies-once/tests/step-820.mjs` (seconds). Syntax first: `node --check core/state.js`.
