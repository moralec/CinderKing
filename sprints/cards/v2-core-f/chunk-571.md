# Step 571: core/bag.js: gold kept exactly to the hundredth

Feature: **engine v2** (code). The author (27 Nov): "the game should keep count of those but only show the full amount rounded down".
Prices in the rules go down to hundredths of a gold piece, and plain decimal maths drifts (0.1 + 0.2 = 0.30000000000000004). The
pages show `Math.floor(gold)`; the bag must keep the exact amount.

**File.** `core/bag.js` only. Change nothing else.

**Do.** In `addGold(state, n)`, round the new amount to the nearest hundredth before storing it:
`Math.round((state.gold + n) * 100) / 100`. Keep the rule that gold never goes below 0 (return false and change nothing), and return
true otherwise. Everything else in the file stays as it is.

**Acceptance test.** `node plans/v2-core-f/tests/step-571.mjs` (seconds). Syntax first: `node --check core/bag.js`.
