// step 699 (main.js): node plans/v2-m4-a/tests/step-699.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-699: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-699: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-m4-a/assets', rel);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
const call = (f) => Promise.resolve().then(f);
try {
const MF = await import(pathToFileURL(asset('../tests/mainfix.mjs')).href);
const M = await load('main.js');
const e = await MF.mainEngine();
const h = M.buildHandlers(e);
for (const w of ['set-flag', 'say', 'choice', 'wait', 'scene', 'place', 'move', 'face', 'travel', 'sound', 'loop', 'cover', 'open', 'battle'])
  must(h && typeof h[w] === 'function', `the handler table has "${w}" (keep those of step 698)`);
const L = e.log;
// place (the current map is "field": spots start 2,2 and corner 1,4)
await h.place({place: 'orwyn', at: 'field#start', facing: 'up'});
must(L.includes('put orwyn 2,2 up'), `place: engine.actors.put(who, x, y, facing) at the resolved spot (log: ${JSON.stringify(L)})`);
await h.place({place: 'rowan', at: 'field#corner', pose: 'sit'});
must(L.includes('put rowan 1,4 down sit'), 'no facing: the spot\'s own; the pose is passed on');
must(e.state.at.map === 'field' && e.state.at.x === 1 && e.state.at.y === 4, `placing Rowan (cast.hero.id) sets the state's place (${JSON.stringify(e.state.at)})`);
await h.place({place: 'orwyn', at: null});
must(L.includes('put orwyn null'), 'at: null takes the person off the map: put(who, null)');
must(await rejects(call(() => h.place({place: 'orwyn', at: 'rowan-house#bed'})), /rowan-house#bed/), 'a place on another map than the current one throws naming it');
// move and face
L.length = 0;
await h.move({move: 'rowan', path: ['up', 'right']});
must(same(L, ['step rowan up', 'step rowan right']), `move with a path: one engine.actors.step after another (log: ${JSON.stringify(L)})`);
must(e.state.at.x === 2 && e.state.at.y === 3 && e.state.at.facing === 'right', `Rowan's place in the state follows the move (${JSON.stringify(e.state.at)})`);
await h.move({move: 'rowan', to: 'field#start'});
must(L.includes('walkTo rowan 2,2'), 'move with to: engine.actors.walkTo(who, x, y)');
must(await rejects(call(() => h.move({move: 'rowan'})), /rowan/), 'a move with neither path nor to throws naming who');
h.face({face: 'rowan', dir: 'left'});
await new Promise((r) => setImmediate(r));
must(L.includes('face rowan left') && e.state.at.facing === 'left', 'face: engine.actors.face(who, dir); Rowan\'s facing in the state follows');
// travel
L.length = 0;
await h.travel({travel: 'rowan-house#door'});
must(L[0] === 'enter rowan-house#door from field', `travel: engine.walk.enter(place, the current map's id) (log: ${JSON.stringify(L)})`);
// sound and loop
await h.sound({sound: 'bell'}); await h.loop({loop: 'rain'}); await h.loop({loop: null});
must(L.includes('sound bell') && L.includes('loop rain') && L.includes('loop null'), 'sound / loop: engine.audio.sound(id) / loop(id or null)');
// cover and open
await h.cover({cover: 'prologue'});
must(L.includes('cover {"id":"prologue"}'), 'cover: engine.pages.openCover(engine, {id})');
await h.open({open: 'shop', with: {shop: 'fenn-store'}}); await h.open({open: 'book', with: {text: 'hearth-book'}});
must(L.includes('shop {"shop":"fenn-store"}') && L.includes('book {"text":"hearth-book"}'), 'open: engine.pages.openShop / openBook(engine, step.with)');
must(await rejects(call(() => h.open({open: 'map', with: {}})), /map/), 'an unknown page throws naming it');
// battle with win / lose, run in place
L.length = 0;
await h.battle({battle: 'rat', as: 'the Ham Thief', boss: true, win: [{'set-flag': 'test-flag'}], lose: [{'set-flag': 'morning'}]});
must(L[0] === 'fight rat {"boss":true,"as":"the Ham Thief"}', `battle: engine.battle.fight(foe, {boss, as}) (log: ${JSON.stringify(L)})`);
must(e.state.flags.includes('test-flag') && !e.state.flags.includes('morning'), `won: the win script ran, inside the handler (before it resolved) (flags ${JSON.stringify(e.state.flags)})`);
e.battle.result = 'lost';
await h.battle({battle: 'bat', win: [{'set-flag': 'road-open'}], lose: [{if: 'test-flag', do: [{'set-flag': 'morning'}]}]});
must(L.includes('fight bat {"boss":false,"as":null}'), 'no boss: false; no as: null');
must(e.state.flags.includes('morning') && !e.state.flags.includes('road-open'), 'lost: the lose script ran, with the runner\'s own commands (if) working inside it');
e.battle.result = 'fled';
await h.battle({battle: 'bat', win: [{'set-flag': 'road-open'}], lose: [{'set-flag': 'road-open'}]});
must(!e.state.flags.includes('road-open'), 'fled: neither script runs');
await h.battle({battle: 'bat'});
must(true, 'a battle with no win or lose is fine');
} catch (e) { failed++; console.log(`FAIL step-699: ${e && e.stack}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'main.js'), 'utf8');
if (/\bPhaser\b|window\.__game|export default/.test(src)) { failed++; console.log('FAIL step-699: main.js must not use Phaser, window.__game or a default export'); }
console.log(failed ? 'FAIL step-699' : 'PASS step-699'); process.exit(failed ? 1 : 0);
