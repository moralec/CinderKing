// step 600 (systems/triggers.js): node plans/v2-talk-b/tests/step-600.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-600: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-600: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-talk-b/assets', rel);
const json = (rel) => JSON.parse(fs.readFileSync(asset('game/' + rel), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
const tick = () => new Promise((r) => setImmediate(r));
try {
const St = await load('core/state.js');
const Tr = await load('systems/triggers.js');
must(typeof Tr.createTriggers === 'function', 'systems/triggers.js must export createTriggers');
const game = json('data/game.json'), pack = json('data/story/P.json');
// two more triggers for this test: a wear trigger with its script in place, and an enter trigger with no `once`
pack.triggers.push({id: 'fits', on: 'wear', items: ['rapier', 'shield'], once: true, do: [{hint: 'It fits. Almost.'}]},
                   {id: 'hello-house', on: 'enter', map: 'rowan-house', do: [{say: [{text: 'Home.'}]}]});
const ran = []; let hold = null;
const engine = {content: {pack}, state: St.newState(game, {}),
  runner: {async run(steps) { ran.push(steps); if (hold) await hold; }, running: () => false}};
const T = Tr.createTriggers(engine);
must(typeof T.fire === 'function' && typeof T.drain === 'function' && typeof T.waiting === 'function', 'createTriggers(engine) returns {fire, drain, waiting}');
must(T.waiting() === 0, 'nothing waits at first');
// the storm-like trigger: from the house back to the village, once the chest is open
T.fire('enter', {map: 'brindlemere', from: 'rowan-house'});
must(T.waiting() === 0, 'a trigger whose when is false is not queued (chest-opened is not set)');
St.setFlag(engine.state, 'chest-opened');
T.fire('enter', {map: 'brindlemere', from: null});
must(T.waiting() === 0, 'an enter trigger with from: it fires only when he came from that map');
const r = T.fire('enter', {map: 'brindlemere', from: 'rowan-house'});
must(r === undefined && T.waiting() === 1, `fire queues the matching trigger and returns nothing (waiting: ${T.waiting()})`);
must(engine.state.used.includes('home-again'), `a once trigger is marked used when it is queued (used: ${JSON.stringify(engine.state.used)})`);
must(ran.length === 0, 'fire runs nothing: only drain does');
T.fire('enter', {map: 'brindlemere', from: 'rowan-house'});
must(T.waiting() === 1, 'the once trigger never fires again (still one waiting)');
await T.drain();
must(ran.length === 1 && ran[0] === pack.scenes.evening, `drain runs the trigger's scene (its run) through engine.runner.run: the pack's scene list itself (ran ${JSON.stringify(ran)})`);
must(T.waiting() === 0, 'after drain nothing waits');
// wear: the script in place (do); queued while a page is open, runs only on drain
T.fire('wear', {item: 'leather-armor'});
must(T.waiting() === 0, 'a wear trigger fires only for one of its items');
T.fire('wear', {item: 'shield'});
must(T.waiting() === 1 && ran.length === 1, 'a wear trigger fired while a page is open is only queued');
await T.drain();
must(ran.length === 2 && ran[1] === pack.triggers.find((t) => t.id === 'fits').do, "drain runs a trigger's do (the script written in place)");
// not once: fires each time; two at once run one after another, in pack order
T.fire('enter', {map: 'rowan-house', from: 'brindlemere'}); T.fire('enter', {map: 'rowan-house', from: 'brindlemere'});
must(T.waiting() === 2, 'a trigger without once fires every time');
let release; hold = new Promise((res) => { release = res; });
const d1 = T.drain(), d2 = T.drain();
await tick();
must(ran.length === 3, `drain runs the queued scripts one after another, each waiting for the one before (started ${ran.length - 2} of 2 so far)`);
release(); hold = null; await d1; await d2;
must(ran.length === 4 && T.waiting() === 0, `both ran, in turn; a drain while one runs does not run anything twice (ran ${ran.length - 2})`);
const empty = T.drain(); must(empty && typeof empty.then === 'function', 'drain returns a promise'); await empty;
must(ran.length === 4, 'drain with nothing queued resolves at once');
// a scene the pack lacks
pack.triggers.push({id: 'broken', on: 'enter', map: 'rowan-house', from: 'nowhere', run: 'no-such-scene'});
let threw = null; try { T.fire('enter', {map: 'rowan-house', from: 'nowhere'}); } catch (e) { threw = e; }
must(threw && /no-such-scene/.test(threw.message), `a trigger whose run names no scene of the pack throws naming it (got ${threw && threw.message})`);
} catch (e) { failed++; console.log(`FAIL step-600: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/triggers.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-600: systems/triggers.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-600' : 'PASS step-600'); process.exit(failed ? 1 : 0);
