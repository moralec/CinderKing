# Step 262: the Start menu over the map

Feature: **start menu** (a new file, about 30 lines)

**The change** (card CK-77, mock-up `docs/designs/menus/start-menu-suggested-v2.png`). Today the list stands beside a big page at the
left (the character sheet, the bag, the quest, the zone grid) with the status bar below: three boxes for one choice. From this step,
while the cursor is in the list:

- the **list** is a narrow box at the right: `panel(g, 172, 4, 80, 112)` (the list text stays at 180, 12);
- **nothing is drawn at its left**: the map stays in view (no page text, no face, no item icons, no zone grid);
- the **bottom box** `panel(g, 4, 146, 248, 42)` takes the status bar's place, with the line of the entry under the cursor at 12, 154
  (word wrap 232 px), word for word:

| entry | line |
|---|---|
| Party | `Your character sheet.` |
| Gear | `Your equipment: armor, shield, weapons, rings.` |
| Items | `Your pack: potions, scrolls and other things you carry.` |
| Quest | `Your quest journal.` |
| Map | `'A map of ' + DB.world.meta.land + ', as far as you have travelled.'` (Aldermoor) |
| Save | `Make camp and record your journey.` |
| Exit | `Close your pack and go on.` |

- the **status bar is not drawn** while the list is up; it is back when the menu closes and while the Items or Gear page is open (they
  hide `Menu.box`).

**Files.** `js/menulook.js` (new), `index.html` (its tag just before the tag of `js/title.js`, after `js/startmenu.js`).

**Do.** `js/menulook.js`:

```
const MenuLook = {
  LINES: { Party: 'Your character sheet.', ..., Map: () => 'A map of ' + DB.world.meta.land + ', as far as you have travelled.', ... },
  line() { const l = MenuLook.LINES[MENU_OPTS[Menu.i]]; return typeof l === 'function' ? l() : (l || ''); }
};
UI_BUILD.push(ui => {
  const g = Menu.box.list[0];
  g.clear();                              // the old two panels go
  panel(g, 172, 4, 80, 112);              // the list
  panel(g, 4, 146, 248, 42);              // the bottom box
  MenuLook.text = txt(ui, 12, 154, '').setWordWrapWidth(232);
  Menu.box.add(MenuLook.text);
});
wrap(Menu, 'draw', old => () => {
  old();
  Menu.body.setVisible(false);
  Menu.face.setVisible(false);
  if (Menu.icons) for (const s of Menu.icons) s.setVisible(false);
  if (Menu.grid) Menu.grid.setVisible(false);
  if (MenuLook.text) MenuLook.text.setText(MenuLook.line());
});
wrap(Hud, 'on', old => () => old() && !Menu.box.visible);
```

(the seven lines of `LINES` as in the table, word for word).

**Contract.** At every entry: the list inside 172..252, 4..116; no other text above row 140; the left of the screen is the map (no
cream box, no zone grid, no face); the bottom box's only text is the entry's line, inside 8..248, 148..186; no "gp", no "START: menu";
no texts over each other or off the screen. A on Items opens the Items list as before; B, B: the map and its status bar.

**Traps.**
1. Draw the bottom box into `Menu.box.list[0]` and add its text to `Menu.box`: then it shows and hides with the menu (the Items and
   Gear pages hide `Menu.box`), and `Hud.on` can ask `Menu.box.visible`.
2. Do not change `Menu.text()` or any `Pages.*`: step 263 shows those pages on A.
3. Do not touch js/mapview.js: hide `Menu.grid` after `old()` in the wrap.

**Acceptance test.** `node plans/ck77-start-menu/tests/chunk-262.mjs` (about 5 min): for each of the seven entries the list, the empty
left, the bottom box's words and box, no status bar, a clean layout; the Items page; the map again; then the suite's `ui.menu.pages`,
`ui.items.list`, `ui.status.values` (must pass), `ui.layout.quest`, `ui.items.hint`, `ui.status.zone`, `ui.title.new` and the core.
