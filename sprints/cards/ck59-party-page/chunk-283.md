# Step 283: the pictures of what makes it

Feature: **party sheet** (a new file, about 25 lines)

**The change** (mock-up v4: "the pictures appear in the details of the selected line"; the author: "show the picture once something is
selected"). With a line chosen, the foot shows the pictures of the gear behind it, at the left of the sentence: **Attack and Damage the
weapon in hand; Armor Class the armor and the shield** (the ones worn). One picture: scale 1.5, centre 26, 168, the sentence from x 44.
Two: scale 1.15, centres 22, 160 and 22, 179, the sentence from x 36. None (an ability, Speed, bare hands, no line chosen): the
sentence (or the hint) from x 12. The sentence wraps at `244 - x` px (3 rows at most: step 281 made them fit 25 letters).

**Files.** `js/partypics.js` (new), `index.html` (its tag just before the tag of `js/title.js`, after `js/partypick.js`).

**Do.** `js/partypics.js`, exactly this shape:

```
PartySheet.pics = function () {
  const k = PartySheet.KEYS[PartySheet.i], e = G.hero.equipment;
  if (k === 'attack' || k === 'damage') return [e.weapon].filter(Boolean);
  if (k === 'ac') return [e.armor, e.shield].filter(Boolean);
  return [];
};

wrap(PartySheet, 'draw', old => () => {
  old();
  const t = PartySheet.t;
  if (!t.pics) return;
  const ids = PartySheet.on && PartySheet.i >= 0 ? PartySheet.pics() : [];
  const one = ids.length === 1;
  t.pics.forEach((s, j) => {
    const id = ids[j];
    const p = id && (Sprites.item(id) || Menu.picture(DB.thing[id].name));
    if (!p) { s.setVisible(false); return; }
    s.setTexture(p.key, p.frame).setScale(one ? 1.5 : 1.15).setPosition(one ? 26 : 22, one ? 168 : 160 + j * 19).setVisible(true);
  });
  const x = ids.length === 0 ? 12 : one ? 44 : 36;
  t.foot.setPosition(x, 153).setWordWrapWidth(244 - x);
});

UI_BUILD.push(function (ui) {
  const t = PartySheet.t;
  t.pics = [ui.add.sprite(22, 160, 'dun', 0).setVisible(false), ui.add.sprite(22, 179, 'dun', 0).setVisible(false)];
  PartySheet.box.add(t.pics);
});
```

**Contract.** `PartySheet.pics()` = the ids behind the chosen line; two sprites `PartySheet.t.pics` in the sheet's box; with the rapier,
leather armor and shield: Attack and Damage show the rapier (1.5x at 26, 168; text at 44), Armor Class the leather armor and the shield
(1.15x at 22, 160 and 22, 179; text at 36); STR, Speed and no line: no picture, text at 12. Chain mail alone: one picture. Bare hands:
no picture for Attack.

**Traps.**
1. The picture of an item: `Sprites.item(id) || Menu.picture(DB.thing[id].name)` (as the Gear page does).
2. Add the sprites to `PartySheet.box` (`box.add`), so they hide with the sheet.
3. Move the foot's text (`setPosition`, `setWordWrapWidth`) every draw: back to 12 when no picture is shown.

**Acceptance test.** `node plans/ck59-party-page/tests/chunk-283.mjs` (about 3 min): the pictures and the text's place for each line
and gear, nothing overlapping; then the suite's `ui.menu.pages` (must pass), `ui.items.worn`, `ui.items.list` and the core.
