# Step 375: the journal of Orwyn's mission (the data)

Feature: **story** (a data edit)

**The change.** The journal stays **empty** until Orwyn has spoken (the author: "the journal should stay empty"), then tells the mission in
Rowan's words from the script. The find lines are added by step 381.

**Files.** `data/journal.json` only.

**Do.** Replace the block `  "lost-things": [` ... `  ]` (8 lines, about line 211) by:

```
  "lost-things": [
   "",
   "The wind scattered three of Orwyn's things across the village: his oak shield, a moonpetal draught and a little brass key. The key was my father's.",
   "The wind scattered three of Orwyn's things across the village: his oak shield, a moonpetal draught and a little brass key. The key was my father's.",
   "The wind scattered three of Orwyn's things across the village: his oak shield, a moonpetal draught and a little brass key. The key was my father's.",
   "I have all three of Orwyn's things. He is waiting by the pond.",
   "The brass key opens my father's chest, the one by my bed. Orwyn says it is time."
  ]
```

**Contract.** `quests["lost-things"]` is the 6 pages above; nothing else changes.

**Acceptance test.** `node plans/ck148a-orwyn-v2/tests/chunk-375.mjs` (about 3 min). JSON first: `python3 -c "import json; json.load(open('data/journal.json'))"`.
