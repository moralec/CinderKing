# CK81: the Save page (card CK-81, Save page deep dive; light card)

The author approved the save of FireRed/LeafGreen (mock-up `docs/designs/menus/save-suggested-v1.png` in ~/Work/localAI): A on Save
shows, in a box over the map, what will be recorded (the place; Rowan's level, the chapter, the quests done, the time played) and asks
in the bottom box "Record your journey here?" (A: yes / B: no); then "Your journey is recorded." One Save entry on the Start menu;
loading is Continue on the title (CK-77). The status bar is not drawn while the page shows.

**Needs CK77** (the seven entries and the bottom box of the Start menu): this run starts from the build CK77 landed.

| step | what the player gets | kind of step |
|---|---|---|
| 270 | the game counts the time played; a save keeps it, Continue brings it back | **new file** (about 15 lines) |
| 271 | the Save page: the box of what is recorded, the question, A records, B goes back | **new file** (about 60 lines) |

## How a step is measured

**Done = the step's test exits 0**, `node plans/ck81-save-page/tests/chunk-NNN.mjs` in the game folder (3 to 5 min). The test runs
the step's own check (what is drawn on the 256 x 192 screen, with the real keys), then the suite's tests of the step and a short
regression. A FAIL line says what a player could not see or do. Syntax first: `timeout 20 node --check js/<file>.js`. Never edit a
test or the suite.

## Rules

- The rules of `plans/r4-fix4a/00-OVERVIEW.md` hold (`wrap`, `UI_BUILD`, `G`, `DB`, `hook`, `txt`, `panel`, `Modes`). **Touch only the
  files your step names.** A new file's tag goes **just before** the tag of `js/title.js` (title.js stays the last script tag):
  `playtime.js`, then `savepage.js`.
- **Never wrap or replace `ItemFacts.of`.** Do not touch `Save.doSave`, `Save.doLoad`, `Save.load` or `window.__game.actions.save`
  (the suite saves and loads through them); the Save page calls `Save.save()`.
- Words on screen are given word for word in the steps (the D&D voice, card CK-83).

## Names you will use

`Save` (js/save.js, saveversion.js): `save()` writes `localStorage['brindlemere']` (true when it did), `read()`, `load()` (it does
`Object.assign(G, save)`, so a field in the save comes back in `G`); `SaveVersion.raw()` = the save as an object. `Title.on` = the
title is up. `Hud.on()` = the status bar is drawn; `Hud.place()` = the name of the place. `Tales` (js/tales.js): `all()` = every
quest, `status(q)` ('locked', 'available', 'active', 'done'), `stage(q)`; `DB.world.quests.main` = the eight main quests, each with
`chapter` (1..8). `Pages[entry].a` = what A does on a Start menu entry (js/menupages.js). `MENU_OPTS`, `Menu.open()`, `Menu.close()`,
`Menu.i`, `Menu.draw()`. `panel(g, x, y, w, h)`, `txt(ui, x, y, s, colour)` (8 px a letter).

Light card: no gate chunk; the step tests plus the fast slice decide; the game agent's verifier runs the full suite after it lands.
