// step 394: the shop pages read SCREEN
import { run, file } from './lib.mjs';
const CHECKS = [{"file": "js/shoplist.js", "has": ["panel(g, 4, 4, SCREEN.W - 8, 104);", "s.icon = ui.add.sprite(SCREEN.W - 20, 80, 'dun', 0);"], "not": ["panel(g, 4, 4, 248, 104);", "s.icon = ui.add.sprite(236, 80, 'dun', 0);"]}, {"file": "js/shopview.js", "has": ["panel(g, 4, 4, SCREEN.W - 8, 88);", "s.icon = ui.add.sprite(SCREEN.W - 20, 80, 'dun', 0);"], "not": ["panel(g, 4, 4, 248, 88);", "s.icon = ui.add.sprite(236, 80, 'dun', 0);"]}, {"file": "js/shopprices.js", "has": ["for (let k = 0; k < 6; k++) rows.push(txt(ui, SCREEN.W - 12, 21 + 10 * k, '').setOrigin(1, 0));"], "not": ["for (let k = 0; k < 6; k++) rows.push(txt(ui, 244, 21 + 10 * k, '').setOrigin(1, 0));"]}];
run(394, { also: ["ui.shop.buy", "ui.layout.shops"] }, async (t) => {
  const sq = (s) => s.replace(/\s+/g, " ").trim();
  for (const c of CHECKS) { const src = file(c.file); t.must(src != null, `${c.file} is missing`); const have = src.split("\n").map(sq);
    for (const l of c.has) t.must(have.includes(sq(l)), `${c.file} must have the line: ${l}`);
    for (const l of c.not) t.must(!have.includes(sq(l)), `${c.file} still has the old line: ${l}`); }
  await t.play();
  const S = await t.ev('typeof SCREEN === "object" ? SCREEN : null');
  t.must(S && S.W === 256 && S.H === 192 && S.MAP === 144 && S.PANEL === 144, `SCREEN must be { W: 256, H: 192, MAP: 144, PANEL: 144 } for now (it is ${JSON.stringify(S)})`);
  const g = await t.ev('[window.game.scale.width, window.game.scale.height]'); t.must(g[0] === 256 && g[1] === 192, `the canvas must still be 256 x 192 (it is ${g.join(" x ")})`);
});
