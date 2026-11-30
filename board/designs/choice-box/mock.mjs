// mock.mjs - the choice box (card CK-96), drawn in the real game over Pella's bar: node mock.mjs <game dir> <out dir>
// Variant A: replies in their own box above the line. Variant B: the line and the replies in one taller box.
import { pathToFileURL } from 'node:url';
const [game, out] = process.argv.slice(2);
const { Session } = await import(pathToFileURL('/home/moralec/Work/CinderKing/tests/lib/harness.mjs').href);
const s = await Session.start(game); const t = s.t;
await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()');
const r = await t.ev(`DB.world.quests.side.findIndex(q => q.id === 'cellar-rats')`);
const st = await t.ev(`T.standBy(T.quest('side', ${r}).steps[0].at)`); await t.arrow(st.dir, 150); await t.ev('T.idle(3000)');
const LINE = 'Pella: Morning, Rowan. Up early, for once.';
const SETS = { 3: ["What's that noise downstairs?", 'Anything to eat?', 'See you, Pella'], 4: ["What's that noise downstairs?", 'Anything to eat?', "Seen anything of Orwyn's?", 'See you, Pella'] };
const draw = (variant, n, cur) => t.ev(`(() => {
  const ui = uiScene(); if (ui.__mock) ui.__mock.forEach(o => o.destroy()); ui.__mock = [];
  const add = o => { ui.__mock.push(o); return o.setDepth(20); };
  const ink = 0x203020, paper = 0xf8f8e8, F = { ...FONT, color: '#203020' };
  const R = ${JSON.stringify(SETS)}[${n}], LH = 12;
  if ('${variant}' === 'A') {
    const g = add(ui.add.graphics()); g.fillStyle(paper).fillRoundedRect(4, 96, 248, 44, 4); g.lineStyle(2, ink).strokeRoundedRect(4, 96, 248, 44, 4);
    add(ui.add.text(12, 102, ${JSON.stringify(LINE)}, { ...F, wordWrap: { width: 232 }, lineSpacing: 4 }));
    const h = R.length * LH + 10, y0 = 96 - h - 2;
    const c = add(ui.add.graphics()); c.fillStyle(paper).fillRoundedRect(4, y0, 248, h, 4); c.lineStyle(2, ink).strokeRoundedRect(4, y0, 248, h, 4);
    R.forEach((x, i) => { add(ui.add.text(16, y0 + 6 + i * LH, x, F)); if (i === ${cur}) { const k = add(ui.add.graphics()); k.fillStyle(ink).fillTriangle(8, y0 + 6 + i * LH, 8, y0 + 14 + i * LH, 13, y0 + 10 + i * LH); } });
  } else if ('${variant}' === 'C') {
    // B with her face: a framed portrait (her sheet, frame 1, head cropped, x1.5), the line beside it, the replies under at full width
    const FX = 10, FS = 32, CX = 16, CY = 10, TX = FX + FS + 8, TW = 244 - TX, SAID = ${JSON.stringify(LINE.replace(/^Pella: /, 'Pella\n'))};
    const probe = ui.add.text(0, 0, SAID, { ...F, wordWrap: { width: TW }, lineSpacing: 4 }), lh = probe.height; probe.destroy();
    const head = Math.max(FS, lh), top = 6 + head + 8, h = top + R.length * LH + 4, y0 = 140 - h;
    const g = add(ui.add.graphics()); g.fillStyle(paper).fillRoundedRect(4, y0, 248, h, 4); g.lineStyle(2, ink).strokeRoundedRect(4, y0, 248, h, 4);
    g.fillStyle(0xd8d0b0).fillRect(FX, y0 + 6, FS, FS); g.lineStyle(1, ink).strokeRect(FX - 0.5, y0 + 5.5, FS + 1, FS + 1);
    const face = add(ui.add.sprite(FX, y0 + 6, People.key('pella-thrushcombe'), 1).setOrigin(0, 0));
    face.setCrop(CX, CY, 16, 16).setScale(2).setPosition(FX - CX * 2, y0 + 6 - CY * 2);
    add(ui.add.text(TX, y0 + 6 + Math.max(0, Math.round((FS - lh) / 2)), SAID, { ...F, wordWrap: { width: TW }, lineSpacing: 4 }));
    g.lineStyle(1, 0xa8b0a0).lineBetween(12, y0 + 6 + head + 3, 244, y0 + 6 + head + 3);
    R.forEach((x, i) => { add(ui.add.text(16, y0 + top + i * LH, x, F)); if (i === ${cur}) { const k = add(ui.add.graphics()); k.fillStyle(ink).fillTriangle(8, y0 + top + i * LH, 8, y0 + top + 8 + i * LH, 13, y0 + top + 4 + i * LH); } });
  } else {
    const probe = ui.add.text(0, 0, ${JSON.stringify(LINE)}, { ...F, wordWrap: { width: 232 }, lineSpacing: 4 }), lh = probe.height; probe.destroy();
    const top = 6 + lh + 9, h = top + R.length * LH + 4, y0 = 140 - h;
    const g = add(ui.add.graphics()); g.fillStyle(paper).fillRoundedRect(4, y0, 248, h, 4); g.lineStyle(2, ink).strokeRoundedRect(4, y0, 248, h, 4);
    add(ui.add.text(12, y0 + 6, ${JSON.stringify(LINE)}, { ...F, wordWrap: { width: 232 }, lineSpacing: 4 }));
    g.lineStyle(1, 0xa8b0a0).lineBetween(12, y0 + 6 + lh + 3, 244, y0 + 6 + lh + 3);
    R.forEach((x, i) => { add(ui.add.text(16, y0 + top + i * LH, x, F)); if (i === ${cur}) { const k = add(ui.add.graphics()); k.fillStyle(ink).fillTriangle(8, y0 + top + i * LH, 8, y0 + top + 8 + i * LH, 13, y0 + top + 4 + i * LH); } });
  }
  return true; })()`);
for (const [v, n, cur, name] of [['C', 3, 0, 'C-pella-3'], ['C', 4, 2, 'C-pella-4']]) {
  await draw(v, n, cur); await new Promise((r) => setTimeout(r, 300)); await t.shot(`${out}/${name}.png`);
}
await s.close(); console.log('ok');
