# Engine v2, card B: quests start at stage 0; the condition checker (steps 415-417)

Step 415 fixes `core/state.js` to the engine's quest rule (a quest switched on starts at stage 0). Steps 416-417 write `core/cond.js`, which answers every condition the story data uses; its cases are shared with the story compiler (plans/v2-core-b/assets/cond-vectors.json). Write only the file each step names.
