// step 601 (systems/walk.js): node plans/v2-talk-b/tests/step-601.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-601: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-601: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-talk-b/assets', rel);
const json = (rel) => JSON.parse(fs.readFileSync(asset('game/' + rel), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
const tick = () => new Promise((r) => setImmediate(r));
try {
const {walkEngine} = await import(pathToFileURL(asset('../tests/walkfix.mjs')).href);
const W = await load('systems/walk.js');
const {e, St, log} = await walkEngine();
const walk = e.walk = W.createWalk(e);
await walk.enter('brindlemere#rowan', null);
e.hud = {refresh: async () => { log.push('hud'); }};
const putAt = (x, y, f) => e.actors.put('rowan', x, y, f);
const pressA = async () => { log.length = 0; e.said.length = 0; const r = walk.mode.press('a'); must(r && typeof r.then === 'function', "press('a') returns a promise"); await r; };
const says = () => log.filter((l) => l.startsWith('say ') || l.startsWith('choose '));
// the coin in the reeds: pages, then its do (a give: the received line), once
await putAt(29, 30, 'up');
await pressA();
must(same(says(), ['say -/-: (A coin, half in the mud.)', 'say -/-: (Rowan received 1 gp.)']), `A facing a thing runs its first true entry: its pages, then its do (log: ${JSON.stringify(says())})`);
must(e.said[0] && e.said[0].running === true, 'the entry runs as a script through engine.runner.run (the runner is running while its pages are said)');
must(e.said[0] && e.said[0].busy === true, 'busy() is true while the script runs');
must(e.state.gold === 16, `the do changed the state (gold 15 + 1 = ${e.state.gold})`);
must(e.state.used.includes('lost-coin'), `a once entry marks the thing used (used: ${JSON.stringify(e.state.used)})`);
const lastThings = log.filter((l) => l.startsWith('things ')).pop();
must(lastThings === 'things lost-coin', `after the script the walk refreshes: the coin is no longer drawn (its show is not:used:lost-coin) (got ${lastThings})`);
must(log.lastIndexOf('hud') > log.findIndex((l) => l.startsWith('say ')), 'refresh also refreshes the HUD (engine.hud.refresh) when the engine has one: the gold changed');
must(walk.busy() === false && e.runner.running() === false, 'afterwards busy() and running() are false');
await pressA();
must(same(says(), ['say -/-: (Just mud now.)']), `the once entry never answers again: the next true entry does (log: ${JSON.stringify(says())})`);
// facing nothing, and facing an empty cell beside a thing
await putAt(29, 31, 'up'); await pressA();
must(says().length === 0, 'A facing an empty cell does nothing');
await putAt(29, 30, 'down'); await pressA();
// since V2AR (28 Nov, the author: things are found from "any square on the grid adjacent to it"): facing away, the coin beside
// him still answers: he turns to it
must(same(says(), ['say -/-: (Just mud now.)']), `A facing away from a thing beside him: he turns to it and it answers (log: ${JSON.stringify(says())})`);
// the chest in his house: pages, then a choice whose ask is the last page
await walk.enter('rowan-house#door', 'brindlemere');
await putAt(2, 5, 'left');
e.picks = [0]; await pressA();
must(same(says(), ['say -/-: (Father\'s old chest.)', 'choose -/-: (Open it?) [Yes / Not now] -> 0', 'say -/-: (The lid creaks open. It is empty.)']), `an entry with a choice: the pages but the last are said, the last is the choice's ask, the reply picked runs its do (log: ${JSON.stringify(says())})`);
must(e.state.flags.includes('chest-opened'), 'the reply\'s set-flag ran');
await pressA();
must(same(says(), ['say -/-: (Empty, but for the smell of cedar.)']), `the next A gives the entry that is true now (log: ${JSON.stringify(says())})`);
e.state.flags = []; e.picks = [];
await pressA();
must(same(says(), ['say -/-: (Father\'s old chest.)', 'choose -/-: (Open it?) [Yes / Not now] -> 1']) && !e.state.flags.includes('chest-opened'), `B (the last reply, "Not now", which has no do) runs nothing more (log: ${JSON.stringify(says())})`);
// a choice with its own ask: all the pages are said first
e.content.pack.things[1].says[1].ask = {text: 'Well?'};
await pressA();
must(same(says(), ['say -/-: (Father\'s old chest.) | (Open it?)', 'choose -/-: (Well?) [Yes / Not now] -> 1']), `an entry with ask: every page is said, then the choice under the ask (log: ${JSON.stringify(says())})`);
delete e.content.pack.things[1].says[1].ask;
// a thing with no true entry
e.content.pack.things[1].says = [{when: 'morning', pages: [{text: 'Later.'}]}];
await pressA();
must(says().length === 0 && walk.busy() === false, 'a thing with no true entry: nothing happens');
// keys while busy
e.content.pack.things[1].says = [{pages: [{text: 'Slow.'}]}];
let release; const slow = new Promise((r) => { release = r; }); const say0 = e.talk.say; e.talk.say = async (...a) => { await slow; return say0(...a); };
log.length = 0; const pa = walk.mode.press('a'); await tick();
const pb = walk.mode.press('a'); await pb;
release(); await pa; e.talk.say = say0;
must(log.filter((l) => l.startsWith('say ')).length === 1, 'a press while busy (a script running) is ignored');
// arrows still walk (part 1 kept)
await putAt(5, 5, 'up'); log.length = 0; await walk.mode.press('down');
must(log.includes('face rowan down'), 'the arrows still turn and walk (part 1 is kept)');
} catch (e) { failed++; console.log(`FAIL step-601: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/walk.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-601: systems/walk.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-601' : 'PASS step-601'); process.exit(failed ? 1 : 0);
