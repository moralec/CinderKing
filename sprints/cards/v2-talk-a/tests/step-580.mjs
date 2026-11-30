// step 580 (systems/runner.js): node plans/v2-talk-a/tests/step-580.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-580: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-580: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-talk-a/assets', rel);
const json = (rel) => JSON.parse(fs.readFileSync(asset('game/' + rel), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
const tick = () => new Promise((r) => setImmediate(r));
try {
const R = await load('systems/runner.js');
must(typeof R.createRunner === 'function', 'systems/runner.js must export createRunner');
// handlers that record when each command starts and ends; "slow" waits a few turns of the event loop before it ends
const log = [];
const slow = async (step) => { log.push('start ' + step.slow); for (let i = 0; i < 5; i++) await tick(); log.push('end ' + step.slow); };
const handlers = {slow, say: async (step) => { log.push('say ' + step.say.join('|') + (step.who ? ' by ' + step.who : '')); }, 'set-flag': (step) => { log.push('flag ' + step['set-flag']); }};
const r = R.createRunner(handlers, () => true);
must(r && typeof r.run === 'function' && typeof r.running === 'function', 'createRunner returns {run, running, mode}');
must(r.mode && r.mode.name === 'script' && typeof r.mode.press === 'function', `mode is {name: 'script', press} (got ${JSON.stringify(r.mode && r.mode.name)})`);
must(r.running() === false, 'running() is false before any script');
const steps = [{slow: 'a'}, {say: ['Hello.'], who: 'orwyn'}, {slow: 'b'}, {'set-flag': 'morning'}];
const p = r.run(steps);
must(p && typeof p.then === 'function', 'run(steps) returns a promise');
await tick();
must(r.running() === true, 'running() is true while a script runs');
await p;
must(same(log, ['start a', 'end a', 'say Hello. by orwyn', 'start b', 'end b', 'flag morning']), `commands run in order, each waiting for the one before to end (got ${JSON.stringify(log)})`);
must(r.running() === false, 'running() is false again when the script has ended');
// each handler gets the step object itself
let got = null; const r2 = R.createRunner({wait: async (s) => { got = s; }}, () => true);
const w = {wait: 1200}; await r2.run([w]);
must(got === w, 'a handler is called with the step object itself');
// an unknown command: the promise rejects naming the word, and the commands after it do not run
log.length = 0;
must(await rejects(r.run([{'set-flag': 'x'}, {dance: 'jig'}, {'set-flag': 'y'}]), /unknown command/) , 'an unknown command rejects with "unknown command"');
log.length = 0; let msg = ''; try { await r.run([{dance: 'jig'}, {'set-flag': 'y'}]); } catch (e) { msg = e.message; }
must(/"dance"/.test(msg) && !log.includes('flag y'), `the error names the word ("dance") and the steps after it do not run (got "${msg}", log ${JSON.stringify(log)})`);
must(r.running() === false, 'after a script fails, running() is false');
must(await rejects(r.run('say hello'), /script/), 'run() of something that is not a list rejects with a message saying "script"');
const empty = r.run([]); await empty;
must(r.running() === false, 'an empty script resolves at once');
} catch (e) { failed++; console.log(`FAIL step-580: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/runner.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-580: systems/runner.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-580' : 'PASS step-580'); process.exit(failed ? 1 : 0);
