# Step 800: data: the approved brown for the talk box's name and the page titles

Feature: **engine v2** (data). The game's own engine (design: CinderKing docs/designs/engine-v2/). This step changes **only JSON
data** of the build folder; no code. The author, 27 Nov, on the talk box mock-ups (`plans/v2-small-fixes-a/assets/talk-name-mockups.png`,
option B "name in frame brown"): "brown is approved". The same brown `#8a4a1c` is used for the titles of the menu pages. Keep every
other key of the file exactly as it is; keep it valid JSON (one space indent).

The values are also in `plans/v2-small-fixes-a/assets/data-800.json`.

**File.** `data/layouts.json`. Change nothing else.

**Do.**

1. In the object `"parts"`, add the key `"title_ink": "#8a4a1c"` (keep `panel`, `card`, `back`, `ink`, `soft`, `row`, `cursor`, `blank`,
   `more_up`, `more_down`).
2. In the object `"talk"`, add the key `"name_ink": "#8a4a1c"` (keep every other key: `note`, `box`, `ink`, `face`, `text_x`, `wide_x`,
   `text_y`, `indent`, `rule`, `reply_x`, `cursor`, `hint`, `measure`).

**Acceptance test.** `node plans/v2-small-fixes-a/tests/step-800.mjs` (seconds). It also runs `node test/data-check.mjs`.
