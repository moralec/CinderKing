# Step 811: data: the two signs in the story pack (A on a sign shows its words, no speaker)

Feature: **engine v2** (data). The game's own engine (design: CinderKing docs/designs/engine-v2/). This step changes **only JSON
data** of the build folder; no code. The story pack `data/story/P.json` (APPENDIX-A A4) holds the Prologue's `things`: objects Rowan
uses with A, each `{id, at, sprite?, show?, says: [entry, ...]}`; an entry with `pages` (each `{"text": ...}`, narration) and no `do`
just shows those pages in the talk box, with no name and no face. The walk already runs it (systems/walk.js: A facing a thing's cell
runs its first true entry). A sign needs no sprite (it is painted on the map) and no `show` or `when` (always there, read every time).

The two signs (step 810 gave them their spots) and their words, from CinderKing `story/drafts/SIGNS.md` (the author: "directions for
signs close to the road", "some random notice ... in the middle of the map"; wired 27 Nov at his "wire everything now", to review), as
the story compiler emits them, are in `plans/v2-signs/assets/signs-811.json` (`things`: two objects, `crossroads-sign` then
`notice-sign`).

**File.** `data/story/P.json` only. Keep every other key and every other thing exactly as they are; keep it valid JSON in the same
format (one space indent).

**Do.** Append the two objects of the asset's `things`, **exactly** as they are and in that order, at the **end** of the pack's
`things` list.

**Acceptance test.** `node plans/v2-signs/tests/step-811.mjs` (seconds: the pack checked against the asset, then the real walk on the
real map with stand-ins: A from 36,32 facing up reads the crossroads sign, from 55,20 facing up the notice board, both with no
speaker; it also runs `node test/data-check.mjs`).
