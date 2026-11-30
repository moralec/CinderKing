// step 388: js/talkbox.js: the conversation box reads SCREEN
import { run, file } from './lib.mjs';
const CHECKS = [{"file": "js/talkbox.js", "has": ["FACE: 48, LH: 11, GAP: 14, IND: 8, CW: 8, BOTTOM: SCREEN.MAP - 4,   // face square, row height, reply spacing, indent of a wrapped row, letter width, box bottom", "const FX = 9, F = Talk.FACE, TX = key ? FX + F + 7 : 12, TW = SCREEN.W - 12 - TX", "g.fillStyle(0xf8f8e8).fillRoundedRect(4, y0, SCREEN.W - 8, h, 4); g.lineStyle(2, ink).strokeRoundedRect(4, y0, SCREEN.W - 8, h, 4)", "g.lineStyle(1, 0xa8b0a0).lineBetween(12, y0 + 6 + head + 3, SCREEN.W - 12, y0 + 6 + head + 3)", "const said = Talk.rows(w.said, SCREEN.W - 12 - TX, SCREEN.W - 24, beside - (w.name ? 1 : 0))", "g.fillStyle(0xf8f8e8).fillRoundedRect(4, y0, SCREEN.W - 8, h, 4); g.lineStyle(2, ink).strokeRoundedRect(4, y0, SCREEN.W - 8, h, 4)", "g.lineStyle(1, 0xa8b0a0).lineBetween(12, y0 + 6 + head + 3, SCREEN.W - 12, y0 + 6 + head + 3)"], "not": ["FACE: 48, LH: 11, GAP: 14, IND: 8, CW: 8, BOTTOM: 140,   // face square, row height, reply spacing, indent of a wrapped row, letter width, box bottom", "const FX = 9, F = Talk.FACE, TX = key ? FX + F + 7 : 12, TW = 244 - TX", "g.fillStyle(0xf8f8e8).fillRoundedRect(4, y0, 248, h, 4); g.lineStyle(2, ink).strokeRoundedRect(4, y0, 248, h, 4)", "g.lineStyle(1, 0xa8b0a0).lineBetween(12, y0 + 6 + head + 3, 244, y0 + 6 + head + 3)", "const said = Talk.rows(w.said, 244 - TX, 232, beside - (w.name ? 1 : 0))", "g.fillStyle(0xf8f8e8).fillRoundedRect(4, y0, 248, h, 4); g.lineStyle(2, ink).strokeRoundedRect(4, y0, 248, h, 4)", "g.lineStyle(1, 0xa8b0a0).lineBetween(12, y0 + 6 + head + 3, 244, y0 + 6 + head + 3)"]}];
run(388, { also: ["ui.layout.talk", "story.pages.fit"] }, async (t) => {
  const sq = (s) => s.replace(/\s+/g, " ").trim();
  for (const c of CHECKS) { const src = file(c.file); t.must(src != null, `${c.file} is missing`); const have = src.split("\n").map(sq);
    for (const l of c.has) t.must(have.includes(sq(l)), `${c.file} must have the line: ${l}`);
    for (const l of c.not) t.must(!have.includes(sq(l)), `${c.file} still has the old line: ${l}`); }
  await t.play();
  const S = await t.ev('typeof SCREEN === "object" ? SCREEN : null');
  t.must(S && S.W === 256 && S.H === 192 && S.MAP === 144 && S.PANEL === 144, `SCREEN must be { W: 256, H: 192, MAP: 144, PANEL: 144 } for now (it is ${JSON.stringify(S)})`);
  const g = await t.ev('[window.game.scale.width, window.game.scale.height]'); t.must(g[0] === 256 && g[1] === 192, `the canvas must still be 256 x 192 (it is ${g.join(" x ")})`);
});
