# CK59: the Party page, a character sheet (card CK-59, Party page deep dive; light card)

The author approved the character sheet of mock-up v4 (`docs/designs/party-sheet/party-sheet-suggested-v4.png` in ~/Work/localAI, 24 Nov:
"pretty perfect. Approved"; inspired by Exiled Kingdoms' sheet): one page over the whole screen, **every line the same size**, no big
armour picture. Rowan's picture, name and class, level and gold, XP and HP bars at the top; ABILITY SCORES with their modifiers on the
left; ATTACK (Attack, Damage) and DEFENSE (Armor Class, Speed) on the right. A on a line shows, in the box at the foot, what makes it, in
the rules' own words (card CK-83: "Armor Class 15: leather armor 11, Dexterity +2, shield +2."), **with the pictures of the gear behind
it** (the author: "show the picture once something is selected"). This run is **one card** and starts from the build of the run before.

| step | what the player gets | kind of step |
|---|---|---|
| 280 | A on Party opens the sheet over the whole screen; B goes back | **new file** (about 70 lines) |
| 281 | `PartySheet.why(key)`: the sentence that says what makes a line | **new file** (about 50 lines) |
| 282 | a cursor on the lines; the chosen line's sentence at the foot; B takes the cursor away, B again leaves | **new file** (about 20 lines) |
| 283 | the pictures of the gear behind the chosen line, beside its sentence | **new file** (about 25 lines) |

## How a step is measured

**Done = the step's test exits 0**, `node plans/ck59-party-page/tests/chunk-NNN.mjs` in the game folder (3 to 5 min). The test runs
the step's own check (what is drawn on the 256 x 192 screen, read with the real keys: the words, where they are, nothing over anything
else, nothing off the paper), then the suite's tests of the step and a short regression. A FAIL line says what a player could not see
or do. Syntax first: `timeout 20 node --check js/<file>.js`. Never edit a test or the suite.

## Rules

- The rules of `plans/r4-fix4a/00-OVERVIEW.md` hold (`wrap`, `UI_BUILD`, `G`, `DB`, `hook`, `txt`, `panel`, `Modes`). **Touch only the
  files your step names.** A new file's tag goes **just before** the tag of `js/title.js` (title.js stays the last script tag), in step
  order: `partysheet.js`, `partywhy.js`, `partypick.js`, `partypics.js`.
- **Never wrap or replace `ItemFacts.of`**, and do not touch the Items page (js/packpage.js, itemslist.js), the Gear page
  (js/gearpage.js) or the menu's own Party text (`Pages.Party`, js/partypage.js): the suite reads it on the menu.
- **Wrap a mode in place**: `Modes.list.find(m => m.name === 'party')`. Never `Modes.add` a second party mode.
- Words on screen are given word for word in the steps (the D&D voice, card CK-83: American "armor"); do not change them.
- Rowan's picture is the painted sheet the game already has (`People`, `Outfit.frame()`): no new art.

## Names you will use

`G.hero` (`name`, `cls`, `level`, `xp`, `hp`, `maxHp`, `ac`, `attack.bonus`, `attack.damage`, `equipment` = `{ weapon, armor, shield, ring,
... }` of item ids or null), `Hero.stats()` (the ability scores with worn magic, e.g. a belt of giant strength), `Hero.full(id)` (an item
with its base item's fields), `Hero.bonus(key)` (the sum of `effect[key]` of the worn gear), `mod(score)`, `Rules.xpNext(h)`,
`DB.rules.proficiency_bonus`, `DB.thing[id].name`, `Sprites.item(id)`, `Menu.picture(name)`, `People.has(id)`, `People.key(id)`,
`Outfit.frame()`, `Fit.rows(text, n)`, `IC.ink` / `IC.soft`, `Menu.box`, `Menu.draw`, `Menu.select`, `Menu.close`, `MENU_OPTS`, `Hud.on`,
`DIRS[d]` = `[dx, dy]`.

Light card: no gate chunk; the step's test plus the fast slice decide; the game agent's verifier runs the full suite after it lands.
