// scalemock.mjs - CK-162 idea (author, 27 Nov: the world is small next to Rowan): the same map drawn bigger around Rowan, for proportions only.
import { pathToFileURL } from 'node:url';
const [game, out] = process.argv.slice(2);
const { Session } = await import(pathToFileURL('/home/moralec/Work/CinderKing/tests/lib/harness.mjs').href);
const s = await Session.start(game); const t = s.t; const sleep = (ms) => new Promise(r => setTimeout(r, ms));
await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()'); await t.ev('T.idle(3000)');
for (const z of [1.5, 2]) {
  await t.ev(`(() => { const sc = window.__game.scene || window.game.scene.getScenes(true).find(s => s.cameras.main.height === 240); const cam = sc.cameras.main; cam.setZoom(${z});
    sc.children.list.forEach(o => { if ((o.type === 'Sprite') && o.texture && /^ppl-/.test(o.texture.key)) { o.__s = o.__s || o.scaleX; o.setScale(o.__s / ${z}); } }); return true })()`);
  await sleep(500); await t.shot(`${out}/scale-${String(z).replace('.', '_')}.png`);
}
await s.close(); console.log('ok');
