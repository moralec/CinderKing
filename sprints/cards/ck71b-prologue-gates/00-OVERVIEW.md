# CK71B: the Prologue's gates, as the script has them (card CK-71, second slice; light card)

The author approved the Prologue script scene by scene on 26 Nov (story/PROLOGUE-SCRIPT.md, board card CK-145). Scene 0, **Gates**:
"the only mission is Orwyn's. No fights (Rowan has no weapon). The map cannot be left." Today (build CK143) Elder Maren starts Chapter 1
in the first minute and Pella's "Rats in the Kettle" is open from the start, so the player has three missions before Orwyn has said a
word. The roads out say "Orwyn wants you home by dusk", and the script gives each road **Rowan's own thought** instead (a box with no
name; he stays). In the morning (Scene 7) only the road east opens; north, south and west stay closed.

What this card does:

| step | what the player gets | kind of step |
|---|---|---|
| 361 | the data: the four roads say Rowan's thoughts; east opens with Chapter 1, north/south/west later; Maren's and Pella's missions wait for the end of Orwyn's; Maren's two Scene 0 lines; Brakenridge is "Warden of the Greenway" | a **data** edit (`data/world.json`, five lines) |
| 362 | `Closed.reached("done:<quest>")`: true once that quest is done | one line of **code** (`js/closed.js`) |
| 363 | a mission that waits (its `until` not reached) cannot start: Pella says her own lines, not the rats | four lines of **code** (`js/closed.js`) |
| 364 | Elder Maren before the end of Orwyn's mission says her lines and gives no mission | one line of **code** (`js/elder.js`) |

**For now the missions wait for Orwyn's mission to be done** (`"until": "done:lost-things"`): the storm, the night and the morning are
not in the game yet, and the player must still be able to reach Chapter 1. The card of the morning (Scene 7) changes that `until` to the
morning's flag in the data, with no code. Light card: no gate chunk; the steps' tests and the fast slice decide. Starts from CK143.

## How a step is measured

**Done = the step's test exits 0**, `node plans/ck71b-prologue-gates/tests/chunk-NNN.mjs` in the game folder (3 to 6 min). The test plays
a new game with the keys and reads the screen, then runs the suite's tests about the step. A FAIL line says what a player could not see
or do. Syntax first: `timeout 20 node --check js/<file>.js`; JSON first: `python3 -c "import json; json.load(open('data/world.json'))"`.
Never edit a test or the suite.

## Rules

- The rules of `plans/r4-fix4a/00-OVERVIEW.md` hold (`wrap`, `SETUP`, `UI_BUILD`, `G`, `DB`, `say`). **Touch only the file your step
  names**, and change only the lines it gives.
- `data/world.json` keeps its layout: one person, one quest, one list per line. Edit the lines named, nothing else.

## Names you will use

`DB.world.closed` (the list of closed exits, card CK71A), `Closed.reached(flag)`, `Closed.at(map, x, y)` (js/closed.js), `Tales.all()`,
`Tales.stage(q)`, `Tales.status(q)` ('locked' | 'available' | 'active' | 'done'), `Tales.current(q)` (the step a person can do now, or
null), `Tales.isFirst(q)` (js/tales.js). `FolkLines.talk(npc)` (js/folklines.js: a person says their lines). `G.quest.stage` (Chapter 1's
stage), `G.quests[id]` (any other quest's stage), `G.quest.flags`.
