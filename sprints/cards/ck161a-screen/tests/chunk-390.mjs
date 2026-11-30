// step 390: js/partysheet.js: the character sheet reads SCREEN
import { run, file } from './lib.mjs';
const CHECKS = [{"file": "js/partysheet.js", "has": ["g.fillStyle(0x203020).fillRect(0, 0, SCREEN.W, SCREEN.H);", "panel(g, 4, 4, SCREEN.W - 8, SCREEN.H - 8);", "g.lineStyle(1, 0x203020).lineBetween(12, 66, SCREEN.W - 12, 66).lineBetween(12, 148, SCREEN.W - 12, 148);", "t.foot = txt(ui, 12, 153, '', IC.soft).setLineSpacing(3).setWordWrapWidth(SCREEN.W - 24);"], "not": ["g.fillStyle(0x203020).fillRect(0, 0, 256, 192);", "panel(g, 4, 4, 248, 184);", "g.lineStyle(1, 0x203020).lineBetween(12, 66, 244, 66).lineBetween(12, 148, 244, 148);", "t.foot = txt(ui, 12, 153, '', IC.soft).setLineSpacing(3).setWordWrapWidth(232);"]}, {"file": "js/partypics.js", "has": ["s.setTexture(p.key, p.frame).setScale(one ? 1.5 : 1.15).setPosition(one ? 26 : 22, one ? SCREEN.PANEL + 24 : SCREEN.PANEL + 16 + j * 19).setVisible(true);", "t.foot.setPosition(x, SCREEN.PANEL + 9).setWordWrapWidth(SCREEN.W - 12 - x);", "t.pics = [ui.add.sprite(22, SCREEN.PANEL + 16, 'dun', 0).setVisible(false), ui.add.sprite(22, SCREEN.PANEL + 35, 'dun', 0).setVisible(false)];"], "not": ["s.setTexture(p.key, p.frame).setScale(one ? 1.5 : 1.15).setPosition(one ? 26 : 22, one ? 168 : 160 + j * 19).setVisible(true);", "t.foot.setPosition(x, 153).setWordWrapWidth(244 - x);", "t.pics = [ui.add.sprite(22, 160, 'dun', 0).setVisible(false), ui.add.sprite(22, 179, 'dun', 0).setVisible(false)];"]}];
run(390, { also: ["ui.menu.pages"] }, async (t) => {
  const sq = (s) => s.replace(/\s+/g, " ").trim();
  for (const c of CHECKS) { const src = file(c.file); t.must(src != null, `${c.file} is missing`); const have = src.split("\n").map(sq);
    for (const l of c.has) t.must(have.includes(sq(l)), `${c.file} must have the line: ${l}`);
    for (const l of c.not) t.must(!have.includes(sq(l)), `${c.file} still has the old line: ${l}`); }
  await t.play();
  const S = await t.ev('typeof SCREEN === "object" ? SCREEN : null');
  t.must(S && S.W === 256 && S.H === 192 && S.MAP === 144 && S.PANEL === 144, `SCREEN must be { W: 256, H: 192, MAP: 144, PANEL: 144 } for now (it is ${JSON.stringify(S)})`);
  const g = await t.ev('[window.game.scale.width, window.game.scale.height]'); t.must(g[0] === 256 && g[1] === 192, `the canvas must still be 256 x 192 (it is ${g.join(" x ")})`);
});
