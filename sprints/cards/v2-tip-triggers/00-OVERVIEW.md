# Engine v2, card TP (queue round V2TP): moments for Rowan's tips (steps 860, 861)

The author, 28 Nov: "some of his own reflections as tips! like 'I should put this on' or 'I can finally hunt down some rabbits in the
tall grass'". Tips are Rowan's thoughts (with his face) on a trigger, once each (story/drafts/TIPS.md, wired by the story compiler).
The engine fires triggers on entering a map and wearing a thing; this card adds three moments: a fight won (`win`), a level gained
(`level`) and a fight ended with HP at half or less (`hurt`).

**Step 860** (model): `core/story.js` triggersFor accepts the three kinds. **Step 861** (model): `systems/walk.js` fires them after a
random fight.

**Checked 28 Nov** in a scratch copy of game-v2: both steps fail today and pass with a reference (then thrown away).
