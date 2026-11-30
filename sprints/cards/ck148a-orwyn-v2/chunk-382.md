# Step 382: what Rowan receives, in one line; no "0 gp"

Feature: **story** (one file)

**The change.** The script: "Rowan received the Brass Key and a Moonpetal Draught." (25 XP as today; no "0 gp" line). A step with
`"received"` says that line instead of one "You got: ..." per thing; the quest-complete line leaves out the gold when there is none.

**File.** `js/questfinish.js` only.

**Do.**
1. Replace the two lines

```
  // "You got: <name>." for each gift
  if (step.gives) {
```

by

```
  // "You got: <name>." for each gift, or the step's own line ("Rowan received ...")
  if (step.received) pages.push(step.received);
  else if (step.gives) {
```

2. Replace the line

```
    pages.push('Quest complete: ' + q.name + '. ' + (reward.xp || 0) + ' XP, ' + (reward.gold || 0) + ' gp.');
```

by

```
    pages.push('Quest complete: ' + q.name + '. ' + (reward.xp || 0) + ' XP' + (reward.gold ? ', ' + reward.gold + ' gp' : '') + '.');
```

**Contract.** Bringing the three things back: Orwyn's four lines, "Rowan received the Brass Key and a Moonpetal Draught.", "Quest complete:
Lost Things. 25 XP."; the bag holds the Brass Key and the Moonpetal Draught. Quests with gold still say "..., N gp.".

**Acceptance test.** `node plans/ck148a-orwyn-v2/tests/chunk-382.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/questfinish.js`.
