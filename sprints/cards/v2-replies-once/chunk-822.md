# Step 822: core/story.js: repliesFor hides an asked once reply and shows an asked reply's follow-up (then) in its place

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file is an ES module with
**named exports only** (no default export). Files of `core/` are pure (no imports of drawing, no `Phaser`, `window`, `document`); files
of `systems/` and `pages/` draw **only through the engine object** they are given (`engine.draw`, `engine.text`, `engine.screen`), so
their tests run them in Node with stand-ins. No story word or colour in code: colours come from `engine.content.layouts`. Errors are
thrown as `Error` with a message naming the value. Comments say why, briefly. Every file of the game exists and is reviewed (cards
V2CA to V2SG): change only the file this step names, and keep everything else in it as it is.

**What the author asked** (27 Nov): "once you ask a quesiton once (tell mea botu my father) you should not be able to ask it again.
Insted either it dissapear or a follow-up appears (e.g. Cmon, tell me something I do not know already)".

**The data** (APPENDIX-A A4.2, amended 28 Nov). A talk's reply is `{say, when?, mood?, pages?, leave?, do?}`, and now may also carry:

- `"id"`: a string naming the question (e.g. `"orwyn.tell-me-about-my-father.active-lost-things"`); the same id may stand in several
  talks of one person;
- `"once": true`: after it is asked, the reply is **gone**;
- `"then": {"say", "mood"?, "pages", "do"?}`: after it is asked, this **follow-up** (a reply of the same shape, with no `id`, `once`,
  `then` or `when` of its own) is shown **in its place**, at the same position in the list, and may be picked again and again.

"Asked" is `wasAsked(state, reply.id)` from `core/state.js` (step 820: `true` when the id is in `state.asked`; `false` when the
state has no `asked`).

**The file today** (D5): `repliesFor(talk, state, quests)` returns the talk's `replies` whose `when` is true (`cond(r.when, state,
quests)`), in their order, the same objects (not copies); `[]` when the talk is missing or has no `replies`. It imports `cond` from
`./cond.js` and `isUsed`, `questStatus` from `./state.js`.

**File.** `core/story.js` only. It may import `wasAsked` from `./state.js` (add it to the existing import).

**Do.** `repliesFor(talk, state, quests)`, for each reply in order:

1. its `when` false: left out, as today;
2. otherwise, when the reply has an `id`, does **not** have `leave: true`, and `wasAsked(state, reply.id)` is true:
   - with `once: true`: left out;
   - else with a `then` object: the **`then` object itself** (the same object, not a copy) goes in the list, where the reply was;
   - else (an id with neither): the reply, as today;
3. otherwise the reply itself, as today.

**An exit is never hidden**: a reply with `leave: true` is always the reply itself (rule 3), whatever `id`, `once` or `then` it
carries. A reply with no `id` never changes. Everything else in the file stays exactly as it is.

**Acceptance test.** `node plans/v2-replies-once/tests/step-822.mjs` (seconds; plain states, the real `core/cond.js` and
`core/state.js`). Syntax first: `node --check core/story.js`.
