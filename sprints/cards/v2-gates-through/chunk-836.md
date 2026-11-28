# Step 836: core/story.js: gateFor: the first closed gate of an exit answers

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file of `core/` is pure: an ES
module with **named exports only** (no default export), no imports of drawing, no `Phaser`, `window`, `document`. Errors are thrown as
`Error` with a message naming the value. Comments say why, briefly. Every file of the game exists and is reviewed (cards V2CA to V2BL):
change only the file this step names, and keep everything else in it as it is.

**What is wrong** (found 28 Nov). `gateFor(pack, mapId, exitOrBlock, state)` walks `pack.gates` and stops at the **first** gate of
that map whose `exit` or `block` matches: closed (its `until` false) it returns the gate's `line`, open it returns `null`. A pack may
now give one exit two gates, one after the other (the Prologue's east road: until `chapter-1` Rowan's own line; then, until
`chapter-2`, the honest end of the Prologue, because the road's map is not made yet). With the first gate open, `gateFor` returns
`null` and never looks at the second, so Rowan walks off to a map that does not exist.

**File.** `core/story.js` only, and in it only `gateFor`.

**Do.** In `gateFor`, a matching gate that is **open** no longer ends the search: go on to the next gate of the list. The first
matching gate that is **closed** answers with its `line`. When no matching gate is closed (or none matches), return `null`. Nothing
else changes: the matching (same `map`, and `exit` or `block` equal to the name), the order (the pack's), `closedBlocks` and every
other export stay as they are; a `chapter-N` until with no `pack.quests` still throws, as `cond` does.

**Acceptance test.** `node plans/v2-gates-through/tests/step-836.mjs` (seconds). Syntax first: `node --check core/story.js`.
