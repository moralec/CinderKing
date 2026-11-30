# CK148A: Orwyn's lost things v2, Scenes 1-3 of the approved Prologue script (card CK-148; light card)

The author approved the Prologue script scene by scene on 26 Nov (story/PROLOGUE-SCRIPT.md, board card CK-145; Scene 1 "that is awesome",
Scene 2 "perfect", Scene 3 "perfect sounds good"). Today (build CK96A) Orwyn's mission plays with the old lines: the things say "not yet",
the journal is written before he speaks, nobody hints, Orwyn greets "Welcome to Brindlemere! I am Orwyn" during and after the mission, the
counter says "2 more to find.", and the key comes with "You got: Brass Key." and "0 gp". This card puts the script in, word for word.

| step | what the player gets | kind of step |
|---|---|---|
| 373 | Orwyn's lines, the find texts, "That is all three.", the things' line before he speaks, the journal lines, what Rowan receives; the Moonpetal Draught | **data** (`data/world.json`) |
| 374 | what Orwyn, Pella, Maren and Mabel say during and after the mission | **data** (`data/world.json`, four people) |
| 375 | the journal of the mission (empty until Orwyn speaks) | **data** (`data/journal.json`) |
| 376 | the story flags `active:<quest>` and `stage:<quest>:<a>-<b>` | two lines of **code** (`js/closed.js`) |
| 377 | a person's lines can follow any story flag (Maren's hint) | one line of **code** (`js/folklines.js`) |
| 378 | several talks per person; replies that show only at times (Pella's fourth reply) | **code** (`js/talkbox.js`) |
| 379 | a long page fits the screen (full width below the face) | a block of **code** (`js/talkbox.js`) |
| 380 | the counter in words ("Two more to find.") | one line of **code** (`js/fetchgroup.js`) |
| 381 | each find adds its line to the journal | two lines of **code** (`js/journal.js`) |
| 382 | "Rowan received the Brass Key and a Moonpetal Draught."; no "0 gp" | **code** (`js/questfinish.js`) |
| 383 | Orwyn talks through the talk list (his new talks); the things' line before he speaks | **code** (`js/treasures.js`) |

**Needs CK96A** (the conversation box; this run starts from its build). Not in this card: Old Hollis (card CK-68; Orwyn's dragon reply
waits for the flag `hollis-tale`, which Hollis's card sets), the chest and the note (CK-149). Light card: no gate chunk; the steps' tests and
the fast slice decide. Text: the approved script; the Moonpetal Draught's item text is Claude's (PROVENANCE.md).

## How a step is measured

**Done = the step's test exits 0**, `node plans/ck148a-orwyn-v2/tests/chunk-NNN.mjs` in the game folder (3 to 8 min). The test plays a new
game with the keys (set-ups through the hook move Orwyn's mission on) and reads what the box shows, then runs the suite's tests about the
step. A FAIL line says what a player could not see or do. Syntax first: `timeout 20 node --check js/<file>.js`; JSON first:
`python3 -c "import json; json.load(open('data/world.json'))"`. Never edit a test or the suite.

## Rules

- The rules of `plans/r4-fix4a/00-OVERVIEW.md` hold (`wrap`, `SETUP`, `UI_BUILD`, `G`, `DB`, `say`). **Touch only the file your step
  names**, and change only the lines it gives.
- `data/world.json` keeps its layout (one person a line; a quest is a header line, one line per step, a closing line). Replace exactly the
  lines named, with exactly the lines given.
- Steps 378 and 379 **add their block at the end** of `js/talkbox.js`.

## Names you will use

`Closed.reached(flag)` (js/closed.js), `Tales.all()`, `Tales.stage(q)`, `Tales.status(q)`, `FolkLines.lines(npc)`, `FolkLines.wait(npc)`,
`FolkLines.done(id)` (js/folklines.js), `Talk` (js/talkbox.js: `ask`, `tree`, `rows`, `draw`, `face`, `who`), `TALK` (the list of
talk handlers), `G.found[questId]` (the fetch steps found, in order), `Journal.text(q)` (js/journal.js), `Tales.finish(q, k, speaker)`
(js/questfinish.js), `Bag.add(name)`.
