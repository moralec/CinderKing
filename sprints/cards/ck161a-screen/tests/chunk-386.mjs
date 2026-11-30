// step 386: js/data.js: the touch buttons' places read SCREEN
import { run, file } from './lib.mjs';
const CHECKS = [{"file": "js/data.js", "has": ["up:{x:28,y:SCREEN.MAP+9}, down:{x:28,y:SCREEN.MAP+39}, left:{x:13,y:SCREEN.MAP+24}, right:{x:43,y:SCREEN.MAP+24},", "a:{x:SCREEN.W-20,y:SCREEN.MAP+16}, b:{x:SCREEN.W-44,y:SCREEN.MAP+32}"], "not": ["up:{x:28,y:153}, down:{x:28,y:183}, left:{x:13,y:168}, right:{x:43,y:168},", "a:{x:236,y:160}, b:{x:212,y:176}"]}, {"file": "js/rules.js", "has": ["BTN.start = { x:SCREEN.W/2, y:SCREEN.MAP+39 };"], "not": ["BTN.start = { x:128, y:183 };"]}, {"file": "js/nobuttons.js", "has": ["|| (c.type === 'Text' && c.y > SCREEN.MAP && ['A', 'B', 'START'].includes(c.text))"], "not": ["|| (c.type === 'Text' && c.y > 144 && ['A', 'B', 'START'].includes(c.text))"]}];
run(386, { also: ["ui.status.nobuttons"] }, async (t) => {
  const sq = (s) => s.replace(/\s+/g, " ").trim();
  for (const c of CHECKS) { const src = file(c.file); t.must(src != null, `${c.file} is missing`); const have = src.split("\n").map(sq);
    for (const l of c.has) t.must(have.includes(sq(l)), `${c.file} must have the line: ${l}`);
    for (const l of c.not) t.must(!have.includes(sq(l)), `${c.file} still has the old line: ${l}`); }
  await t.play();
  const S = await t.ev('typeof SCREEN === "object" ? SCREEN : null');
  t.must(S && S.W === 256 && S.H === 192 && S.MAP === 144 && S.PANEL === 144, `SCREEN must be { W: 256, H: 192, MAP: 144, PANEL: 144 } for now (it is ${JSON.stringify(S)})`);
  const g = await t.ev('[window.game.scale.width, window.game.scale.height]'); t.must(g[0] === 256 && g[1] === 192, `the canvas must still be 256 x 192 (it is ${g.join(" x ")})`);
});
