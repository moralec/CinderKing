import { pathToFileURL } from 'node:url';
const [game, out] = process.argv.slice(2);
const { Session } = await import(pathToFileURL('/home/moralec/Work/CinderKing/tests/lib/harness.mjs').href);
const s = await Session.start(game); const t = s.t; const sleep = (ms) => new Promise(r => setTimeout(r, ms));
await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()'); await t.ev('T.idle(3000)'); await sleep(400);
await t.shot(out + '/hud-map.png'); await t.ev('TA.setHp(3)'); await t.ev('window.__game.actions.grantXp(150)'); await sleep(300); await t.shot(out + '/hud-low.png');
await s.close(); console.log('ok');
