# CK71A: the Prologue keeps Rowan in Brindlemere (card CK-71, first slice; light card)

The author, 25 Nov, playing CK58D: "We forgot to close the areas you can't access." In the Prologue Rowan must stay in Brindlemere.
Today the town's four exits (`MAPS.town.exits`: north 35,0; east 47,11; south 35,31; west 0,13, from `data/brindlemere.json`) lead
straight out to Larkspur Fields, Thornwood, Willowfen and the Wreckers' Coast. From this card each exit is **closed with a line you
can read**, in the D&D voice (card CK-83): walk into one and the dialogue box says, for the east road, "The Thornwood is dark under
its old trees. Orwyn wants you home by dusk."; Rowan stays where he is and turns back toward the town. When Chapter 1 begins the
roads open, with one line: "The roads out of Brindlemere lie open to you now."

**What marks the Prologue in this build.** The story's own end of the Prologue (the night and the bell, story/CHAPTERS.md) is not in
the game yet. What the build has is the first main quest, chapter 1 "The Restless Crypt": its stage `G.quest.stage` is 0 until Elder
Maren gives her quest (the Quest page already says "Ch 1: The Restless Crypt"). So **"chapter-1" is reached when chapter 1's main
quest has begun (its stage is past 0)**, or when the flag `chapter-1` is in `G.quest.flags` (a later card, the night and the bell, can
set it). Which exits are closed until which flag lives in data (`data/world.json` "closed"), so later chapters add entries and no code.

**Needs CK58D** (this run starts from its build). Card CK-71 stays open for the later slices (roads blocked by things in the world).
Light card: no gate chunk; the step's test plus the fast slice decide.

| step | what the player gets | kind of step |
|---|---|---|
| 300 | the data: Brindlemere's four exits closed until "chapter-1", a line for each, the line when they open | a **data** edit |
| 301 | `Closed.reached(flag)`: has the story reached a flag | **new file** (about 12 lines) |
| 302 | `Closed.at(map, x, y)`: the closed exit on a tile, or null | a code change of one file |
| 303 | walking into a closed exit: its line in the dialogue box, Rowan stays in town | a code change of one file |
| 304 | at a closed exit Rowan turns back toward the town | a code change of one file |
| 305 | when Chapter 1 begins (Elder Maren's quest): "The roads out of Brindlemere lie open to you now.", once; the roads lead out | a code change of one file |

## How a step is measured

**Done = the step's test exits 0**, `node plans/ck71a-prologue-exits/tests/chunk-NNN.mjs` in the game folder (3 to 8 min). The test runs
the step's own check (real keys where the player walks), then the suite's tests about the step and a short regression. A FAIL line
says what a player could not see or do. Syntax first: `timeout 20 node --check js/closed.js`. Never edit a test or the suite.

## Rules

- The rules of `plans/r4-fix4a/00-OVERVIEW.md` hold (`wrap`, `SETUP`, `UI_BUILD`, `G`, `DB`, `hook`, `say`). **Touch only the files
  your step names.** `js/closed.js` gets its tag **just before** the tag of `js/title.js` (title.js stays the last script tag).
- Do not touch `data/brindlemere.json`, `js/brindlemere.js`, `js/exits.js`, `js/lairgate.js`, `js/travel.js` or `Ctl.blocked`. A closed
  exit is still a tile you could walk to (the suite's `data.reachable` walks every exit): the exit is refused **in `Ctl.step`**, the way
  `js/lairgate.js` refuses a lair's gate, never by making the tile solid.
- `hook.actions.travel` (the game's own set-ups, the suite's `T.go`) is never refused: only a step onto the exit is.

## Names you will use

`DB.world.closed` = the list of step 300. `DB.world.quests.main` (each has `chapter` and `steps`), `Tales.stage(q)` (js/tales.js: the
stage of a quest; for chapter 1 it is `G.quest.stage`), `G.quest.flags` (a list of strings, saved with the game), `Quest.flag(id)`
(js/quest.js: adds the flag and returns true, or false when it was there already). `mapOf(zoneId)` (js/db.js: the map of a zone),
`MAPS[map].exits[side]` = `{ x, y }`. `DIRS[dir]` = `[dx, dy]`. `G.map`, `G.px`, `G.py`, `G.facing`, `G.busy`, `G.dialogueOpen`,
`G.scene.showFacing()`, `Modes.top()`. `say(pages)` shows pages in the dialogue box. `uiScene().advance()` turns a page or closes the box.
