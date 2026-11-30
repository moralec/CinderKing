# Step 361: the Prologue's gates (the data)

Feature: **world** (a data edit)

**The change.** Five lines of `data/world.json` change. Nothing reads the new `until` fields yet (steps 362-364 do).

**Files.** `data/world.json` only.

**Do.**

1. **Replace the whole line** that starts with ` "closed": [` (about line 85) by this one line (mind the comma at its end):

```
 "closed": [{"zone": "brindlemere", "until": "chapter-1", "note": "the Prologue (card CK-71, script Scene 0): the Thornwood road east opens when Chapter 1 begins; Rowan's own thought, a box with no name", "exits": {"east": "Hmm... the Thornwood road. Brother Tobin's graveyard is in there, and the old crypt. Not a place to wander on my own."}}, {"zone": "brindlemere", "until": "chapter-2", "note": "the Prologue and Chapter 1 (card CK-71, script Scenes 0 and 7): the north, south and west roads stay closed, in Rowan's own thoughts", "exits": {"north": "The north road. Father took this way, two winters ago. Days of walking, and I've nothing packed.", "south": "Willowfen. Reeds, mud and midges... and worse, people say. No thank you.", "west": "The coast road. Wreckers out that way, Pella says. And I'd never be back before dark."}}],
```

2. On the line of the quest `{"id": "the-restless-crypt", ...` (about line 189), **just after** `"giver": "elder-maren", ` insert
   `"until": "done:lost-things", ` so it reads `... "giver": "elder-maren", "until": "done:lost-things", "summary": ...`.

3. On the line of the quest `{"id": "cellar-rats", ...` (about line 252), **just after** `"giver": "pella-thrushcombe", ` insert
   `"until": "done:lost-things", ` so it reads `... "giver": "pella-thrushcombe", "until": "done:lost-things", "wait": ...`.

4. On the line of the person `{"id": "elder-maren", ...` (about line 108), replace her `"lines": [...]` by:

```
"lines": ["Brindlemere has stood by its pond for three hundred years.", "Orwyn was looking for you, Rowan. Down by the water."]
```

5. On the line of the person `{"id": "sergeant-brakenridge", ...` (about line 126), replace `"title": "road warden"` by
   `"title": "Warden of the Greenway"`.

Word for word: the test compares every line. Change nothing else in the file.

**Contract.** `data/world.json` is valid JSON. `closed` has two entries for `brindlemere`: east until `chapter-1`; north, south and
west until `chapter-2`, with the lines above and no `opens`. The quests `the-restless-crypt` and `cellar-rats` have
`"until": "done:lost-things"`. Elder Maren's lines and Brakenridge's title are as above. The game starts as before.

**Acceptance test.** `node plans/ck71b-prologue-gates/tests/chunk-361.mjs` (about 3 min).
