# Step 830: systems/talk.js: say can be left with B (opts.skip), and tells whether it was read to the end

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file is an ES module with
**named exports only** (no default export). Files of `core/` are pure (no imports of drawing, no `Phaser`, `window`, `document`); files
of `systems/` and `pages/` draw **only through the engine object** they are given (`engine.draw`, `engine.text`, `engine.screen`), so
their tests run them in Node with stand-ins. No story word or colour in code: colours come from `engine.content.layouts`. Errors are
thrown as `Error` with a message naming the value. Comments say why, briefly. Every file of the game exists and is reviewed (cards
V2CA to V2RA): change only the file this step names, and keep everything else in it as it is.

**Why** (the approved script, story/PROLOGUE-SCRIPT.md, Scene 0): Old Hollis tells his tale, *The Champion Under the Mountain*, about
ten pages long, and "**B leaves at any page**". Today the talk box's `say` turns pages only with A; B does nothing there. A long text the
player chose to hear needs a way out.

**The file today** (D19): `createTalk(engine)` returns `{say, choose, hint, open}`. `say(pages, who, mood)` claims the box, pushes a
key mode named `'talk'` whose `press(action)` turns the page on `'a'` once the page is drawn (`turn` is set only after `drawPage`),
draws each page in turn, and in `finally` destroys the box's handles, pops its mode and clears `openFlag`. It resolves with nothing.
`choose` already treats B as "the last reply" (leave); it does not change.

**File.** `systems/talk.js` only.

**Do.**

1. `say(pages, who, mood, opts = {})`: a fourth, optional argument. When `opts.skip` is true, a `'b'` press on a drawn page (the same
   moment an A would turn it) closes the box at once: the pages after it are never drawn, the same clean-up as today runs (handles
   destroyed, the mode popped, the box free for the next `say` or `choose`), and `say` resolves **`false`**.
2. `say` resolves **`true`** when every page was turned with A (with or without `opts.skip`), and also for an empty list of pages.
3. Without `opts.skip` (no fourth argument, `undefined`, or `{}`), B does nothing on a page, exactly as today.
4. Nothing else changes: `choose` (B still picks the last reply), `hint`, `open`, the drawing of a page, the errors.

**Acceptance test.** `node plans/v2-prologue-pass/tests/step-830.mjs` (seconds: the real talk box on the build folder's data with
stand-ins for screen, drawing, text and input, `plans/v2-prologue-pass/tests/fakes.mjs` and `engine.mjs`). Syntax first:
`node --check systems/talk.js`.
