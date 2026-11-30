# Step 373: Orwyn's mission, word for word (the data)

Feature: **story** (a data edit)

**The change.** Scenes 1-3 of the approved Prologue script (story/PROLOGUE-SCRIPT.md): Orwyn's four opening lines, the find texts ("Orwyn's
oak shield, half in the reeds." ...), "That is all three.", the line the things say before Orwyn has spoken (`"before"`), a journal line for
each find (`"journal"`), his four lines when Rowan brings them back, and one line for what Rowan receives (`"received"`): the Brass Key and
a Moonpetal Draught (a new quest item). The old `"wait"` line goes (Orwyn's talk replaces it, step 374).

**Files.** `data/world.json` only.

**Do.**
1. The quest `lost-things` is 7 lines (about line 336): from the line starting `   {"id": "lost-things"` to its line starting
   `    ], "reward"`. **Replace those 7 lines** by exactly these 7:

```
   {"id": "lost-things", "name": "Lost Things", "giver": "orwyn", "before": "Someone's things. Orwyn will know whose.", "found_all": "That is all three.", "steps": [
     {"type": "talk", "npc": "orwyn", "log": "Talk to Orwyn by the pond in Brindlemere.", "pages": ["Rowan, lad. Good, you're up.", "I had a bad night of it. The wind took my things clean across the village: my old oak shield, a moonpetal draught, and a little brass key.", "The key matters most. It was your father's. He left it with me, for the day you were ready.", "Fetch me all three, and we'll see if that day is today."]},
     {"type": "fetch", "thing": "oak-shield", "name": "Orwyn's oak shield", "zone": "brindlemere", "at": {"x": 17, "y": 11}, "sprite": "d:101", "log": "Find Orwyn's oak shield, south-east of the pond.", "pages": ["Orwyn's oak shield, half in the reeds."], "journal": "I found the shield."},
     {"type": "fetch", "thing": "moonpetal-potion", "name": "Orwyn's moonpetal draught", "zone": "brindlemere", "at": {"x": 16, "y": 3}, "sprite": "d:115", "log": "Find the moonpetal draught, north of the road.", "pages": ["A little bottle of moonpetal draught, glinting in the grass."], "journal": "I found the draught."},
     {"type": "fetch", "thing": "brass-key", "name": "A little brass key", "zone": "brindlemere", "at": {"x": 2, "y": 11}, "sprite": "t:117", "log": "Find the little brass key, west by the trees.", "pages": ["A little brass key, tangled in a magpie's nest. It is warm from the sun."], "journal": "I found the key."},
     {"type": "talk", "npc": "orwyn", "log": "Bring Orwyn's three things back to him by the pond.", "gives": ["brass-key", "moonpetal-draught"], "received": "Rowan received the Brass Key and a Moonpetal Draught.", "pages": ["All three. You're quicker than your father was at your age.", "Keep the draught. You'll need it more than I will. The shield's mine; it's seen enough.", "And the key. Your father's chest, by your bed. He told me: \"When Rowan can find his way round the village without falling in the pond, give it to him.\"", "Go on. Open it."]}
    ], "reward": {"xp": 25, "gold": 0, "items": []}}
```

2. The quest item `{"id": "brass-key", ...}` (about line 185) is the last of its list. Add a comma at the end of its line and, on a new line
   just after it, add:

```
   {"id": "moonpetal-draught", "name": "Moonpetal Draught", "desc": "A little bottle of Orwyn's moonpetal draught.", "use_note": "Orwyn's moonpetal draught. He says I'll need it more than he will."}
```

Word for word; keep the layout; change nothing else.

**Contract.** `lost-things` has `before`, `found_all` "That is all three.", no `wait`, the four Scene 1 lines, the three find texts with their
journal lines, the last step gives `brass-key` and `moonpetal-draught` with `received`; the item `moonpetal-draught` "Moonpetal Draught" exists.

**Acceptance test.** `node plans/ck148a-orwyn-v2/tests/chunk-373.mjs` (about 3 min). JSON first: `python3 -c "import json; json.load(open('data/world.json'))"`.
