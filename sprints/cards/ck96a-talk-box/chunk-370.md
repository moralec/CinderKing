# Step 370: long pages are no longer cut for the old box

Feature: **talk** (one line)

**The change.** `js/ending.js` cuts every page to the old box (3 rows of 29 letters), so "Hmm... the Thornwood road. Brother Tobin's
graveyard is in there, and the old crypt. Not a place to wander on my own." loses its last sentence to a second page. The conversation
box (step 369) grows to fit a page, so the cut stays only where the old box is still used: in a battle and on the ending.

**Files.** `js/ending.js` only.

**Do.** In `cutPages(pages)`, **just before** the line `      return Fit.pages(cap, 29, 3);` add:

```
      if (!(typeof inBattle === 'function' && inBattle()) && !G.ending) return [cap];   // card CK-96: the conversation box grows to fit the page
```

**Contract.** Walking into the road east in the Prologue shows Rowan's thought on ONE page, all three sentences. Battle text is cut as before.

**Acceptance test.** `node plans/ck96a-talk-box/tests/chunk-370.mjs`. Syntax first: `timeout 20 node --check js/ending.js`.
