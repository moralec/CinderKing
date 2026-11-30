// step 397: js/battlebg.js: the land behind a fight reads SCREEN
import { run, file } from './lib.mjs';
const CHECKS = [{"file": "js/battlebg.js", "has": ["g.fillStyle(hex(b.sky[0])).fillRect(0, 0, SCREEN.W, 32)", "g.fillStyle(hex(b.sky[1])).fillRect(0, 32, SCREEN.W, top - 32)", "pts.push({ x: Math.round(k * SCREEN.W / 15), y: top - b.ridge[k] })", "pts.push({ x: SCREEN.W, y: top })", "g.fillStyle(hex(b.ground[1])).fillRect(0, top, SCREEN.W, 32)", "g.fillStyle(hex(b.ground[0])).fillRect(0, top + 32, SCREEN.W, SCREEN.PANEL - top - 32)", "g.fillStyle(0x000000, 0.25).fillEllipse(SCREEN.W - 44, 80 + (SCREEN.H - 192) / 2, 56, 8).fillEllipse(SCREEN.W / 8 - 4, SCREEN.PANEL - 24, 36, 8)"], "not": ["g.fillStyle(hex(b.sky[0])).fillRect(0, 0, 256, 32)", "g.fillStyle(hex(b.sky[1])).fillRect(0, 32, 256, top - 32)", "pts.push({ x: Math.round(k * 256 / 15), y: top - b.ridge[k] })", "pts.push({ x: 256, y: top })", "g.fillStyle(hex(b.ground[1])).fillRect(0, top, 256, 32)", "g.fillStyle(hex(b.ground[0])).fillRect(0, top + 32, 256, 144 - top - 32)", "g.fillStyle(0x000000, 0.25).fillEllipse(212, 80, 56, 8).fillEllipse(28, 120, 36, 8)"]}];
run(397, { also: ["ui.battle.backdrop"] }, async (t) => {
  const sq = (s) => s.replace(/\s+/g, " ").trim();
  for (const c of CHECKS) { const src = file(c.file); t.must(src != null, `${c.file} is missing`); const have = src.split("\n").map(sq);
    for (const l of c.has) t.must(have.includes(sq(l)), `${c.file} must have the line: ${l}`);
    for (const l of c.not) t.must(!have.includes(sq(l)), `${c.file} still has the old line: ${l}`); }
  await t.play();
  const S = await t.ev('typeof SCREEN === "object" ? SCREEN : null');
  t.must(S && S.W === 256 && S.H === 192 && S.MAP === 144 && S.PANEL === 144, `SCREEN must be { W: 256, H: 192, MAP: 144, PANEL: 144 } for now (it is ${JSON.stringify(S)})`);
  const g = await t.ev('[window.game.scale.width, window.game.scale.height]'); t.must(g[0] === 256 && g[1] === 192, `the canvas must still be 256 x 192 (it is ${g.join(" x ")})`);
});
