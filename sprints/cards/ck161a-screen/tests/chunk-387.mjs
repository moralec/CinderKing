// step 387: js/statusbar.js: the status strip reads SCREEN
import { run, file } from './lib.mjs';
const CHECKS = [{"file": "js/statusbar.js", "has": ["Hud.box = [SCREEN.W - 120, SCREEN.MAP + 22, 112, 8];", "Hud.zone = txt(ui, 8, SCREEN.MAP + 8, '', '#f8f8e8');", "ui.hpLine.setOrigin(0, 0).setPosition(8, SCREEN.MAP + 22);", "ui.counter.setOrigin(0, 0).setPosition(8, SCREEN.H - 12);", "Hud.hint = txt(ui, SCREEN.W - 8, SCREEN.H - 12, 'START: menu', '#a8c0a0').setOrigin(1, 0);", ".fillStyle(0x587058).fillRect(0, SCREEN.MAP, SCREEN.W, 1)"], "not": ["Hud.box = [136, 166, 112, 8];", "Hud.zone = txt(ui, 8, 152, '', '#f8f8e8');", "ui.hpLine.setOrigin(0, 0).setPosition(8, 166);", "ui.counter.setOrigin(0, 0).setPosition(8, 180);", "Hud.hint = txt(ui, 248, 180, 'START: menu', '#a8c0a0').setOrigin(1, 0);", ".fillStyle(0x587058).fillRect(0, 144, 256, 1)"]}];
run(387, { also: ["ui.status.values", "ui.status.zone"] }, async (t) => {
  const sq = (s) => s.replace(/\s+/g, " ").trim();
  for (const c of CHECKS) { const src = file(c.file); t.must(src != null, `${c.file} is missing`); const have = src.split("\n").map(sq);
    for (const l of c.has) t.must(have.includes(sq(l)), `${c.file} must have the line: ${l}`);
    for (const l of c.not) t.must(!have.includes(sq(l)), `${c.file} still has the old line: ${l}`); }
  await t.play();
  const S = await t.ev('typeof SCREEN === "object" ? SCREEN : null');
  t.must(S && S.W === 256 && S.H === 192 && S.MAP === 144 && S.PANEL === 144, `SCREEN must be { W: 256, H: 192, MAP: 144, PANEL: 144 } for now (it is ${JSON.stringify(S)})`);
  const g = await t.ev('[window.game.scale.width, window.game.scale.height]'); t.must(g[0] === 256 && g[1] === 192, `the canvas must still be 256 x 192 (it is ${g.join(" x ")})`);
});
