// step 384: js/screen.js: the screen size in one place; the canvas and the map camera read it
import { run, file } from './lib.mjs';
const CHECKS = [{"file": "js/screen.js", "has": ["const SCREEN = { W: 256, H: 192, MAP: 144, PANEL: 144 };"], "not": []}, {"file": "js/main.js", "has": ["return { x: r.left + b.x * r.width / SCREEN.W, y: r.top + b.y * r.height / SCREEN.H };", "type: Phaser.AUTO, parent: 'game', width: SCREEN.W, height: SCREEN.H, pixelArt: true,"], "not": ["return { x: r.left + b.x * r.width / 256, y: r.top + b.y * r.height / 192 };", "type: Phaser.AUTO, parent: 'game', width: 256, height: 192, pixelArt: true,"]}, {"file": "js/scenes.js", "has": ["cam.setViewport(0, 0, SCREEN.W, SCREEN.MAP);"], "not": ["cam.setViewport(0, 0, 256, 144);"]}];
run(384, { also: ["engine.drawn", "ui.intro"] }, async (t) => {
  const sq = (s) => s.replace(/\s+/g, " ").trim();
  for (const c of CHECKS) { const src = file(c.file); t.must(src != null, `${c.file} is missing`); const have = src.split("\n").map(sq);
    for (const l of c.has) t.must(have.includes(sq(l)), `${c.file} must have the line: ${l}`);
    for (const l of c.not) t.must(!have.includes(sq(l)), `${c.file} still has the old line: ${l}`); }
  const tg = [...(file('index.html') || '').matchAll(/<script src="js\/([\w-]+)\.js">/g)].map((m) => m[1]);
  t.must(tg[0] === 'screen' && tg.filter((x) => x === 'screen').length === 1, `index.html: js/screen.js must be the first script tag, once (the first is js/${tg[0]}.js)`);
  await t.play();
  const S = await t.ev('typeof SCREEN === "object" ? SCREEN : null');
  t.must(S && S.W === 256 && S.H === 192 && S.MAP === 144 && S.PANEL === 144, `SCREEN must be { W: 256, H: 192, MAP: 144, PANEL: 144 } for now (it is ${JSON.stringify(S)})`);
  const g = await t.ev('[window.game.scale.width, window.game.scale.height]'); t.must(g[0] === 256 && g[1] === 192, `the canvas must still be 256 x 192 (it is ${g.join(" x ")})`);
});
