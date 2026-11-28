# Step 833: systems/talk.js: say rejects again when a page cannot be drawn (unknown speaker, unknown mood, a page too long)

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file is an ES module with
**named exports only** (no default export). Files of `systems/` draw **only through the engine object** they are given, so their tests
run them in Node with stand-ins. Errors are thrown as `Error` with a message naming the value. Comments say why, briefly. Every file
of the game exists and is reviewed (cards V2CA to V2PP2): change only the file this step names, and keep everything else in it as it is.

**What is wrong** (found 28 Nov after card V2PP2). Step 830 gave `say(pages, who, mood, opts)` the B-leaves-the-page option
(`opts.skip`). To end its page loop when B is pressed it wraps the loop in `try { ... } catch { threw = true; } finally { ... }`, and
the function returns the promise `picked`, which is resolved only by `resolveFn(true)` (all pages read) or `resolveFn(false)` (B).
But **every** error is caught there: when `drawPage` throws (an unknown `who`, a mood the person does not have, a page that does not
fit the box: these must reject the `say`, as they did before card V2PP2, card V2TA step 583), the error is swallowed, `picked` is never
resolved, and the `say` never settles: the caller waits for ever.

**File.** `systems/talk.js` only, and in it only `say`.

**Do.** In `say`, the `catch` must swallow only the way out that B makes (the error thrown at the top of the loop when the page was
left with B, i.e. when `left` is true). Any other error goes on to the caller: the `say` **rejects with that same error** (re-throw it
from the `catch`). The `finally` block stays as it is, so after a rejected `say` the box is closed, its words and frame are destroyed
and its key mode is popped, and the next `say` opens the box again. Everything else stays exactly as it is: with `{skip: true}` B on a
page still closes the box and resolves `false`; reading to the end with A still resolves `true`; `say([])` still resolves `true` at
once.

**Acceptance test.** `node plans/v2-say-errors/tests/step-833.mjs` (seconds; stand-ins; it fails the moment a `say` does not settle).
Syntax first: `node --check systems/talk.js`.
