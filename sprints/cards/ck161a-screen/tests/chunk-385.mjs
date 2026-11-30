// step 385: js/ui.js: the message box, its arrow and the strip read SCREEN
import { run, file } from './lib.mjs';
const CHECKS = [{"file": "js/ui.js", "has": ["this.box.fillStyle(0xf8f8e8).fillRoundedRect(4, SCREEN.MAP - 48, SCREEN.W - 8, 44, 4);", "this.box.lineStyle(2, 0x203020).strokeRoundedRect(4, SCREEN.MAP - 48, SCREEN.W - 8, 44, 4);", "this.msg = this.add.text(12, SCREEN.MAP - 42, '', { ...FONT, color: '#203020', wordWrap: { width: SCREEN.W - 24 }, lineSpacing: 4 })", "this.tri.fillTriangle(SCREEN.W - 16, SCREEN.MAP - 14, SCREEN.W - 22, SCREEN.MAP - 22, SCREEN.W - 10, SCREEN.MAP - 22);", "this.add.rectangle(SCREEN.W / 2, SCREEN.MAP + 24, SCREEN.W, SCREEN.H - SCREEN.MAP, 0x203020);", "const dpadX = 28, dpadY = SCREEN.MAP + 24;", "this.counter = this.add.text(SCREEN.W / 2, SCREEN.MAP + 24, '', { ...FONT, color: '#f8f8e8' }).setOrigin(0.5);"], "not": ["this.box.fillStyle(0xf8f8e8).fillRoundedRect(4, 96, 248, 44, 4);", "this.box.lineStyle(2, 0x203020).strokeRoundedRect(4, 96, 248, 44, 4);", "this.msg = this.add.text(12, 102, '', { ...FONT, color: '#203020', wordWrap: { width: 232 }, lineSpacing: 4 })", "this.tri.fillTriangle(240, 130, 234, 122, 246, 122);", "this.add.rectangle(128, 168, 256, 48, 0x203020);", "const dpadX = 28, dpadY = 168;", "this.counter = this.add.text(128, 168, '', { ...FONT, color: '#f8f8e8' }).setOrigin(0.5);"]}, {"file": "js/battlebox.js", "has": ["ui.msg.y = SCREEN.PANEL - 42 + dy;", "ui.msg.y = SCREEN.PANEL - 42;"], "not": ["ui.msg.y = 102 + dy;", "ui.msg.y = 102;"]}];
run(385, { also: ["story.pages.fit", "ui.battle.narration"] }, async (t) => {
  const sq = (s) => s.replace(/\s+/g, " ").trim();
  for (const c of CHECKS) { const src = file(c.file); t.must(src != null, `${c.file} is missing`); const have = src.split("\n").map(sq);
    for (const l of c.has) t.must(have.includes(sq(l)), `${c.file} must have the line: ${l}`);
    for (const l of c.not) t.must(!have.includes(sq(l)), `${c.file} still has the old line: ${l}`); }
  await t.play();
  const S = await t.ev('typeof SCREEN === "object" ? SCREEN : null');
  t.must(S && S.W === 256 && S.H === 192 && S.MAP === 144 && S.PANEL === 144, `SCREEN must be { W: 256, H: 192, MAP: 144, PANEL: 144 } for now (it is ${JSON.stringify(S)})`);
  const g = await t.ev('[window.game.scale.width, window.game.scale.height]'); t.must(g[0] === 256 && g[1] === 192, `the canvas must still be 256 x 192 (it is ${g.join(" x ")})`);
});
