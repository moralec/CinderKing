# Step 271: the Save page

Feature: **save** (a new file, about 60 lines)

**The change** (card CK-81, mock-up `docs/designs/menus/save-suggested-v1.png`). Today A on Save saves at once and a dialogue says
"Game saved.". From this step **A on Save closes the Start menu and opens the Save page** over the map (all positions on the 256 x 192
screen):

- **the box of what is recorded:** `panel(g, 4, 4, 152, 88)`; the place (`Hud.place()`) at 12, 12; a dark rule
  `g.fillStyle(0x203020).fillRect(12, 24, 136, 1)`; then four rows at y 32, 45, 58, 71: the label at x 12 in pale ink `'#788078'`,
  the value right-aligned to x 148 (`setOrigin(1, 0)`) in the dark ink:

| label | value |
|---|---|
| `ROWAN` | `'Level ' + G.hero.level` |
| `CHAPTER` | `Prologue` while the first main quest has not begun (`Tales.stage(main[0]) === 0`); else `'Chapter ' + q.chapter` of the first main quest not done (all done: the last quest's chapter) |
| `QUESTS` | the number of quests (`Tales.all()`) with status `'done'`, + `' done'` |
| `PLAYED` | `G.played` (step 270) as hours:minutes, `h + ':' + two-digit minutes` (2530 s = `0:42`) |

- **the bottom box:** `panel(g, 4, 146, 248, 42)`; at 12, 154 `Record your journey here?`; at 12, 170 `A: yes     B: no` (five
  spaces) in the pale ink;
- **the status bar is not drawn** while the page shows (`wrap(Hud, 'on', old => () => old() && !SavePage.on)`); the Start menu is closed.

The keys: **A** records (`Save.save()`, no dialogue): the bottom box says `Your journey is recorded.` (the `A: yes  B: no` row hidden),
the box of what is recorded stays; then A or B closes the page: back on the map. **B** on the question records nothing: the page
closes and the Start menu opens again with the cursor on Save. The arrows and START do nothing on the page.

**Files.** `js/savepage.js` (new), `index.html` (its tag just before the tag of `js/title.js`, after `js/playtime.js`).

**Do.** `js/savepage.js`: an object `SavePage = { on, done, chapter(), rows(), open(), close(), draw() }` (`rows()` returns the four
`[label, value]` pairs of the table; `open()` = `Menu.close(); on = true; done = false; draw()`); a `UI_BUILD` that makes the two
panels, the rule and the texts into one container at depth 15, hidden; `Pages.Save = { a: () => SavePage.open() }`; the `Hud.on`
wrap; and the mode:

```
Modes.add({ name: 'save', z: 60, on: () => SavePage.on,
  a() { if (SavePage.done) { SavePage.close(); return; } Save.save(); SavePage.done = true; SavePage.draw(); },
  b() { if (SavePage.done) { SavePage.close(); return; }
        SavePage.close(); Menu.open(); Menu.i = MENU_OPTS.indexOf('Save'); Menu.draw(); },
  start() {}
});
```

**Contract.** START, cursor on Save, A: the menu closed, no dialogue; `Brindlemere` at the top of the box with the rule under it;
`ROWAN ... Level 1`, `CHAPTER ... Prologue`, `QUESTS ... 0 done`, `PLAYED ... 0:42` (with `G.played` 2530), each label at the left
of its value, every value ending at x 148, all inside the box; the bottom box's two texts are exactly `Record your journey here?` and
`A: yes     B: no`; no "gp", no list rows; nothing over anything else or off the screen. B: nothing saved, the Start menu with
`>Save`. A, A: the save in localStorage (with `played`), the bottom box `Your journey is recorded.` only, no "Game saved." dialogue;
A: the map and its status bar. With the first main quest done `SavePage.chapter()` is `Chapter 2`; with it begun, `Chapter 1`.

**Traps.**
1. Call `Save.save()`, not `Save.doSave()` (that opens the "Game saved." dialogue).
2. `Pages.Save` is a new entry of the registry: js/menupages.js already sends A to `Pages[entry].a`. Do not wrap `Menu.select`.
3. The labels and values are separate texts (eight of them): a value is right-aligned with `setOrigin(1, 0)` at x 148.
4. Do not change js/menulook.js or the Start menu's line for Save ("Make camp and record your journey.").

**Acceptance test.** `node plans/ck81-save-page/tests/chunk-271.mjs` (about 5 min): the page, its rows and boxes, the pale labels, the
question, the arrows, B, A A, the recorded line, back to the map, the chapter; then the suite's `ui.menu.pages`, `ui.title.continue`,
`ui.status.values` (must pass), `ui.title.new`, `ui.layout.quest`, `ui.items.list` and the core.
