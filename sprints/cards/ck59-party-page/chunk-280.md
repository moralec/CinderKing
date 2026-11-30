# Step 280: the Party sheet over the whole screen

Feature: **party sheet** (a new file, about 70 lines)

**The change** (card CK-59, mock-up v4, the author: "pretty perfect. Approved"; "get rid of the big armor: why is armor bigger and other
things smaller?"). Today A on Party only marks the entry; the Party page is a few bare numbers in the menu's box. From this step **A on
Party opens Rowan's character sheet over the whole screen**, every line the same size (the game's 8 px font):

| where (x, y) | what is drawn |
|---|---|
| 12..44, 12..44 | Rowan's picture: the head and shoulders of his painted sheet (`ppl-rowan-<Outfit.frame()>`, frame 1, cropped 8, 4, 32, 32) |
| 52, 12 | `Rowan, Ranger` (`name + ', ' + cls`) |
| 52, 24 and ending at x 212 | `Level 1`, and the gold `15 gp` (right-aligned: origin 1, 0 at 212) |
| 52, 38 / 76..152 / 160, 38 | `XP`, a bar (grey 0xd8d8c8, filled 0x8898a8), `0/300` |
| 52, 50 / 76..152 / 160, 50 | `HP`, a bar (filled green 0x58a048, red 0xc84830 at 30 % or less), `12/12` |
| rule at y 66 | |
| 12, 74 and 4, 86 + 10 a line | `ABILITY SCORES` (soft), then ` STR 16 +3` ... ` CHA 11 +0` |
| 132, 74 and 124, 86 / 96 | `ATTACK` (soft), ` Attack +5`, ` Damage 1d8+3` |
| 132, 112 and 124, 124 / 134 | `DEFENSE` (soft), ` Armor Class 15`, ` Speed 30 ft` |
| rule at y 148; 12, 153 | the foot: `A: details    B: back` (soft) |

Each of the ten lines starts with a space: that is the place of the cursor `>` (`PartySheet.i`, -1 = none; step 282 moves it). B goes back
to the Start menu (the cursor on Party); START closes everything. No status bar and no menu are drawn under the sheet.

**Files.** `js/partysheet.js` (new), `index.html` (its tag just before the tag of `js/title.js`).

**Do.** `js/partysheet.js`, exactly this shape:

```
const PartySheet = { on: false, i: -1, box: null, t: {} };
PartySheet.KEYS = ['str', 'dex', 'con', 'int', 'wis', 'cha', 'attack', 'damage', 'ac', 'speed'];
PartySheet.speed = () => (DB.world.meta.start.hero && DB.world.meta.start.hero.speed) || 30;
PartySheet.sign = n => (n >= 0 ? '+' : '') + n;
PartySheet.row = function (k) {
  const h = G.hero, s = Hero.stats();
  if (k === 'attack') return 'Attack ' + PartySheet.sign(h.attack.bonus);
  if (k === 'damage') return 'Damage ' + h.attack.damage;
  if (k === 'ac') return 'Armor Class ' + h.ac;
  if (k === 'speed') return 'Speed ' + PartySheet.speed() + ' ft';
  return k.toUpperCase() + ' ' + String(s[k]).padStart(2) + ' ' + PartySheet.sign(mod(s[k]));
};
PartySheet.foot = () => 'A: details    B: back';

PartySheet.open = function () { PartySheet.on = true; PartySheet.i = -1; PartySheet.draw(); };
PartySheet.close = function () {
  PartySheet.on = false; PartySheet.i = -1; PartySheet.draw();
  if (G.menuOpen) Menu.draw();
};

PartySheet.draw = function () {
  if (!PartySheet.box) return;
  PartySheet.box.setVisible(PartySheet.on);
  if (!PartySheet.on) return;
  Menu.box.setVisible(false);
  const h = G.hero, t = PartySheet.t, g = t.bars;
  t.name.setText(h.name + ', ' + h.cls);
  t.level.setText('Level ' + h.level);
  t.gold.setText(G.gold + ' gp');
  const next = Rules.xpNext(h);
  t.xp.setText(h.xp + '/' + next);
  t.hp.setText(h.hp + '/' + h.maxHp);
  const xpPart = isFinite(next) && next > 0 ? Math.max(0, Math.min(1, h.xp / next)) : 1;
  const hpPart = Math.max(0, Math.min(1, h.hp / h.maxHp));
  g.clear();
  g.fillStyle(0xd8d8c8).fillRect(76, 38, 76, 8).fillStyle(0x8898a8).fillRect(76, 38, Math.round(76 * xpPart), 8);
  g.fillStyle(0xd8d8c8).fillRect(76, 50, 76, 8).fillStyle(hpPart <= 0.3 ? 0xc84830 : 0x58a048).fillRect(76, 50, Math.round(76 * hpPart), 8);
  g.lineStyle(1, 0x203020).strokeRect(76, 38, 76, 8).strokeRect(76, 50, 76, 8);
  PartySheet.KEYS.forEach((k, j) => t.rows[j].setText((j === PartySheet.i ? '>' : ' ') + PartySheet.row(k)));
  t.foot.setText(PartySheet.foot()).setColor(PartySheet.i < 0 ? IC.soft : IC.ink);
  const look = 'rowan-' + Outfit.frame(), id = People.has(look) ? look : 'rowan';
  if (People.has(id)) t.face.setTexture(People.key(id), 1).setScale(1).setCrop(8, 4, 32, 32).setPosition(4, 8);
  else t.face.setTexture('dun', 88).setScale(2).setCrop().setPosition(12, 12);
};

UI_BUILD.push(function (ui) {
  const g = ui.add.graphics();
  g.fillStyle(0x203020).fillRect(0, 0, 256, 192);
  panel(g, 4, 4, 248, 184);
  g.lineStyle(1, 0x203020).lineBetween(12, 66, 244, 66).lineBetween(12, 148, 244, 148);
  const bars = ui.add.graphics();
  const face = ui.add.sprite(12, 12, 'dun', 88).setOrigin(0, 0).setScale(2);
  const t = { bars, face };
  t.name = txt(ui, 52, 12, '');
  t.level = txt(ui, 52, 24, '');
  t.gold = txt(ui, 212, 24, '').setOrigin(1, 0);
  const xpL = txt(ui, 52, 38, 'XP'), hpL = txt(ui, 52, 50, 'HP');
  t.xp = txt(ui, 160, 38, '');
  t.hp = txt(ui, 160, 50, '');
  const heads = [txt(ui, 12, 74, 'ABILITY SCORES', IC.soft), txt(ui, 132, 74, 'ATTACK', IC.soft), txt(ui, 132, 112, 'DEFENSE', IC.soft)];
  t.rows = [];
  for (let j = 0; j < 6; j++) t.rows.push(txt(ui, 4, 86 + j * 10, ''));
  for (const y of [86, 96, 124, 134]) t.rows.push(txt(ui, 124, y, ''));
  t.foot = txt(ui, 12, 153, '', IC.soft).setLineSpacing(3).setWordWrapWidth(232);
  const box = ui.add.container(0, 0, [g, bars, face, t.name, t.level, t.gold, xpL, hpL, t.xp, t.hp, ...heads, ...t.rows, t.foot]);
  box.setDepth(12).setVisible(false);
  PartySheet.box = box;
  PartySheet.t = t;
});

Modes.add({ name: 'party', z: 90,
  on: () => PartySheet.on,
  dir: () => {},
  a: () => {},
  b: () => PartySheet.close(),
  start: () => { PartySheet.close(); Menu.close(); }
});

wrap(Menu, 'select', old => () => {
  if (Menu.focus < 0 && MENU_OPTS[Menu.i] === 'Party') { PartySheet.open(); return; }
  return old();
});
wrap(Menu, 'draw', old => () => { old(); PartySheet.draw(); });
wrap(Menu, 'close', old => () => { PartySheet.on = false; PartySheet.i = -1; return old(); });
wrap(Hud, 'on', old => () => old() && !PartySheet.on);
```

**Contract.** `PartySheet` = `{ on, i, box, t, KEYS, speed(), sign(n), row(k), foot(), open(), close(), draw() }`. `PartySheet.KEYS` =
`['str', 'dex', 'con', 'int', 'wis', 'cha', 'attack', 'damage', 'ac', 'speed']` (the order of `t.rows`); `PartySheet.row(k)` = the line
without its cursor (`STR 16 +3`, `Attack +5`, `Armor Class 15`, `Speed 30 ft`); `PartySheet.foot()` = the foot's text; `PartySheet.t.foot`
its text object; the mode `party` (z 90). A new game, empty-handed: `Attack +5`, `Damage 4`, `Armor Class 12`; with the rapier, leather
armor and shield: `Damage 1d8+3`, `Armor Class 15`. Level 4 with 1234 gp: `Level 4`, `1234 gp` ending at x 212, `2700/6500`.

**Traps.**
1. Every line is drawn by `txt` (8 px). No bigger number, no picture on the sheet but Rowan's (the author dropped the big armor picture).
2. `Hero.stats()`, not `G.hero.stats`: a worn belt of giant strength sets Strength.
3. `Menu.box.setVisible(false)` in `draw` (the menu's own `draw` shows it again, so wrap `Menu.draw` and draw the sheet after it).
4. The A of the menu: wrap `Menu.select` (this file is loaded last, so its wrap runs first) and open the sheet only when `Menu.focus < 0`
   and the entry is `Party`; every other entry goes to `old()`. Do not change `Pages.Party`: the suite reads the menu's Party text.
5. The painted picture is a 48 x 48 frame: with origin 0, 0 at 4, 8 and the crop 8, 4, 32, 32 it shows at 12..44 x 12..44. When there
   is no painted sheet, `dun` frame 88 at scale 2 at 12, 12.

**Acceptance test.** `node plans/ck59-party-page/tests/chunk-280.mjs` (about 4 min): the sheet empty-handed and armed at level 4 (every
word, its place, the bars, the picture, nothing overlapping or off the paper, no menu and no status bar under it), B, B, START, the Gear
page; then the suite's `ui.menu.pages`, `ui.items.worn` (must pass), `ui.status.values`, `ui.status.zone`, `ui.items.list` and the core.
