# Step 381: each find adds a line to the journal

Feature: **story** (one file)

**The change.** While the things are being found, the journal page of the quest ends with the `"journal"` line of each thing found so far,
in the order found ("I found the draught. I found the shield.").

**File.** `js/journal.js` only.

**Do.** In `Journal.text`, replace its last line

```
  return pages[Math.min(Tales.stage(q), pages.length - 1)];
```

by these two lines:

```
  const now = q.steps[Tales.stage(q)], found = now && now.type === 'fetch' ? ((G.found && G.found[q.id]) || []).filter(k => q.steps[k].journal) : [];   // while the things are being found
  return [pages[Math.min(Tales.stage(q), pages.length - 1)], ...found.map(k => q.steps[k].journal)].join(' ');
```

**Contract.** After Orwyn's first talk the journal reads the Scene 1 page; after finding the draught then the shield it adds "I found the
draught. I found the shield."; once all three are found it reads "I have all three of Orwyn's things. He is waiting by the pond.".

**Acceptance test.** `node plans/ck148a-orwyn-v2/tests/chunk-381.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/journal.js`.
