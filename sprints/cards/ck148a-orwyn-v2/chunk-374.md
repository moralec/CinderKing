# Step 374: what Orwyn, Pella, Maren and Mabel say during and after the mission (the data)

Feature: **story** (a data edit)

**The change.** The script's lines that change with the mission. A person's `"talk"` may now be a **list**: the first whose `"when"` is
reached is used (no `"when"`: the usual one); a reply may have its own `"when"`. A person's `"after"` entries may use `"when"` instead of
`"done"`. The flags: `done:<quest>`, `active:<quest>`, `stage:<quest>:<a>-<b>` (step 376 teaches them to the game).
- Orwyn: during the mission "How are you getting on, lad?" with his replies (where, father, Hollis's dragon once heard, keep looking);
  after it "Go on, lad. The chest won't open itself." (father, going).
- Pella: a fourth reply "Seen anything of Orwyn's?" (a hint while things are missing; "Found them all? ..." once all three are found);
  after the mission her greeting "A key? To what? ...".
- Elder Maren: her hint while things are missing; after the mission "Your father's key? Well. Well, well."
- Mabel Fenn: her hint while things are missing.

**Files.** `data/world.json` only.

**Do.** **Replace the whole line** of each of these four people (each person is one line) by the line given, keeping the comma at its end:

Orwyn (`   {"id": "orwyn", ...`):

```
   {"id": "orwyn", "name": "Orwyn", "zone": "brindlemere", "role": "lore", "title": "warden of the pond", "sprite": {"sheet": "dungeon", "frame": 84}, "lines": ["The pond is older than the village. They say a star fell into it once.", "Six roads leave Aldermoor's heart. All of them start at our gate."], "story": "Warden of Brindlemere's pond, which he swears is older than the village and hides a fallen star. Counts the six roads that leave the gate, and argues about the star with Elder Maren every winter.", "talk": [{"when": "done:lost-things", "greet": ["Go on, lad. The chest won't open itself."], "replies": [{"say": "Tell me about my father", "pages": ["He was the best tracker the Greenway had. Quiet man. Stubborn. Like you.", "He'll be back. You'll see.", "He packed that chest the night before he left. Wouldn't tell me what was in it."]}, {"say": "I'm going", "leave": true, "pages": []}]}, {"when": "active:lost-things", "greet": ["How are you getting on, lad?"], "replies": [{"say": "Any idea where they went?", "pages": ["If I knew that, I'd have fetched them myself.", "The wind went every which way last night. Try the edges of the village, where things fetch up."]}, {"say": "Tell me about my father", "pages": ["He was the best tracker the Greenway had. Quiet man. Stubborn. Like you.", "He'll be back. You'll see."]}, {"say": "Hollis told me about the dragon", "when": "hollis-tale", "pages": ["Hollis and his dragon. Every child in Brindlemere's had that one.", "I'll tell you a thing he gets wrong, though. Sir Cador? My grandmother always said the champion was a woman. And that she came through here once, on her way south.", "Don't tell Hollis I said so. He'd never forgive me."]}, {"say": "I'll keep looking", "leave": true, "pages": ["Good lad."]}]}]},
```

Pella (`   {"id": "pella-thrushcombe", ...`):

```
   {"id": "pella-thrushcombe", "name": "Pella Thrushcombe", "zone": "brindlemere", "role": "side", "title": "innkeeper of the Brass Kettle", "short": "Pella", "talk": [{"when": "done:lost-things", "greet": ["A key? To what? ...Go on, then, don't keep a girl guessing."], "replies": [{"say": "What's that noise downstairs?", "mood": "worried", "pages": ["Rats. Big ones, by the sound of it. Don't you go down there; I'll deal with it."]}, {"say": "Anything to eat?", "mood": "happy", "pages": ["Bread and a heel of cheese. On the house... this once.", {"text": "You eat at the bar. It's good."}]}, {"say": "See you, Pella", "leave": true, "pages": ["Orwyn was in early, grumbling about the wind. He'll want you."]}]}, {"greet": ["Morning, Rowan. Up early, for once."], "replies": [{"say": "What's that noise downstairs?", "mood": "worried", "pages": ["Rats. Big ones, by the sound of it. Don't you go down there; I'll deal with it."]}, {"say": "Anything to eat?", "mood": "happy", "pages": ["Bread and a heel of cheese. On the house... this once.", {"text": "You eat at the bar. It's good."}]}, {"say": "Seen anything of Orwyn's?", "when": "stage:lost-things:1-3", "pages": ["A little bottle? There was something glinting in the grass across the road this morning. North side."]}, {"say": "Seen anything of Orwyn's?", "when": "stage:lost-things:4", "pages": ["Found them all? Go on then, he's waiting."]}, {"say": "See you, Pella", "leave": true, "pages": ["Orwyn was in early, grumbling about the wind. He'll want you."]}]}], "sprite": {"sheet": "dungeon", "frame": 99}, "rest": {"fee": 5, "line": "A bed and a bowl of broth, 5 gp. Up you go."}, "lines": ["I keep the Brass Kettle. Pay no mind to the noise from the cellar.", "Mabel Fenn sells me lamp oil. She says I burn too much of it.", "Travellers say the heath road is thick with Redcaps this year."], "at": {"site": "brass-kettle", "spot": "bar"}, "then": {"quest": "cellar-rats", "at": {"site": "brass-kettle", "spot": "bar"}}, "story": "Runs the Brass Kettle in Brindlemere and is never far from her cellar door. Something eats her stores and nests in a crate she never bought, stamped with a ring of ash. Buys her rope and lamp oil from Mabel Fenn.", "after": [{"done": "the-cinder-king", "lines": ["Blue sky over the Kettle! I have hung the sign out again.", "Travellers every night. Mabel cannot keep rope on her shelf."]}, {"done": "cellar-rats", "lines": ["Back behind my own bar, thanks to you. That ham is avenged.", "I asked Mabel about the crate. She sells nothing stamped with ash."]}]},
```

Elder Maren (`   {"id": "elder-maren", ...`):

```
   {"id": "elder-maren", "name": "Elder Maren", "zone": "brindlemere", "role": "main", "title": "village elder", "sprite": {"sheet": "dungeon", "frame": 100}, "lines": ["Brindlemere has stood by its pond for three hundred years.", "Orwyn was looking for you, Rowan. Down by the water."], "story": "Elder of Brindlemere and its oldest voice; her grandmother saw the red wyrm cross the sky. She taught Ilsabet Quill her letters by the pond, and trusts Brother Tobin with the village dead.", "after": [{"when": "done:lost-things", "lines": ["Your father's key? Well. Well, well."]}, {"when": "stage:lost-things:1-3", "lines": ["Brindlemere has stood by its pond for three hundred years.", "Something big and round went rolling past my door in the night. Down towards the water, I think."]}]},
```

Mabel Fenn (`   {"id": "mabel-fenn", ...`):

```
   {"id": "mabel-fenn", "name": "Mabel Fenn", "zone": "brindlemere", "role": "merchant", "title": "general store", "sprite": {"sheet": "dungeon", "frame": 85}, "lines": ["Fenn's Store. Rope, rations, a blade if you must. Coin first, dear.", "My sister Greta hunts in Pinewatch. Tell her to write.", "I sell Pella at the Kettle more lamp oil than the rest of the village."], "stock": ["dagger", "club", "quarterstaff", "shortbow", "leather-armor", "shield", "rope-hempen-50-feet", "torch", "rations-1-day", "potion-of-healing"], "at": {"site": "fenn-store", "spot": "counter"}, "story": "Keeps Fenn's Store in Brindlemere, as her father did, and counts every copper since the ash emptied the roads. Raised her younger sister Greta, who ran off to hunt in Pinewatch and never writes. Sells Pella her rope and lamp oil.", "after": [{"when": "stage:lost-things:1-3", "lines": ["A key, you say? Magpies love a key, dear. Try the trees on the west side."]}, {"done": "a-letter-for-mabel", "lines": ["Fenn's Store. Coin first, dear, even from Greta's friends.", "Did Greta read my letter? Both sides? She never reads the back."]}, {"done": "the-cinder-king", "lines": ["Fenn's Store, and busy for once. Coin first, dear.", "The roads are full again. I have run out of rope twice."]}, {"done": "cellar-rats", "lines": ["Fenn's Store. Rope, rations, a blade if you must. Coin first, dear.", "Pella asked if that crate stamped with ash came from me. It did not.", "My sister Greta hunts in Pinewatch. Tell her to write."]}]},
```

**Contract.** The four lines are as above, word for word; nothing else in the file changes.

**Acceptance test.** `node plans/ck148a-orwyn-v2/tests/chunk-374.mjs` (about 3 min). JSON first: `python3 -c "import json; json.load(open('data/world.json'))"`.
