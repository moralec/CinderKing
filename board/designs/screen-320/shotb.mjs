import { pathToFileURL } from 'node:url';
const [game, out] = process.argv.slice(2);
const { Session } = await import(pathToFileURL('/home/moralec/Work/CinderKing/tests/lib/harness.mjs').href);
const s = await Session.start(game); const t = s.t; const sleep = (ms) => new Promise(r => setTimeout(r, ms));
await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()'); await t.ev('T.idle(3000)');
// a small corner tag in place of the strip (mock only)
await t.ev(`(() => { const ui = uiScene(); const g = ui.add.graphics().setDepth(30); g.fillStyle(0x203020, 0.85).fillRoundedRect(4, 4, 96, 22, 3);
  ui.add.text(9, 7, 'HP 12/12', { ...FONT, color: '#f8f8e8' }).setDepth(31); g.fillStyle(0x58a048).fillRect(9, 18, 86, 4); return true })()`);
await sleep(400); await t.shot(out + '/b-3-map.png');
const i = await t.ev(`DB.world.quests.side.findIndex(q => q.id === 'lost-things')`);
const st = await t.ev(`T.standBy(T.quest('side', ${i}).steps[0].at)`); await t.arrow(st.dir, 150); await t.A(400);
for (let k = 0; k < 8 && !(await t.ev('typeof Talk==="object" && Talk.choosing()')); k++) await t.A(300);
await sleep(300); await t.shot(out + '/b-5-talk-replies.png'); await s.close(); console.log('ok');
