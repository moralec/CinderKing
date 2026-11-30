# Step 380: the counter in words

Feature: **story** (one line)

**The change.** After a find the game says "2 more to find."; the script says "Two more to find." / "One more to find.".

**File.** `js/fetchgroup.js` only.

**Do.** Replace the line

```
    pages.push(left + ' more to find.');
```

by

```
    pages.push((['', 'One', 'Two', 'Three', 'Four', 'Five'][left] || left) + ' more to find.');
```

**Contract.** The first thing found says "Two more to find.", the second "One more to find.", the third the quest's "That is all three.".

**Acceptance test.** `node plans/ck148a-orwyn-v2/tests/chunk-380.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/fetchgroup.js`.
