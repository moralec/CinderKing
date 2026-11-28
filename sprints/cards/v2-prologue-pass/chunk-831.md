# Step 831: systems/walk.js: a reply with skip is read with B allowed; left with B, its do is not run and the talk ends

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file is an ES module with
**named exports only** (no default export). Files of `core/` are pure (no imports of drawing, no `Phaser`, `window`, `document`); files
of `systems/` and `pages/` draw **only through the engine object** they are given (`engine.draw`, `engine.text`, `engine.screen`), so
their tests run them in Node with stand-ins. No story word or colour in code: colours come from `engine.content.layouts`. Errors are
thrown as `Error` with a message naming the value. Comments say why, briefly. Every file of the game exists and is reviewed (cards
V2CA to V2RA): change only the file this step names, and keep everything else in it as it is.

**Why** (story/PROLOGUE-SCRIPT.md, Scene 0). Old Hollis asks *Sit and listen?* over **[Sit down] [Another time]**. "Sit down" is a reply
that ends the talk (`"leave": true`) whose pages are his whole tale, and whose `do` sets the flag `hollis-tale` (Orwyn then has a reply
about the dragon). The script: "B leaves at any page". Step 832 gives that reply `"skip": true`. Step 830 taught `engine.talk.say` a
fourth argument: `say(pages, who, mood, {skip: true})` lets B close the box on any page and then resolves `false` (`true` when read
to the end with A). The tale counts as heard only when it was read to the end.

**The file today** (`systems/walk.js`, the A press on a person, part "5. Replies"): a loop over the replies shown
(`repliesFor`), `engine.talk.choose(...)`, then `const r = shown[i]` (card V2RA marks it asked there when it has an id). For a reply
with `r.leave || r.do`: when `r.pages` is not empty it calls `await engine.talk.say(r.pages, who, r.mood ?? null)`; then, when `r.do`,
`await engine.runner.run(r.do)` and `await afterScript()`; then `break` on `r.leave`, or else shows the greeting's last page again.

**File.** `systems/walk.js` only.

**Do.** In that branch only:

1. When `r.skip` is true, say the reply's pages with the fourth argument: `engine.talk.say(r.pages, who, r.mood ?? null, {skip: true})`.
   A reply without `skip` is said exactly as today (no `{skip: true}`).
2. When `r.skip` is true and that `say` resolved `false` (left with B): do **not** run `r.do`, and end the talk (leave the loop as
   a leave reply does; the `afterScript()` after the loop still runs as today). Only `false` counts: any other value (`true`, or
   `undefined` from a talk box that does not answer) goes on as today.
3. Everything else stays: replies without `skip` (all of Pella's, Orwyn's and Maren's), marking a reply asked (V2RA), the
   greeting and the follow-ups, plain lines, things' choices.

**Acceptance test.** `node plans/v2-prologue-pass/tests/step-831.mjs` (seconds: the real walk, story rules and state on the real
`data/maps/brindlemere.tmj`, with a stand-in talk box that records each `say` with its fourth argument and answers it as the test says;
Old Hollis's talk and Orwyn's from `plans/v2-prologue-pass/assets/P-832.json`). Syntax first: `node --check systems/walk.js`.
