# CK96A: one conversation box for everyone, with faces and Rowan's replies (card CK-96; light card)

The author approved the design on 26 Nov (board card CK-96): "Can we do B and put her little face in there?", then drawn portraits for
every character ("so its not just a cutout"), each sentence on its own row ("Its easy to get lost of what is a second line of a sentence,
and what is a new sentence"), the face square big enough for the whole face, and "Yes same everywhere" (every page, not only talks with
replies). The first use is Pella's greeting from the approved Prologue script (story/PROLOGUE-SCRIPT.md, Scene 0).

What the player gets: every page of the dialogue box is drawn in one box that grows up from the bottom of the view. A person with a
portrait shows it (48 x 48, the face of the 64 x 64 picture, at its own size) beside their name and words; a page with no person
(narration, Rowan's thoughts) has neither. Each sentence starts a row; a long sentence goes on in indented rows. When Rowan can answer,
his replies sit under a thin rule with a small arrow: up/down move it, A picks, B picks the last (the way to leave). Pella talks this way.

| step | what the player gets | kind of step |
|---|---|---|
| 365 | the 15 approved portraits (Rowan, Orwyn, Maren, Mabel, Pella; calm/happy/worried) in the game, listed in data | **pictures** copied + one data line |
| 366 | Pella's conversation in the data (her greeting, three replies, their answers) | a **data** edit (`data/world.json`, one line) |
| 367 | `Talk.rows` (a sentence a row, wrapped rows indented), `Talk.who` (who speaks a page) | **new file** `js/talkbox.js` |
| 368 | the portraits load; `Talk.face(npc, mood)` | a block added to `js/talkbox.js` |
| 369 | every page drawn in the conversation box | a block added to `js/talkbox.js` |
| 370 | long pages no longer cut for the old box (only in battle and on the ending) | one line of **code** (`js/ending.js`) |
| 371 | Rowan's replies with a cursor (`Talk.ask`) | a block added to `js/talkbox.js` |
| 372 | Pella's conversation played with the keys (`Talk.tree`) | a block added to `js/talkbox.js` |

**Needs CK71B** (this run starts from its build: in the Prologue Pella's rats wait, so A on her reaches her conversation). Light card: no
gate chunk; the steps' tests and the fast slice decide. The suite's set-up `T.shut()` leaves replies with B (suite edit made with this card).

## How a step is measured

**Done = the step's test exits 0**, `node plans/ck96a-talk-box/tests/chunk-NNN.mjs` in the game folder (3 to 8 min). The test plays a new
game with the keys and reads what the conversation box shows, then runs the suite's tests about the step. A FAIL line says what a player
could not see or do. Syntax first: `timeout 20 node --check js/talkbox.js`. Never edit a test or the suite.

## Rules

- The rules of `plans/r4-fix4a/00-OVERVIEW.md` hold (`wrap`, `SETUP`, `UI_BUILD`, `G`, `DB`, `say`). **Touch only the files your step
  names.** `js/talkbox.js` gets its tag **just before** the tag of `js/title.js` (title.js stays the last script tag).
- Steps 368, 369, 371 and 372 each **add their block at the end** of `js/talkbox.js`, exactly as given; change nothing above it.
- `data/world.json` and `data/portraits.json` keep their layout; edit only the lines named.

## Names you will use

`uiScene()` (the UI scene: `pages`, `page`, `box`, `msg`, `tri`, `showPage()`, `closeDialogue()`), `say(pages)`, `FONT`, `DB.world.npcs`,
`Ctl.step(dir)`, `Ctl.pressA()`, `Ctl.pressB()`, `Modes.tick()` (js/modes.js: true at most every 170 ms), `inBattle()`, `G.ending`,
`TALK` and `FolkLines.talk(npc)`, `FolkLines.wait(npc)` (js/folklines.js), `BootScene`.
