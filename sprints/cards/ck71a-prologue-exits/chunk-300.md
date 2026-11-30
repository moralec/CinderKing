# Step 300: the town's exits are closed in the Prologue (the data)

Feature: **world** (a data edit)

**The change.** `data/world.json` gets a new top-level list `"closed"`: which exits of which zone are closed, until which story flag,
the line each exit says, and the line said when they open. This step writes the data only; nothing reads it yet.

**Files.** `data/world.json`.

**Do.** Add this line to `data/world.json` as a top-level key, **just before the line `"sites": [`** (one line, as the other top-level
lists are; mind the comma at its end):

```
 "closed": [{"zone": "brindlemere", "until": "chapter-1", "note": "the Prologue: Rowan stays in Brindlemere until Chapter 1 begins (card CK-71); a later chapter adds its own entry", "exits": {"north": "Orwyn wants you home by dusk. The fields can wait.", "east": "The Thornwood is dark under its old trees. Orwyn wants you home by dusk.", "south": "Orwyn wants you home by dusk. The fens can wait.", "west": "The coast road can wait. Orwyn wants you home by dusk."}, "opens": "The roads out of Brindlemere lie open to you now."}],
```

Word for word: the test compares every line. Change nothing else in the file.

**Contract.** `data/world.json` is valid JSON; `closed[0]` is `{ zone: 'brindlemere', until: 'chapter-1', exits: { north, east, south,
west }, opens }` with the words above; the zone's neighbours (north, east, south, west) are exactly the sides it closes.

**Acceptance test.** `node plans/ck71a-prologue-exits/tests/chunk-300.mjs` (about 3 min). Check the JSON first:
`python3 -c "import json; json.load(open('data/world.json'))"`.
