# Step 873: pages/title.js, a Controls entry

Change `pages/title.js` only. `data/texts.json` already has `title.controls` ("Controls") and `controls` (a list of rows, each at most
38 letters, like `credits`).

1. `openCredits(engine, key)`: a second argument, `key`, default `'credits'`. The page shows the rows of `engine.content.texts[key]`
   instead of always `texts.credits`; everything else (the layout `layouts.credits`, the scrolling, A or B closes, the row check
   and its error) is unchanged. The mode's name is `'page:' + key` (`'page:credits'` as now when called with no key).
2. In `openTitle`, the entries become `['continue', 'new', 'controls', 'credits']` with a save and `['new', 'controls', 'credits']`
   without. Picking `controls` does what picking `credits` does (the title stays, waits, and is drawn again when the page closes),
   but calls `engine.pages.openCredits(engine, 'controls')`.

Nothing else changes.

## Test

`node plans/v2-controls/tests/step-873.mjs` (from the build folder; real game in headless Chromium). Exit 0 = pass.
