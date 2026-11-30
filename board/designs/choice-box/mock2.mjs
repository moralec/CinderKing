// mock2.mjs - the choice box v2 (card CK-96): B with the person's drawn portrait (Retro Diffusion, 64x64, the whole face, 48x48 of the 64 at 1x),
// each sentence on its own line (a wrapped line indented), a wider gap between replies. node mock2.mjs <game dir> <out dir>
import { pathToFileURL } from 'node:url';
const [game, out] = process.argv.slice(2);
const { Session } = await import(pathToFileURL('/home/moralec/Work/CinderKing/tests/lib/harness.mjs').href);
const s = await Session.start(game); const t = s.t;
await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()');
const r = await t.ev(`DB.world.quests.side.findIndex(q => q.id === 'cellar-rats')`);
const st = await t.ev(`T.standBy(T.quest('side', ${r}).steps[0].at)`); await t.arrow(st.dir, 150); await t.ev('T.idle(3000)');
await t.ev(`new Promise(res => { const ui = uiScene(); for (const m of ['calm', 'happy', 'worried']) ui.load.image('pt-pella-' + m, 'assets/portraits/pella-thrushcombe-' + m + '.png'); ui.load.once('complete', () => res(true)); ui.load.start(); })`);
const CASES = [
  { name: 'D-pella-greet', mood: 'calm', said: ['Morning, Rowan.', 'Up early, for once.'], replies: ["What's that noise downstairs?", 'Anything to eat?', "Seen anything of Orwyn's?", 'See you, Pella'], cur: 0 },
  { name: 'D-pella-food', mood: 'happy', said: ['Bread and a heel of cheese.', 'On the house... this once.'], replies: [], cur: -1 },
  { name: 'D-pella-rats', mood: 'worried', said: ['Rats. Big ones, by the sound of it.', "Don't you go down there; I'll deal with it."], replies: [], cur: -1 },
];
for (const c of CASES) {
  await t.ev(`(() => {
    const ui = uiScene(); if (ui.__mock) ui.__mock.forEach(o => o.destroy()); ui.__mock = [];
    const add = o => { ui.__mock.push(o); return o.setDepth(20); };
    const ink = 0x203020, paper = 0xf8f8e8, F = { ...FONT, color: '#203020' }, c = ${JSON.stringify(c)};
    const FX = 9, FS = 48, TX = FX + FS + 7, TW = 246 - TX, LH = 11, GAP = 14, IND = 8;
    // the line: the name, then each sentence on its own row; a sentence that wraps goes on indented
    const rows = [{ text: 'Pella', x: TX }];
    for (const sen of c.said) { const words = sen.split(' '); let line = '', first = true;
      for (const w of words) { const lim = Math.floor((TW - (first ? 0 : IND)) / 8); if ((line + ' ' + w).trim().length > lim) { rows.push({ text: line, x: TX + (first ? 0 : IND) }); line = w; first = false; } else line = (line + ' ' + w).trim(); }
      rows.push({ text: line, x: TX + (first ? 0 : IND) }); }
    const head = Math.max(FS, rows.length * LH), top = 6 + head + 8, h = top + c.replies.length * GAP + (c.replies.length ? 2 : -4), y0 = 140 - h;
    const g = add(ui.add.graphics()); g.fillStyle(paper).fillRoundedRect(4, y0, 248, h, 4); g.lineStyle(2, ink).strokeRoundedRect(4, y0, 248, h, 4);
    g.fillStyle(0x3a3430).fillRect(FX, y0 + 6, FS, FS); g.lineStyle(1, ink).strokeRect(FX - 0.5, y0 + 5.5, FS + 1, FS + 1);
    const face = add(ui.add.image(FX, y0 + 6, 'pt-pella-' + c.mood).setOrigin(0, 0)); face.setCrop(8, 2, 48, 48).setPosition(FX - 8, y0 + 6 - 2);
    rows.forEach((rw, i) => add(ui.add.text(rw.x, y0 + 7 + i * LH, rw.text, F)));
    if (c.replies.length) {
      g.lineStyle(1, 0xa8b0a0).lineBetween(12, y0 + 6 + head + 3, 244, y0 + 6 + head + 3);
      c.replies.forEach((x, i) => { add(ui.add.text(16, y0 + top + i * GAP, x, F)); if (i === c.cur) { const k = add(ui.add.graphics()); k.fillStyle(ink).fillTriangle(8, y0 + top + i * GAP, 8, y0 + top + 8 + i * GAP, 13, y0 + top + 4 + i * GAP); } });
    } else { const k = add(ui.add.graphics()); k.fillStyle(ink).fillTriangle(236, 134, 244, 134, 240, 138); }
    return true; })()`);
  await new Promise((r) => setTimeout(r, 300)); await t.shot(`${out}/${c.name}.png`);
}
await s.close(); console.log('ok');
