# CK80B: the quest journal, re-run of CK80 (card CK-80, Quest journal deep dive; light card)

The author chose the book page (variant B of `docs/designs/menus/quest-variants-v2.png` in ~/Work/localAI) **with text like Exiled
Kingdoms: no list of tasks, a short summary of where you are** (24 Nov), drawn as `docs/designs/menus/quest-suggested-v3.png`: a row
of faces across the top (who gave each quest), the chosen one framed in red; under it the quest's page in Rowan's own words (the journal
is the one place in first person). And the chapter in the journal (card CK-84, `chapters-suggested-v1.png`, third frame): on the
chapter's quest a dark band with the chapter's cover, its label and title, then "Where I am" and the page. Each step of every quest has
its page in the data (`data/journal.json`, 127 pages, prepared with this card). This run is **one card** and starts from the build of
the run before.

**Why a re-run (CK80B, 25 Nov).** CK80 was validated on the build CK58D; it ran on CK59, which has CK77's Start menu: the cursor on
Quest shows only the bottom box's line, and **A on Quest opens the menu's small page** (js/menupage.js, `MenuPage.on = 'Quest'`).
Step 290's last check read `QUESTS` with the cursor on Quest and no A, so it could never pass. CK80B: step 290 checks that A on Quest
still opens that page; step 291's plan and test say the journal's wrap of `Menu.select` (outermost, after js/menupage.js) returns
before `old()`, so the small page is not opened under the journal. The content is unchanged.

| step | what the player gets | kind of step |
|---|---|---|
| 290 | nothing on screen yet: the journal's pages, the chapter Rowan is in, the quests it shows | **new file** (about 40 lines) **+ a copy** of `data/journal.json` |
| 291 | A on Quest opens the journal over the whole screen: the band, the heading, the page; left and right change quest | **new file** (about 60 lines) |
| 292 | the row of faces, the chosen one framed in red, a quest done faded | **new file** (about 35 lines) |
| 293 | the chapter's painted cover in the band | **new file** (about 15 lines) |

## How a step is measured

**Done = the step's test exits 0**, `node plans/ck80b-quest-journal/tests/chunk-NNN.mjs` in the game folder (3 to 5 min). The test
runs the step's own check (what is drawn on the 256 x 192 screen, read with the real keys: the words, where they are, nothing over
anything else, nothing off the paper), then the suite's tests of the step and a short regression. A FAIL line says what a player could
not see or do. Syntax first: `timeout 20 node --check js/<file>.js`. Never edit a test or the suite.

## Rules

- The rules of `plans/r4-fix4a/00-OVERVIEW.md` hold (`wrap`, `UI_BUILD`, `G`, `DB`, `hook`, `txt`, `panel`, `Modes`). **Touch only the
  files your step names.** A new file's tag goes **just before** the tag of `js/title.js` (title.js stays the last script tag), in step
  order: `journal.js`, `journalpage.js`, `journalfaces.js`, `journalstrip.js`.
- **Never wrap or replace `ItemFacts.of`**; do not touch `Tales` (js/tales.js), the menu's own Quest text (js/pages.js: the suite's
  `ui.layout.quest` reads it on the menu), the Items or the Gear page.
- **Never edit `data/journal.json` by hand**: it is a copy (`cp plans/ck80b-quest-journal/assets/journal.json data/journal.json`). Its
  words are the author's voice rules (card CK-83) and are checked word for word.
- **Wrap a mode in place**: `Modes.list.find(m => m.name === 'journal')`. Never `Modes.add` a second journal mode.

## Names you will use

`Tales.all()` (main quests, then side quests, in the data's order), `Tales.stage(q)` (steps done), `Tales.status(q)` (`'available'`,
`'active'`, `'done'`, `'locked'`), `q.giver` (a person's id), `DB.world.npcs` (`sprite: { sheet, frame, tint }`), `People.has(id)`,
`People.key(id)` (a painted 48 x 48 sheet; frame 1 = standing, facing down), `Cover.get(id)` (`{ label, title, image }` of
data/covers.json; its picture is the texture `'cover-' + id`), `IC.ink` / `IC.soft`, `Menu.box`, `Menu.draw`, `Menu.select`,
`Menu.close`, `MENU_OPTS`, `Hud.on`, `DIRS[d]` = `[dx, dy]`, `BootScene.prototype.preload`.

Light card: no gate chunk; the step's test plus the fast slice decide; the game agent's verifier runs the full suite after it lands.
