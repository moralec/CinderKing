// step 393: the Journal, Save and Credits pages read SCREEN
import { run, file } from './lib.mjs';
const CHECKS = [{"file": "js/journalpage.js", "has": ["g.fillStyle(0x203020).fillRect(0, 0, SCREEN.W, SCREEN.H);", "panel(g, 4, 4, SCREEN.W - 8, SCREEN.H - 8);", "g.lineStyle(1, 0x203020).lineBetween(12, 52, SCREEN.W - 12, 52);", "const top = txt(ui, 12, 10, 'JOURNAL', IC.soft), back = txt(ui, SCREEN.W - 12, 10, 'B: back', IC.soft).setOrigin(1, 0);"], "not": ["g.fillStyle(0x203020).fillRect(0, 0, 256, 192);", "panel(g, 4, 4, 248, 184);", "g.lineStyle(1, 0x203020).lineBetween(12, 52, 244, 52);", "const top = txt(ui, 12, 10, 'JOURNAL', IC.soft), back = txt(ui, 244, 10, 'B: back', IC.soft).setOrigin(1, 0);"]}, {"file": "js/savepage.js", "has": ["panel(g, 4, SCREEN.PANEL + 2, SCREEN.W - 8, SCREEN.H - SCREEN.PANEL - 6);", "panel(g, 4, SCREEN.PANEL + 2, SCREEN.W - 8, SCREEN.H - SCREEN.PANEL - 6);", "SavePage.bottom1 = txt(ui, 12, SCREEN.PANEL + 10, '', '#788078');", "SavePage.bottom2 = txt(ui, 12, SCREEN.PANEL + 26, '', '#788078').setVisible(false);"], "not": ["panel(g, 4, 146, 248, 42);", "panel(g, 4, 146, 248, 42);", "SavePage.bottom1 = txt(ui, 12, 154, '', '#788078');", "SavePage.bottom2 = txt(ui, 12, 170, '', '#788078').setVisible(false);"]}, {"file": "js/credits.js", "has": ["panel(g, 4, 4, SCREEN.W - 8, SCREEN.PANEL - 8);"], "not": ["panel(g, 4, 4, 248, 136);"]}, {"file": "js/saveversion.js", "has": ["SaveVersion.note = txt(Title.box.scene, SCREEN.W - 48, SCREEN.PANEL + 12,"], "not": ["SaveVersion.note = txt(Title.box.scene, 208, 156,"]}];
run(393, { also: ["ui.layout.quest", "ui.title.continue"] }, async (t) => {
  const sq = (s) => s.replace(/\s+/g, " ").trim();
  for (const c of CHECKS) { const src = file(c.file); t.must(src != null, `${c.file} is missing`); const have = src.split("\n").map(sq);
    for (const l of c.has) t.must(have.includes(sq(l)), `${c.file} must have the line: ${l}`);
    for (const l of c.not) t.must(!have.includes(sq(l)), `${c.file} still has the old line: ${l}`); }
  await t.play();
  const S = await t.ev('typeof SCREEN === "object" ? SCREEN : null');
  t.must(S && S.W === 256 && S.H === 192 && S.MAP === 144 && S.PANEL === 144, `SCREEN must be { W: 256, H: 192, MAP: 144, PANEL: 144 } for now (it is ${JSON.stringify(S)})`);
  const g = await t.ev('[window.game.scale.width, window.game.scale.height]'); t.must(g[0] === 256 && g[1] === 192, `the canvas must still be 256 x 192 (it is ${g.join(" x ")})`);
});
