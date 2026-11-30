// step 395: js/mapscreen.js, js/mapblurb.js: the Map page reads SCREEN
import { run, file } from './lib.mjs';
const CHECKS = [{"file": "js/mapscreen.js", "has": ["bg.fillStyle(0x101810).fillRect(0, 0, SCREEN.W, SCREEN.H);"], "not": ["bg.fillStyle(0x101810).fillRect(0, 0, 256, 192);"]}, {"file": "js/mapblurb.js", "has": ["MapScreen.blurb = txt(ui, 10, SCREEN.PANEL + 9, '').setWordWrapWidth(SCREEN.W - 20);", "panel(MapScreen.blurbG, 4, y, SCREEN.W - 8, 42);"], "not": ["MapScreen.blurb = txt(ui, 10, 153, '').setWordWrapWidth(236);", "panel(MapScreen.blurbG, 4, y, 248, 42);"]}];
run(395, { also: ["ui.menu.pages"] }, async (t) => {
  const sq = (s) => s.replace(/\s+/g, " ").trim();
  for (const c of CHECKS) { const src = file(c.file); t.must(src != null, `${c.file} is missing`); const have = src.split("\n").map(sq);
    for (const l of c.has) t.must(have.includes(sq(l)), `${c.file} must have the line: ${l}`);
    for (const l of c.not) t.must(!have.includes(sq(l)), `${c.file} still has the old line: ${l}`); }
  await t.play();
  const S = await t.ev('typeof SCREEN === "object" ? SCREEN : null');
  t.must(S && S.W === 256 && S.H === 192 && S.MAP === 144 && S.PANEL === 144, `SCREEN must be { W: 256, H: 192, MAP: 144, PANEL: 144 } for now (it is ${JSON.stringify(S)})`);
  const g = await t.ev('[window.game.scale.width, window.game.scale.height]'); t.must(g[0] === 256 && g[1] === 192, `the canvas must still be 256 x 192 (it is ${g.join(" x ")})`);
});
