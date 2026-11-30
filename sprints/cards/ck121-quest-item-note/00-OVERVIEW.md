# CK121: a quest thing's card says what it is for (card CK-121, Item card v2; light card)

The author, 25 Nov, playing CK58D: the Brass Key's item card says "ROWAN / No use from the bag. / Find the little brass key" and
"Quest things stay in the bag." The box under ROWAN is meant to say what a thing does for Rowan; for a quest thing it shows a generic
line and a stale quest step (he holds the key). From this card that box says **what to do with it, in Rowan's voice**, from a line in
the thing's data (`use_note`): the Brass Key "It should open Father's old chest by my bed."; once it has done its work, what it did
(`used_note`): "It opened Father's chest. His gear is mine now." "Quest things stay in the bag." goes. The box of every other thing
(gear, drinks, a rope) is unchanged.

The card is built by `ItemFacts.of` in `js/itemtable.js` (the branch "no slot (quest items, gear without slot)"). **Never wrap or
replace `ItemFacts.of`**: step 309 edits that one branch inside it.

**Needs CK58D** (this run starts from its build). Independent of CK71A (no shared file).
Light card: no gate chunk; the step's test plus the fast slice decide.

| step | what the player gets | kind of step |
|---|---|---|
| 306 | the words: a `use_note` for each quest thing, a `used_note` for the Brass Key, the Crypt Key and the Cinder Key | a **data** edit |
| 307 | `ItemNote.used(id)`: has the thing done its work | **new file** (about 12 lines) |
| 308 | `ItemNote.note(id)`: the line for the box | a code change of one file |
| 309 | the card: ROWAN, then the line in rows of 29; no "No use from the bag.", no quest step, no "Quest things stay in the bag." | a code change of one file |

## How a step is measured

**Done = the step's test exits 0**, `node plans/ck121-quest-item-note/tests/chunk-NNN.mjs` in the game folder (3 to 6 min). It runs the
step's own check (the Items page and the chest by the bed by keys), then the suite's tests of the Items page, the chests and a short
regression. Syntax first: `timeout 20 node --check js/itemnote.js` (and `js/itemtable.js` in step 309). Never edit a test or the suite.

## Rules

- The rules of `plans/r4-fix4a/00-OVERVIEW.md` hold. **Touch only the files your step names.** `js/itemnote.js` gets its tag **just
  before** the tag of `js/title.js` (title.js stays the last script tag; so after `js/itemtable.js`).
- Do not touch `ItemFacts.about`, `ItemCard`, `js/findcard.js`, `js/locks.js`, the shop's files. Never wrap or replace `ItemFacts.of`.

## Names you will use

`DB.world.quest_items` (a list of `{ id, name, desc, use_note, used_note }`), `DB.item[id]` (set for things of the SRD, not for quest
things), `Locks.list` (js/locks.js: the locked chests, each `{ key, k, ... }`), `G.opened` (the `k` of every chest opened),
`Tales.all()` (every quest, main and side), `Tales.stage(q)`, a quest's `steps` (a step that uses a thing has `needs: id`).
`Fit.rows(text, n)` (js/fit.js: the rows a text takes at n letters a row). In `ItemFacts.of`: `f` (`f.id`), `out.head`, `out.rows`
(3 strings), `out.sentence`, `out.money`, `out.keys`.
