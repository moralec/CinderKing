// step 389: the Start menu and its side panels read SCREEN
import { run, file } from './lib.mjs';
const CHECKS = [{"file": "js/menu.js", "has": ["panel(g, 4, 4, SCREEN.W - 92, SCREEN.PANEL - 8); panel(g, SCREEN.W - 84, 4, 80, 80);", "Menu.body = txt(ui, 12, 12, ''); Menu.opts = txt(ui, SCREEN.W - 76, 12, '').setLineSpacing(6);"], "not": ["panel(g, 4, 4, 164, 136); panel(g, 172, 4, 80, 80);", "Menu.body = txt(ui, 12, 12, ''); Menu.opts = txt(ui, 180, 12, '').setLineSpacing(6);"]}, {"file": "js/menupage.js", "has": ["panel(g, 4, 4, SCREEN.W - 8, SCREEN.PANEL - 8);"], "not": ["panel(g, 4, 4, 248, 136);"]}, {"file": "js/menulook.js", "has": ["panel(g, SCREEN.W - 84, 4, 80, 112);", "panel(g, 4, SCREEN.PANEL + 2, SCREEN.W - 8, SCREEN.H - SCREEN.PANEL - 6);", "MenuLook.text = txt(ui, 12, SCREEN.PANEL + 10, '').setWordWrapWidth(SCREEN.W - 24);"], "not": ["panel(g, 172, 4, 80, 112);", "panel(g, 4, 146, 248, 42);", "MenuLook.text = txt(ui, 12, 154, '').setWordWrapWidth(232);"]}, {"file": "js/pages.js", "has": ["panel(Menu.box.list[0], SCREEN.W - 84, 4, 80, 126);"], "not": ["panel(Menu.box.list[0], 172, 4, 80, 126);"]}, {"file": "js/pack.js", "has": ["UI_BUILD.push(ui => { panel(Menu.box.list[0], SCREEN.W - 84, 4, 80, 98); const hp = txt(ui, SCREEN.W / 2, SCREEN.MAP + 10, '', '#f8f8e8').setOrigin(0.5); ui.hpLine = hp;"], "not": ["UI_BUILD.push(ui => { panel(Menu.box.list[0], 172, 4, 80, 98); const hp = txt(ui, 128, 154, '', '#f8f8e8').setOrigin(0.5); ui.hpLine = hp;"]}];
run(389, { also: ["ui.menu.pages", "ui.items.hint"] }, async (t) => {
  const sq = (s) => s.replace(/\s+/g, " ").trim();
  for (const c of CHECKS) { const src = file(c.file); t.must(src != null, `${c.file} is missing`); const have = src.split("\n").map(sq);
    for (const l of c.has) t.must(have.includes(sq(l)), `${c.file} must have the line: ${l}`);
    for (const l of c.not) t.must(!have.includes(sq(l)), `${c.file} still has the old line: ${l}`); }
  await t.play();
  const S = await t.ev('typeof SCREEN === "object" ? SCREEN : null');
  t.must(S && S.W === 256 && S.H === 192 && S.MAP === 144 && S.PANEL === 144, `SCREEN must be { W: 256, H: 192, MAP: 144, PANEL: 144 } for now (it is ${JSON.stringify(S)})`);
  const g = await t.ev('[window.game.scale.width, window.game.scale.height]'); t.must(g[0] === 256 && g[1] === 192, `the canvas must still be 256 x 192 (it is ${g.join(" x ")})`);
});
