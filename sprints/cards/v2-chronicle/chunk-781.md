# Step 781: data: the chronicle page's numbers, its heading per cover, "Continue..."

Feature: **engine v2** (data). The game's own engine (design: CinderKing docs/designs/engine-v2/). This step changes **only JSON
data** of the build folder; no code. The chronicle page the author approved (card CK-84; the author, 27 Nov: "Cover & chronicle is
sent back to get the real red ribbon"; the pictures `plans/v2-chronicle/assets/ck84-green-cover-and-page.png` (right half) and the
author's screenshot `plans/v2-chronicle/assets/chronicle-style-lost.png`): a dark see-through panel over the map, a red ribbon with
a notch and the chapter's name beside it, a thin rule down the left, the chronicle's sentences as paragraphs, and `(A) Continue...`
at the bottom. Its numbers are the old game's (`js/prologue.js`) x1.25. Keep every other key exactly as it is; keep the files valid
JSON (one space indent).

The exact values are in `plans/v2-chronicle/assets/data-781.json` (the test compares the files with it): copy them from there.

**Files.** `data/covers.json`, `data/texts.json`, `data/layouts.json`. Change nothing else.

**Do.**

1. `data/covers.json`: each cover gets a `"heading"` (the chapter's name as the chronicle page writes it beside the ribbon), added
   after `"label"`: the cover `"prologue"` `"heading": "Prologue"`, the cover `"ch1"` `"heading": "Chapter 1"`.
2. `data/texts.json`: add `"continue": "Continue..."` to the existing object `"cover"` (keep `"more"`).
3. `data/layouts.json`: add a key `"chronicle"` to the existing object `"cover"` (keep all its keys), whose value is the object
   `"layouts.cover.chronicle"` of the asset file.

**Acceptance test.** `node plans/v2-chronicle/tests/step-781.mjs` (seconds). It also runs `node test/data-check.mjs`.
