# Step 602: systems/walk.js part 2b: A on a person runs their talk

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `systems/` is an ES
module with **named exports only** (no default export). It draws **only through the engine object**: no `Phaser`, no `window`, no
`document`, so its tests can run it in Node with stand-ins. No story word, person, item or place coordinate in code. Errors are thrown
as `Error` with a message naming the value. Comments say why, briefly. Files from earlier cards are here: `core/` (`story.js`,
`state.js`, `tiled.js`, `content.js`, ...), `systems/map.js`, `actors.js` (card V2WA), `systems/walk.js` part 1 (card V2WB: `enter`,
`refresh`, `busy` and the arrow keys), `systems/runner.js`, `systems/talk.js` (card V2TA), `systems/triggers.js` (step 600), the base.

**What walk.js uses of the engine**: `engine.map` (`load(id)`, `current()`, `setBlocks(names)`, `solid(x, y)`), `engine.actors`
(`setPlaces`, `setThings`, `put` (promises), `face(who, dir)`, `step(who, dir)` (a promise), `at(x, y)`: `{kind: 'person' | 'thing',
id, solid}` or `null`, `where(who)`: `{x, y, facing}`), `engine.fx` (`fade('out' | 'in')` a promise, `overlay(def)`, `isBlack()`),
`engine.runner` (`run(steps)`: a promise, resolved when the script has ended; `running()`), `engine.talk` (`say(pages, who, mood)`
and `choose(ask, replies, who, mood)`: promises; `choose` resolves with the index picked), `engine.triggers` (`fire(kind, detail)`,
`drain()` a promise, `waiting()`), `engine.content` (`pack`, `overlays`, `maps`), `engine.state`. A **script** is a list of steps,
each an object whose first key is its word (`{"say": [pages], "who": "orwyn"}`, `{"choice": [...], "ask": page}`, `{"set-flag":
"x"}`); a **page** is a string (the speaker's words) or `{text}` (narration).

**File.** `systems/walk.js` only. Change nothing else.

**Do.**

A on a person (part 2b; keep everything of parts 1 and 2a). Add to the imports `talkFor`, `lineFor`, `repliesFor` from
`../core/story.js` and `turn`, `setTurn` from `../core/state.js`. When `o.kind === 'person'` (`who = o.id`), with `pack =
engine.content.pack`, `state = engine.state`:

1. The person turns to face Rowan: `engine.actors.face(who, <the opposite of Rowan's facing>)` (up/down, left/right).
2. `t = talkFor(pack, who, state)` (their first true talk); `null`: nothing more.
3. **Plain lines** (`t.turn` true): `{page, mood, next} = lineFor(t, turn(state, who))`; `setTurn(state, who, next)`; run the
   script `[{say: [page], who, mood}]`. One page a press, in turn.
4. **No replies** (`t.replies` missing or empty): run `[{say: t.greet, who, mood: t.mood or null}, ...every step of t.do]` (how a
   person hands over a quest).
5. **Replies.** `pages = t.greet`, `mood = t.mood` (or `null`); then, round after round, through `engine.talk` directly:
   - `shown = repliesFor(t, state, pack.quests)` (worked out again every round: a reply's `do` may change what is true).
     If `shown` is empty: `await engine.talk.say(pages, who, mood)` and the talk ends.
   - If `pages` has more than one page: `await engine.talk.say(<all pages but the last>, who, mood)`.
   - `i = await engine.talk.choose(<the last page, or null when there is none>, shown.map((r) => r.say), who, mood)`; `r = shown[i]`.
   - If `r.leave` or `r.do`: `await engine.talk.say(r.pages, who, r.mood or null)` (when it has pages); then, if it has `do`,
     `await engine.runner.run(r.do)` and `await refresh()`; if `r.leave` the talk ends; otherwise the next round starts from
     `pages = <t.greet's last page only>`, `mood = t.mood` (or `null`).
   - Otherwise (neither): the next round starts from `pages = r.pages` (its answer: the replies come back under its last page),
     `mood = r.mood` (or `null`); a reply with no pages starts it from the greeting's last page as above.
6. Scripts of 3 and 4 run with `await engine.runner.run(script)`; after the talk, whichever way it went, `await refresh()`.

Pella (the test pack): "Morning, Rowan. Up early, for once." over her four replies; "Anything to eat?" gives two pages in her happy
mood, sets `fed`, and the replies come back under her greeting without it; "What's that noise downstairs?" brings them back under
her worried answer; "See you, Pella" (B) says her last words and ends the talk.

**Acceptance test.** `node plans/v2-talk-b/tests/step-602.mjs` (seconds; Node, as step 601). Syntax first:
`node --check systems/walk.js`.
