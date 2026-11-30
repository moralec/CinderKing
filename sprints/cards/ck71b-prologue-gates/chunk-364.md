# Step 364: Elder Maren waits for the end of Orwyn's mission

Feature: **world** (code)

**The change.** Elder Maren starts Chapter 1 (The Restless Crypt) in `js/actors.js`, not through `Tales.current`, so step 363 does not
hold her. In the Prologue she must say her own two lines ("Brindlemere has stood by its pond for three hundred years." / "Orwyn was
looking for you, Rowan. Down by the water.") and give nothing. Once Orwyn's mission is done she gives her mission as today.

**File.** `js/elder.js` only.

**Do.** In `js/elder.js`, inside `wrap(actor, 'talk', function(old) { return function() {`, add as the **first line** of the inner
function (before `var was = Tales.status(first);`):

```
      if (Closed.waits(first)) { FolkLines.talk(npc); return; }
```

Nothing else changes.

**Contract.** A new game: A on Elder Maren shows "Elder Maren: Brindlemere has stood by its pond for three hundred years." then "Elder
Maren: Orwyn was looking for you, Rowan. Down by the water."; `G.quest.stage` stays 0, no Healing Draught is given, the road east stays
closed. Once Orwyn's mission is done, A on her starts Chapter 1 (stage 1) as before.

**Acceptance test.** `node plans/ck71b-prologue-gates/tests/chunk-364.mjs`.
