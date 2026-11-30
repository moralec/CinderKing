// shots.mjs - card CK-161: the same screens of a build, for the 320x240 pictures. node shots.mjs <game dir> <out dir> <prefix>
import { pathToFileURL } from 'node:url';
const [game, out, pre] = process.argv.slice(2);
const { Session } = await import(pathToFileURL('/home/moralec/Work/CinderKing/tests/lib/harness.mjs').href);
const s = await Session.start(game); const t = s.t; const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const shot = async (n) => { await sleep(350); await t.shot(`${out}/${pre}-${n}.png`); console.log('shot', n); };
const step = async (n, f) => { try { await f(); await shot(n); } catch (e) { console.log('FAIL', n, e.message); } };
await t.open(); await sleep(800); await shot('1-title');
await t.pastTitle(); await sleep(600); await shot('2-chronicle');
await t.pastIntro(); await t.readAll(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()');
await step('3-map', async () => { await t.ev('T.idle(3000)'); });
await step('4-talk', async () => {
  const i = await t.ev(`DB.world.quests.side.findIndex(q => q.id === 'lost-things')`);
  const st = await t.ev(`T.standBy(T.quest('side', ${i}).steps[0].at)`); await t.arrow(st.dir, 150); await t.A(400); });
await step('5-talk-replies', async () => { for (let k = 0; k < 8 && !(await t.ev('typeof Talk==="object" && Talk.choosing()')); k++) await t.A(300); });
await t.ev('T.shut()');
await step('6-menu', async () => { await t.START(400); });
await step('7-items', async () => { await t.A(500); });
await t.B(300); await t.B(300); await t.ev('T.shut()');
await step('8-battle', async () => { const id = await t.ev(`(DB.monsters && (Array.isArray(DB.monsters) ? DB.monsters[0].id : Object.keys(DB.monsters)[0])) || null`);
  await t.ev(`window.__game.actions.forceBattle(${JSON.stringify(id)})`); await sleep(1200); });
await s.close(); console.log('ok');
