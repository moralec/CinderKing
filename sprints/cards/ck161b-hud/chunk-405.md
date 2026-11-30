# Step 405: js/partysheet.js: the character sheet with Rowan's portrait, even margins, the coin

Feature: **screen** (code)

**The change.** The author on the character sheet (27 Nov): "we need to improve the padding and replace his icon with his face, just like in conversations". Rowan's 64 x 64 portrait in a frame at the top left, even 14 px margins, longer XP and HP bars, the gold as a coin and a number, two columns that line up.

**Files.** `js/partysheet.js` only.

**Do.**

1. In `js/partysheet.js`, this:

```
  t.gold.setText(G.gold + ' gp');
```

   becomes

```
  t.gold.setText(String(Math.floor(G.gold)));
```

2. In `js/partysheet.js`, this:

```
  g.fillStyle(0xd8d8c8).fillRect(76, 38, 76, 8).fillStyle(0x8898a8).fillRect(76, 38, Math.round(76 * xpPart), 8);
  g.fillStyle(0xd8d8c8).fillRect(76, 50, 76, 8).fillStyle(hpPart <= 0.3 ? 0xc84830 : 0x58a048).fillRect(76, 50, Math.round(76 * hpPart), 8);
  g.lineStyle(1, 0x203020).strokeRect(76, 38, 76, 8).strokeRect(76, 50, 76, 8);
```

   becomes

```
  g.fillStyle(0xd0d4c4).fillRect(116, 49, 100, 6).fillStyle(0x58a0d8).fillRect(116, 49, Math.round(100 * xpPart), 6);
  g.fillStyle(0xd0d4c4).fillRect(116, 63, 100, 6).fillStyle(hpPart <= 0.3 ? 0xc84830 : 0x58a048).fillRect(116, 63, Math.round(100 * hpPart), 6);
  g.lineStyle(1, 0x203020).strokeRect(115.5, 48.5, 101, 7).strokeRect(115.5, 62.5, 101, 7);
  const cx = SCREEN.W - 24 - t.gold.width;
  g.fillStyle(0x8a5a10).fillCircle(cx, 34, 5).fillStyle(0xe8b830).fillCircle(cx, 34, 4).fillStyle(0xf8e070).fillRect(cx - 2, 31, 2, 3);
```

3. In `js/partysheet.js`, this:

```
  const look = 'rowan-' + Outfit.frame(), id = People.has(look) ? look : 'rowan';
  if (People.has(id)) t.face.setTexture(People.key(id), 1).setScale(1).setCrop(8, 4, 32, 32).setPosition(4, 8);
  else t.face.setTexture('dun', 88).setScale(2).setCrop().setPosition(12, 12);
```

   becomes

```
  if (uiScene().textures.exists('pt-rowan-calm')) t.face.setTexture('pt-rowan-calm').setScale(1).setCrop().setPosition(14, 14);
  else t.face.setTexture('dun', 88).setScale(2).setCrop().setPosition(14, 14);
```

4. In `js/partysheet.js`, this:

```
  g.lineStyle(1, 0x203020).lineBetween(12, 66, SCREEN.W - 12, 66).lineBetween(12, 148, SCREEN.W - 12, 148);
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
  t.foot = txt(ui, 12, 153, '', IC.soft).setLineSpacing(3).setWordWrapWidth(SCREEN.W - 24);
```

   becomes

```
  g.fillStyle(0x3a3430).fillRect(14, 14, 64, 64); g.lineStyle(1, 0x203020).strokeRect(13.5, 13.5, 65, 65);
  g.lineStyle(1, 0x203020).lineBetween(14, 90, SCREEN.W - 14, 90).lineBetween(14, SCREEN.PANEL, SCREEN.W - 14, SCREEN.PANEL);
  const bars = ui.add.graphics();
  const face = ui.add.sprite(14, 14, 'dun', 88).setOrigin(0, 0);
  const t = { bars, face };
  t.name = txt(ui, 92, 16, '');
  t.level = txt(ui, 92, 30, '');
  t.gold = txt(ui, SCREEN.W - 14, 30, '').setOrigin(1, 0);
  const xpL = txt(ui, 92, 48, 'XP'), hpL = txt(ui, 92, 62, 'HP');
  t.xp = txt(ui, 224, 48, '');
  t.hp = txt(ui, 224, 62, '');
  const heads = [txt(ui, 14, 100, 'ABILITY SCORES', IC.soft), txt(ui, 172, 100, 'ATTACK', IC.soft), txt(ui, 172, 148, 'DEFENSE', IC.soft)];
  t.rows = [];
  for (let j = 0; j < 6; j++) t.rows.push(txt(ui, 6, 116 + j * 12, ''));
  for (const y of [116, 128, 164, 176]) t.rows.push(txt(ui, 164, y, ''));
  t.foot = txt(ui, 14, SCREEN.PANEL + 9, '', IC.soft).setLineSpacing(3).setWordWrapWidth(SCREEN.W - 28);
```

**Contract.** Party shows Rowan's calm portrait whole (64 x 64) at 14, 14; the gold as a number with a coin (no "gp"); no text runs over another or off the screen.

**Acceptance test.** `node plans/ck161b-hud/tests/chunk-405.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/partysheet.js`.
