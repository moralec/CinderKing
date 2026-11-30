// step 392: js/itemslist.js, js/itemcard.js: the Items page and an item's card read SCREEN
import { run, file } from './lib.mjs';
const CHECKS = [{"file": "js/itemslist.js", "has": ["panel(g, 4, 4, SCREEN.W - 8, 104);"], "not": ["panel(g, 4, 4, 248, 104);"]}, {"file": "js/itemcard.js", "has": ["g.fillStyle(IC.ground).fillRect(0, 0, SCREEN.W, SCREEN.H);", "panel(g, 4, 4, SCREEN.W - 8, 38);", "panel(g, 4, 46, SCREEN.W - 8, 40);", "panel(g, 4, 90, SCREEN.W - 8, 50);", "panel(g, 4, SCREEN.PANEL, SCREEN.W - 8, SCREEN.H - SCREEN.PANEL - 4);", "marks.push(txt(ui, SCREEN.W - 20, 106 + 10 * k, '').setOrigin(0, 0));", "foot.push(txt(ui, 12, SCREEN.PANEL + 6 + 12 * k, ''));"], "not": ["g.fillStyle(IC.ground).fillRect(0, 0, 256, 192);", "panel(g, 4, 4, 248, 38);", "panel(g, 4, 46, 248, 40);", "panel(g, 4, 90, 248, 50);", "panel(g, 4, 144, 248, 44);", "marks.push(txt(ui, 236, 106 + 10 * k, '').setOrigin(0, 0));", "foot.push(txt(ui, 12, 150 + 12 * k, ''));"]}];
run(392, { also: ["ui.items.list", "ui.items.sections"] }, async (t) => {
  const sq = (s) => s.replace(/\s+/g, " ").trim();
  for (const c of CHECKS) { const src = file(c.file); t.must(src != null, `${c.file} is missing`); const have = src.split("\n").map(sq);
    for (const l of c.has) t.must(have.includes(sq(l)), `${c.file} must have the line: ${l}`);
    for (const l of c.not) t.must(!have.includes(sq(l)), `${c.file} still has the old line: ${l}`); }
  await t.play();
  const S = await t.ev('typeof SCREEN === "object" ? SCREEN : null');
  t.must(S && S.W === 256 && S.H === 192 && S.MAP === 144 && S.PANEL === 144, `SCREEN must be { W: 256, H: 192, MAP: 144, PANEL: 144 } for now (it is ${JSON.stringify(S)})`);
  const g = await t.ev('[window.game.scale.width, window.game.scale.height]'); t.must(g[0] === 256 && g[1] === 192, `the canvas must still be 256 x 192 (it is ${g.join(" x ")})`);
});
