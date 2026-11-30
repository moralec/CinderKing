# Step 263: A opens the entry's page

Feature: **start menu** (a new file, about 35 lines)

**The change** (card CK-77: "each entry then opens its own page over the whole screen"). Since step 262 the cursor in the list shows
no page, so the character sheet, the quest journal and the zone map are not seen any more. From this step **A on Party, Quest or Map
opens that entry's page over the screen**: a box `panel(g, 4, 4, 248, 136)` with the page's text (`Menu.text()`, as the old left box
had it) at 12, 12; on Party the hero's face (sprite `dun` frame 88, scale 2) at 220, 28; on Map the zone grid (`Menu.grid`). The list
and its bottom box are not drawn under the page (the status bar shows below it, as under the Items page). The arrows do nothing on the
page; **B goes back to the list with the cursor on the same entry**; START closes the menu. Gear and Items keep their own pages; Save
and Exit do what they did.

**Files.** `js/menupage.js` (new), `index.html` (its tag just before the tag of `js/title.js`, after `js/menulook.js`).

**Do.** `js/menupage.js`:

```
const MenuPage = { on: null, ENTRIES: ['Party', 'Quest', 'Map'] };
UI_BUILD.push(ui => {
  const g = ui.add.graphics();
  panel(g, 4, 4, 248, 136);
  MenuPage.text = txt(ui, 12, 12, '');
  MenuPage.face = ui.add.sprite(220, 28, 'dun', 88).setScale(2);
  MenuPage.box = ui.add.container(0, 0, [g, MenuPage.text, MenuPage.face]).setDepth(8.5).setVisible(false);
});
wrap(Menu, 'select', old => () => {
  const o = MENU_OPTS[Menu.i];
  if (MenuPage.ENTRIES.includes(o)) { MenuPage.on = o; Menu.draw(); return; }
  return old();
});
wrap(Menu, 'close', old => () => { MenuPage.on = null; old(); });
wrap(Menu, 'draw', old => () => {
  old();
  const p = G.menuOpen ? MenuPage.on : null;
  if (!MenuPage.box) return;
  MenuPage.box.setVisible(!!p);
  if (!p) return;
  Menu.box.setVisible(false);
  MenuPage.text.setText(Menu.text());
  MenuPage.face.setVisible(p === 'Party');
  if (Menu.grid) Menu.grid.setVisible(p === 'Map');
});
Modes.add({ name: 'menupage', z: 45, on: () => G.menuOpen && !!MenuPage.on,
  a() {},
  b() { MenuPage.on = null; Menu.draw(); },
  start() { Menu.close(); }
});
```

**Contract.** A on Party: the page with `Rowan`, `AC ..`, `STR ..` and the face at the top right; A on Quest: `QUESTS` and the main
quest's line; A on Map: `MAP`, the zone grid, `N of 36 seen`. On each: no list rows, no bottom-box line, the text inside the panel, a
clean layout; Down and Up change nothing; B: the list, cursor on the same entry, the page gone (and the grid gone). START on a page
closes the menu; the next START opens the list on Party. A on Items opens the Items list; A on Exit closes the menu.

**Traps.**
1. **Depth 8.5**: over `Menu.box` (8) and under `Menu.grid` (9), so the zone grid is drawn on the Map page.
2. Wrap `Menu.select` (the outermost wrap: it is loaded last) and return before `old()` only for the three entries: Gear, Items, Save
   and Exit go to `old()` as before.
3. `Menu.text()` already gives each page's text (js/pack.js, pages.js, partypage.js): do not write new page texts here.
4. `Menu.close` clears the page, so START, the Items mode's `start` and every other way out leave no page behind.

**Acceptance test.** `node plans/ck77-start-menu/tests/chunk-263.mjs` (about 5 min): Party, Quest, Map on A (the page, the list gone,
the arrows, B back to the entry), START on a page, Items, Exit; then the suite's `ui.menu.pages`, `ui.items.list`, `ui.layout.quest`
(must pass), `ui.status.values`, `ui.items.hint`, `ui.title.new` and the core.
