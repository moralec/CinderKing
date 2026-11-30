// step 582 (systems/runner.js): node plans/v2-talk-a/tests/step-582.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-582: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-582: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-talk-a/assets', rel);
const json = (rel) => JSON.parse(fs.readFileSync(asset('game/' + rel), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
const tick = () => new Promise((r) => setImmediate(r));
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const R = await load('systems/runner.js');
const log = [];
let gate = null; const opened = () => new Promise((res) => { gate = res; });
const handlers = {
  say: async (s) => { log.push('say ' + s.say); },
  hold: async (s) => { log.push('hold ' + s.hold); await opened(); log.push('free ' + s.hold); },
  boom: async () => { throw new Error('boom went the command'); }};
const input = F.fakeInput(); const walkMode = {name: 'walk', press() {}}; input.push(walkMode); input.log.length = 0;
const r = R.createRunner(handlers, () => true, input);
// the script mode is on top while a script runs
const pa = r.run([{hold: 'A'}, {say: 'A2'}]);
await tick();
must(input.top() === r.mode && same(input.names(), ['walk', 'script']), `while a script runs its mode is on top of the input stack (stack: ${JSON.stringify(input.names())})`);
must(typeof r.mode.busy === 'function' && r.mode.busy() === true, 'mode.busy() is true (a script is running: the game is not idle)');
let threw = null; try { r.mode.press('a'); r.mode.press('up'); } catch (e) { threw = e; }
must(!threw, 'mode.press(action) ignores keys (a command that waits for a key pushes its own mode above)');
// a script started while another runs is queued behind it
let bDone = false; const pb = r.run([{say: 'B'}]).then(() => { bDone = true; });
await tick(); await tick();
must(same(log, ['hold A']) && !bDone, `a script run while another runs does not start yet (log: ${JSON.stringify(log)})`);
gate(); await pa; await pb;
must(same(log, ['hold A', 'free A', 'say A2', 'say B']), `the queued script starts when the first has ended (log: ${JSON.stringify(log)})`);
must(same(input.log, ['push script', 'pop script']), `the mode is pushed once when running starts and popped once when the last queued script ends (got ${JSON.stringify(input.log)})`);
must(input.top() === walkMode && r.running() === false, 'afterwards the walking mode is on top again and running() is false');
// a script that fails rejects; the next queued script still runs and the mode still comes off
log.length = 0; input.log.length = 0;
const pc = r.run([{hold: 'C'}, {boom: true}, {say: 'never'}]);
const pd = r.run([{say: 'D'}]);
await tick(); gate();
let err = null; try { await pc; } catch (e) { err = e; }
await pd;
must(err && /boom/.test(err.message), `the failing script's promise rejects with its error (got ${err && err.message})`);
must(same(log, ['hold C', 'free C', 'say D']), `after a failure the next queued script runs (log: ${JSON.stringify(log)})`);
must(same(input.log, ['push script', 'pop script']) && input.top() === walkMode && r.running() === false, `the mode comes off after a failure too (got ${JSON.stringify(input.log)})`);
// three in a row: running() stays true until the last ends
log.length = 0;
const p1 = r.run([{hold: 1}]), p2 = r.run([{say: 2}]), p3 = r.run([{say: 3}]);
await tick(); gate(); await p1; 
await p2; await p3; await tick();
must(same(log, ['hold 1', 'free 1', 'say 2', 'say 3']) && r.running() === false, `queued scripts run in the order they were started (log: ${JSON.stringify(log)})`);
} catch (e) { failed++; console.log(`FAIL step-582: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/runner.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-582: systems/runner.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-582' : 'PASS step-582'); process.exit(failed ? 1 : 0);
