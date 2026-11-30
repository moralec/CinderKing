# Step 261: the Start menu's seven entries

Feature: **start menu** (a new file, 3 lines)

**The change** (card CK-77). Today START lists nine entries: Party, Gear, Items, Quest, Map, Credits, Save, Load, Close. From this
step it lists **seven, in this order: Party, Gear, Items, Quest, Map, Save, Exit**. Credits is on the title (step 260); Load goes
(Continue on the title loads the save); Close is called **Exit** and still closes the menu.

**Files.** `js/startmenu.js` (new), `index.html` (its tag just before the tag of `js/title.js`).

**Do.** `js/startmenu.js`, exactly this:

```
// js/startmenu.js — step 261: the Start menu's seven entries (CK-77): Party, Gear, Items, Quest, Map, Save, Exit
for (const o of ['Credits', 'Load']) { const k = MENU_OPTS.indexOf(o); if (k >= 0) MENU_OPTS.splice(k, 1); }
MENU_OPTS[MENU_OPTS.indexOf('Close')] = 'Exit';
```

**Contract.** START: the list reads `>Party`, ` Gear`, ` Items`, ` Quest`, ` Map`, ` Save`, ` Exit`; `window.__game.menuOptions` is the
same seven. Down goes round the seven back to Party; Up from Party goes to Exit. A on Exit closes the menu: the hero is free on the
map, no dialogue. B still closes the menu.

**Traps.**
1. **Change `MENU_OPTS` in place** (`splice`, an index). Never `MENU_OPTS = [...]` (it is a `const`) and never a new array:
   `window.__game.menuOptions` is the same array object.
2. Do not add code for Exit: `Menu.select()` already closes the menu on any entry it has no page for.
3. Do not touch `Pages.Credits`, `Save.doLoad` or `actions.load`: the hook still uses them.

**Acceptance test.** `node plans/ck77-start-menu/tests/chunk-261.mjs` (about 4 min): the entries as drawn, the hook's list, the
cursor round the seven, Exit, B; then the suite's `ui.menu.pages`, `ui.title.new` (must pass), `ui.items.list`, `ui.layout.quest`,
`ui.title.continue` and the core.
