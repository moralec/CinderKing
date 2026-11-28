# Step 823: systems/walk.js: picking a reply that has an id and once or then marks it asked

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file is an ES module with
**named exports only** (no default export). Files of `core/` are pure (no imports of drawing, no `Phaser`, `window`, `document`); files
of `systems/` and `pages/` draw **only through the engine object** they are given (`engine.draw`, `engine.text`, `engine.screen`), so
their tests run them in Node with stand-ins. No story word or colour in code: colours come from `engine.content.layouts`. Errors are
thrown as `Error` with a message naming the value. Comments say why, briefly. Every file of the game exists and is reviewed (cards
V2CA to V2SG): change only the file this step names, and keep everything else in it as it is.

**Why.** Step 822 makes `repliesFor` hide an asked `once` reply and show an asked reply's `then` (its follow-up) in its place. Nothing
marks a reply asked yet. The talk loop is in `systems/walk.js` (D17), so it marks the picked reply there, and the replies change
straight away when they come back after the answer, and in every talk after (the id is in `state.asked`, saved by step 821).

**What is there.** `core/state.js` exports `markAsked(state, id)` (step 820: adds the id to `state.asked` once). A reply may carry
`id`, `once: true` or `then: {say, mood?, pages, do?}`; `repliesFor` returns, for an asked reply with `then`, the `then` object
itself, which has no `id`.

**The file today** (`systems/walk.js`, the A press on a person, part "5. Replies"): a loop. Each turn it takes `const shown =
repliesFor(t, state, pack.quests)`; with none it says the pages and stops; otherwise it says all pages but the last, then `const i =
await engine.talk.choose(ask, shown.map((r) => r.say), who, mood)` and `const r = shown[i]`; then it says `r.pages` (with
`r.mood`), runs `r.do` and stops on `r.leave`, or shows `r.pages` with the replies under the last page, and goes round again
(`repliesFor` is called again each turn). The file imports `setAt, markUsed, turn, setTurn` from `../core/state.js`.

**File.** `systems/walk.js` only. Add `markAsked` to its import from `../core/state.js`.

**Do.**

1. Right after `const r = shown[i];` (before its pages are said or its `do` runs): when `r.id` is a string and `r` has `once` or
   `then`, call `markAsked(state, r.id)` (`state` is `engine.state`, as in the loop). A reply with no `id` (a plain reply, or a
   follow-up `then` object) marks nothing; a leave reply is never hidden anyway (step 822), so marking it would change nothing.
2. Nothing else changes: the next turn of the loop already calls `repliesFor` again, so the asked reply is gone or shown as its
   follow-up when the replies come back; picking the follow-up says its own `pages` (with its `mood`) and runs its `do` exactly as a
   reply does today.

**Acceptance test.** `node plans/v2-replies-once/tests/step-823.mjs` (seconds: the real walk, story rules and state on the real
`data/maps/brindlemere.tmj`, with a stand-in talk box that picks the replies the test asks for and records what it was shown; Orwyn's
talk while the search is on, from `plans/v2-replies-once/assets/talks-824.json`). Syntax first: `node --check systems/walk.js`.
