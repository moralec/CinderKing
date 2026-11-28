# Step 832: data: the Prologue pack with Old Hollis, the morning light and the text pass

Feature: **engine v2** (data). The game's own engine (design: CinderKing docs/designs/engine-v2/). This step changes **only JSON
data** of the build folder; no code. The story pack `data/story/P.json` (APPENDIX-A A4) is written by the story compiler from the
approved script (story/PROLOGUE-SCRIPT.md, through story/sheets/P.json and tools/story/emit_engine.py); the build folder only installs it.

**What is new in the pack** (the compiler's output, `plans/v2-prologue-pass/assets/P-832.json`; everything else is the pack of card
V2RA as it is, with its ids, `once` and follow-ups):

- **Old Hollis** (`old-hollis`, already in `data/cast.json` with his walking sheet and portrait): `places` puts him at
  `brindlemere#hollis-bench` (the bench under his hut's window, already a spot of `data/maps/brindlemere.tmj`), facing down. His talks:
  before Orwyn's mission, "Sit, sit. ..." then *Sit and listen?* over **Sit down** (his tale, story/TALES.md piece 5 word for word, 12
  pages, then "Is it true? ..." and "Orwyn's been hollering for you, lad. Go on."; `"skip": true`, `"do": [{"set-flag": "hollis-tale"}]`)
  and **Another time**; during the search the same, with his hint in place of the hollering, and the hint alone once the tale is heard;
  in the morning "Bells don't ring themselves, lad. Not that one."
- **The morning light**: `lights` puts the overlay `morning` (already in `data/overlays.json`) on `brindlemere` and `rowan-house`
  while `["morning", "stage:the-restless-crypt:0"]`, and `scenes["p6-night"]` fades the room up in it (`{"overlay": "morning"}` where it
  had `{"overlay": null}`).
- **The text pass**: Mabel keeps her Scene 0 line beside her hint during the search; Orwyn's two morning lines have no choice under
  them (the script gives none).

**File.** `data/story/P.json` only. Keep it valid JSON in the same format (one space indent, the text as it is, a newline at the end:
what `JSON.stringify(pack, null, 1) + "\n"` writes).

**Do.** Make `data/story/P.json` exactly the asset `plans/v2-prologue-pass/assets/P-832.json`, byte for byte (copy the file).

**Acceptance test.** `node plans/v2-prologue-pass/tests/step-832.mjs` (seconds: the pack against the asset, then the real walk and
story rules on the real map and pack with a stand-in talk box: Hollis on his bench, his tale read to the end sets `hollis-tale` and
left with B does not, Orwyn's dragon reply, Mabel's lines, the morning light outdoors and at home and its end at Maren's hand-over,
V2RA's ten replies asked once; then `node test/data-check.mjs`).
