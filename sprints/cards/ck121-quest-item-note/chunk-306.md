# Step 306: what each quest thing is for (the data)

Feature: **item card** (a data edit)

**The change.** Each quest thing of `data/world.json` (the list `"quest_items"`) gets a field `"use_note"`: what Rowan means to do
with it, in his own voice (first person, plain). The three keys also get `"used_note"`: what the key did once used. This step writes
the data only; nothing reads it yet.

**Files.** `data/world.json`.

**Do.** On the line of each quest thing, after its `"desc"`, add `"use_note"` (and `"used_note"` where the table gives one), word for
word. Example, the last line of the list:

```
   {"id": "brass-key", "name": "Brass Key", "desc": "Your father's little brass key. It opens the old chest by your bed.", "use_note": "It should open Father's old chest by my bed.", "used_note": "It opened Father's chest. His gear is mine now."}
```

| id | use_note | used_note |
|---|---|---|
| `healing-draught` | Elder Maren's draught. I'll drink it when I'm hurt. |  |
| `crypt-key` | It should open the crypt gate in the Thornwood. | It opened the crypt gate, then crumbled to rust. |
| `gravecallers-bell` | The bell that woke the dead. Someone wise should see it. |  |
| `thornwood-charm` | Elder Maren's thanks. I'll keep it close. |  |
| `ashen-ledger` | Loremistress Quill wants to read this ledger. |  |
| `ashen-sigil` | The Loremistress should see this seal. |  |
| `moonstone-rubbing` | The Loremistress should read this rubbing. |  |
| `letter-of-passage` | The dwarves of Karn Doruhl should let me in with this. |  |
| `star-iron-ingot` | Only a dwarf smith could work this metal. |  |
| `unquenched-blade` | It must be quenched in winter's heart. |  |
| `heart-of-rime` | Brakka Ironvein can quench the blade in this. |  |
| `cinder-key` | It should open the Cindergate. | It opened the Cindergate. The way is clear. |
| `pale-note` | Who is V? Someone who knows old hands should see this. |  |
| `lighthouse-lens` | Old Corwin needs this back in his lamp. |  |
| `oldkings-circlet` | Sister Averil wants to bless this circlet. |  |
| `venom-sac` | Hakim Nour is waiting for this venom. |  |
| `canopic-jar` | Nessa Quickfingers will want to see this jar. |  |
| `mabels-reply` | Greta Fenn in Pinewatch should read this. |  |
| `torn-tally` | Corin Ashwalker should have this tally. |  |
| `edmunds-knife` | Someone on Greywether Moor may know this knife. |  |
| `widows-lamp` | Sister Averil should keep this lamp lit. |  |
| `bone-gull` | Nan Saltwhistle in Saltmere should have this gull. |  |
| `brass-key` | It should open Father's old chest by my bed. | It opened Father's chest. His gear is mine now. |

Change nothing else: keep every id, name and desc, the order of the list and the commas between its lines.

**Contract.** `data/world.json` is valid JSON; every quest thing has its `use_note` of the table; the Brass Key, the Crypt Key and the
Cinder Key have their `used_note`, no other thing has one.

**Acceptance test.** `node plans/ck121-quest-item-note/tests/chunk-306.mjs` (about 3 min). Check the JSON first:
`python3 -c "import json; json.load(open('data/world.json'))"`.
