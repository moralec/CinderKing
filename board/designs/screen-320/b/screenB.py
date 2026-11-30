# screenB.py - card CK-161B on a CK-161A build (320 x 240): the HUD (bars, coin, banner), the map fills the screen, the whole portrait in
# the talk box, the character sheet with Rowan's portrait, Rowan's own sprite in battle.  python3 screenB.py <build> [upto]
import re, sys, pathlib
HERE = pathlib.Path(__file__).parent
OPS = None   # gen161b.py sets a list here: the steps then record what they would do instead of doing it
B = J = None

def sub(f, old, new, count=1):
    if OPS is not None: OPS[-1].append(('sub', 'js/' + f, old, new, count)); return
    p = J / f; s = p.read_text()
    if old not in s: raise SystemExit(f'{f}: not found: {old[:80]}')
    p.write_text(s.replace(old, new, count))

STEPS = []
def step(fn): STEPS.append(fn); return fn

@step
def hud_bars():
    if OPS is not None: OPS[-1] += [('new', 'js/hud.js', (HERE / 'hud-1.js').read_text()), ('tag', 'hud')]; return
    (J / 'hud.js').write_text((HERE / 'hud-1.js').read_text())
    i = (B / 'index.html').read_text()
    (B / 'index.html').write_text(i.replace('<script src="js/title.js"></script>', '<script src="js/hud.js"></script>\n<script src="js/title.js"></script>', 1))
@step
def hud_right():
    if OPS is not None: OPS[-1].append(('append', 'js/hud.js', (HERE / 'hud-2.js').read_text())); return
    (J / 'hud.js').write_text((J / 'hud.js').read_text() + (HERE / 'hud-2.js').read_text())
@step
def full_map():
    if OPS is not None: OPS[-1].append(('append', 'js/hud.js', (HERE / 'hud-3.js').read_text()))
    else: (J / 'hud.js').write_text((J / 'hud.js').read_text() + (HERE / 'hud-3.js').read_text())
    sub('screen.js', 'MAP: 192, PANEL: 192', 'MAP: 240, PANEL: 192')
@step
def portrait():
    sub('talkbox.js', 'FACE: 48,', 'FACE: 64,')
    sub('talkbox.js', 'add(ui.add.image(FX - 8, y0 + 4, key).setOrigin(0, 0).setCrop(8, 2, F, F).setDepth(11))', 'add(ui.add.image(FX, y0 + 6, key).setOrigin(0, 0).setDepth(11))', 2)
@step
def party_sheet():
    sub('partysheet.js', "  t.gold.setText(G.gold + ' gp');", "  t.gold.setText(String(Math.floor(G.gold)));")
    sub('partysheet.js', """  g.fillStyle(0xd8d8c8).fillRect(76, 38, 76, 8).fillStyle(0x8898a8).fillRect(76, 38, Math.round(76 * xpPart), 8);
  g.fillStyle(0xd8d8c8).fillRect(76, 50, 76, 8).fillStyle(hpPart <= 0.3 ? 0xc84830 : 0x58a048).fillRect(76, 50, Math.round(76 * hpPart), 8);
  g.lineStyle(1, 0x203020).strokeRect(76, 38, 76, 8).strokeRect(76, 50, 76, 8);""",
"""  g.fillStyle(0xd0d4c4).fillRect(116, 49, 100, 6).fillStyle(0x58a0d8).fillRect(116, 49, Math.round(100 * xpPart), 6);
  g.fillStyle(0xd0d4c4).fillRect(116, 63, 100, 6).fillStyle(hpPart <= 0.3 ? 0xc84830 : 0x58a048).fillRect(116, 63, Math.round(100 * hpPart), 6);
  g.lineStyle(1, 0x203020).strokeRect(115.5, 48.5, 101, 7).strokeRect(115.5, 62.5, 101, 7);
  const cx = SCREEN.W - 24 - t.gold.width;
  g.fillStyle(0x8a5a10).fillCircle(cx, 34, 5).fillStyle(0xe8b830).fillCircle(cx, 34, 4).fillStyle(0xf8e070).fillRect(cx - 2, 31, 2, 3);""")
    sub('partysheet.js', """  const look = 'rowan-' + Outfit.frame(), id = People.has(look) ? look : 'rowan';
  if (People.has(id)) t.face.setTexture(People.key(id), 1).setScale(1).setCrop(8, 4, 32, 32).setPosition(4, 8);
  else t.face.setTexture('dun', 88).setScale(2).setCrop().setPosition(12, 12);""",
"""  if (uiScene().textures.exists('pt-rowan-calm')) t.face.setTexture('pt-rowan-calm').setScale(1).setCrop().setPosition(14, 14);
  else t.face.setTexture('dun', 88).setScale(2).setCrop().setPosition(14, 14);""")
    sub('partysheet.js', """  g.lineStyle(1, 0x203020).lineBetween(12, 66, SCREEN.W - 12, 66).lineBetween(12, 148, SCREEN.W - 12, 148);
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
  t.foot = txt(ui, 12, 153, '', IC.soft).setLineSpacing(3).setWordWrapWidth(SCREEN.W - 24);""",
"""  g.fillStyle(0x3a3430).fillRect(14, 14, 64, 64); g.lineStyle(1, 0x203020).strokeRect(13.5, 13.5, 65, 65);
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
  t.foot = txt(ui, 14, SCREEN.PANEL + 9, '', IC.soft).setLineSpacing(3).setWordWrapWidth(SCREEN.W - 28);""")
@step
def battle_rowan():
    sub('outfit.js', "    for (let s of [G.scene && G.scene.player, typeof BattleView !== 'undefined' && BattleView.me]) {",
        "    for (let s of [G.scene && G.scene.player]) {")
    sub('outfit.js', "SETUP.push(function outfit()",
        "// card CK-161B: in a battle Rowan is drawn from his own sheet (the one he walks with), facing the foe, twice the size\n"
        "Outfit.battle = function () {\n"
        "  const me = typeof BattleView !== 'undefined' && BattleView.me, look = 'rowan-' + Outfit.frame(), id = People.has(look) ? look : 'rowan'\n"
        "  if (!me || !me.active || !People.has(id)) return\n"
        "  if (me.texture.key !== People.key(id) || +me.frame.name !== People.stand('right')) me.setTexture(People.key(id), People.stand('right')).setScale(2)\n"
        "}\n"
        "SETUP.push(function outfitBattle() { window.game.events.on('poststep', Outfit.battle) })\n"
        "SETUP.push(function outfit()")

if __name__ == '__main__':
    B = pathlib.Path(sys.argv[1]); J = B / 'js'; UPTO = int(sys.argv[2]) if len(sys.argv) > 2 else 99
    for fn in STEPS[:UPTO]: fn()
    print('ok', min(UPTO, len(STEPS)), 'steps')
