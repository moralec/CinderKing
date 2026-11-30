# Step 778: data: the journal's words and numbers (faces, the rule, the heading, the summary)

Feature: **engine v2** (data). The game's own engine (design: CinderKing docs/designs/engine-v2/). This step changes **only JSON
data** of the build folder; no code. The journal the author approved (card CK-80: "the journal as a book: a row of faces across the
top, the person who gave each quest, the selected one framed; left and right change quest; the page a short summary in Rowan's own
words"; the picture `plans/v2-journal-faces/assets/quest-suggested-v3.png`, the old 256x192 screen at 3x): its numbers x1.25 for the
320x240 screen. Two words: `"B: back"` (in the mock-up) and `"Where I am"` (card CK-84, approved: the heading of Rowan's own page).
Keep every other key of both files exactly as it is; keep them valid JSON (one space indent).

The exact values are in `plans/v2-journal-faces/assets/data-778.json` (the test compares the files with it): copy them from there.

**Files.** `data/texts.json`, `data/layouts.json`. Change nothing else.

**Do.**

1. `data/texts.json`: add two keys to the existing object `"journal"` (keep `"title"` and `"none"`): `"back": "B: back"` and
   `"now": "Where I am"`.
2. `data/layouts.json`: the object `"journal"` becomes **exactly** the object `"layouts.journal"` of the asset file (it replaces the
   old one: `back` and `panel` keep their values; `x`, `y`, `row`, `cols`, `visible`, `indent` get new ones; `note`, `title`,
   `back_key`, `faces`, `frame_ink`, `rule`, `heading`, `title_ink` are new).

**Acceptance test.** `node plans/v2-journal-faces/tests/step-778.mjs` (seconds). It also runs `node test/data-check.mjs`.
