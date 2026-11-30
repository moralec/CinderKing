# Step 401: js/hud.js: the HUD's first panel: HP as a bar, the level with an XP bar (top left)

Feature: **screen** (code)

**The change.** The author chose a map that fills the screen with a small HUD on top (27 Nov): "we need to put both the HP bars, and the level and experience as bars. Then gold can be a little gold coins icon with the number next to it". This step adds the first panel, top left, two rows each with a small pixel icon (author: "add a little location icon, change HP for a heart, and find something for experience"): a heart and the HP bar; a star, the level and the XP bar. The old status strip stays for now (step 404 removes it).

**Files.** `index.html`, `js/hud.js` only.

**Do.**

1. Create `js/hud.js` with exactly this:

```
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
```

2. In `index.html`, add `<script src="js/hud.js"></script>` on its own line **just before** the tag of `js/title.js` (title.js stays the last tag).

**Contract.** On the map a dark panel at the top left shows a heart and the HP bar (green; red at 30 % or less), and a star, the level as a number and a blue XP bar. It hides in a battle and on the title (`Hud.on()`).

**Acceptance test.** `node plans/ck161b-hud/tests/chunk-401.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/hud.js`.
