// js/hud.js - card CK-161B: the HUD over the map (author, 27 Nov), two rows in two corners, each row with a small icon: top left a heart
// and the HP bar, a star with the level and the XP bar; top right a pin and the place's name, a coin and the gold. Shown when the status
// strip would be (Hud.on()).
const TopHud = { g: null, lv: null, gold: null, name: null };
// 7 x 7 pixel icons: X the colour, o the light, . nothing
TopHud.ICONS = {
  heart: ['.XX.XX.', 'XoXXXXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'],
  star: ['...X...', '...X...', 'XXXoXXX', '.XXXXX.', '..XXX..', '.XX.XX.', '.X...X.'],
  pin: ['..XXX..', '.XoXXX.', '.XX.XX.', '.XXXXX.', '..XXX..', '..XXX..', '...X...'],
  coin: ['..XXX..', '.XoXXX.', 'XoXXXXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..'],
};
TopHud.COLOURS = { heart: [0xd83838, 0xf8a0a0], star: [0x70b8e8, 0xe8f8ff], pin: [0xe0d0b0, 0xfff8e8], coin: [0xe8b830, 0xfff0a0] };
TopHud.icon = function (g, name, x, y) {
  const [c, o] = TopHud.COLOURS[name];
  TopHud.ICONS[name].forEach((row, j) => [...row].forEach((p, i) => { if (p !== '.') g.fillStyle(p === 'o' ? o : c).fillRect(x + i, y + j, 1, 1); }));
};
TopHud.xpPart = () => {
  const h = G.hero, lo = DB.rules.level_xp[h.level - 1] || 0, next = Rules.xpNext(h);
  return isFinite(next) && next > lo ? Math.max(0, Math.min(1, (h.xp - lo) / (next - lo))) : 1;
};
TopHud.draw = function () {
  const h = G.hero, g = TopHud.g, hp = Math.max(0, Math.min(1, h.hp / h.maxHp));
  g.clear();
  g.fillStyle(0x203020, 0.85).fillRoundedRect(4, 4, 112, 34, 3); g.lineStyle(1, 0x587058).strokeRoundedRect(4.5, 4.5, 111, 33, 3);
  TopHud.icon(g, 'heart', 9, 9);
  g.fillStyle(0x101810).fillRect(20, 10, 90, 6).fillStyle(hp <= 0.3 ? 0xc84830 : 0x58a048).fillRect(20, 10, Math.round(90 * hp), 6);
  TopHud.icon(g, 'star', 9, 23);
  TopHud.lv.setText(String(h.level));
  const bx = 20 + TopHud.lv.width + 5, bw = 110 - bx;
  g.fillStyle(0x101810).fillRect(bx, 25, bw, 4).fillStyle(0x58a0d8).fillRect(bx, 25, Math.max(1, Math.round(bw * TopHud.xpPart())), 4);
};

UI_BUILD.push(ui => {
  TopHud.g = ui.add.graphics().setDepth(5);
  TopHud.lv = txt(ui, 20, 22, '', '#f8f8e8').setDepth(5);
  let drawn = '';
  ui.events.on('update', () => {
    const on = Hud.on(), h = G.hero;
    for (const o of [TopHud.g, TopHud.lv]) o.setVisible(on);
    if (!on) return;
    const key = [h.hp, h.maxHp, h.level, h.xp].join('/');
    if (key !== drawn) { drawn = key; TopHud.draw(); }
  });
});
