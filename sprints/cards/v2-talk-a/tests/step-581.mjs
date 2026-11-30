// step 581 (systems/runner.js): node plans/v2-talk-a/tests/step-581.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-581: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-581: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-talk-a/assets', rel);
const json = (rel) => JSON.parse(fs.readFileSync(asset('game/' + rel), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
const tick = () => new Promise((r) => setImmediate(r));
try {
const R = await load('systems/runner.js');
const log = [], flags = new Set(['storm-night']);
const scenes = {'p6-night': [{say: ['Night.']}, {'set-flag': 'morning'}], inner: [{say: ['Inside.']}, {run: 'p6-night'}]};
let picks = [], asked = [];
const handlers = {
  say: async (s) => { log.push('say ' + s.say.join('|')); },
  'set-flag': async (s) => { log.push('flag ' + s['set-flag']); flags.add(s['set-flag']); },
  scene: async (id) => { log.push('scene ' + id); if (!scenes[id]) throw new Error(`unknown scene: "${id}"`); return scenes[id]; },
  choice: async (step, replies) => { asked.push({step, replies}); return picks.shift(); }};
// cond as main.js gives it: a condition (or a list of them) against the flags
const cond = (when) => [].concat(when).every((c) => c.startsWith('not:') ? !flags.has(c.slice(4)) : flags.has(c));
const r = R.createRunner(handlers, cond);
// if
await r.run([{if: 'storm-night', do: [{say: ['Yes.']}], else: [{say: ['No.']}]}, {if: ['storm-night', 'not:morning'], do: [{say: ['Both.']}]}, {if: 'morning', do: [{say: ['Never.']}]}, {say: ['After.']}]);
must(same(log, ['say Yes.', 'say Both.', 'say After.']), `if runs do when its condition is true, else (or nothing when there is no else), then the script goes on (got ${JSON.stringify(log)})`);
log.length = 0;
await r.run([{if: 'morning', do: [{say: ['A.']}], else: [{say: ['B.']}, {'set-flag': 'morning'}]}, {if: 'morning', do: [{say: ['C.']}]}]);
must(same(log, ['say B.', 'flag morning', 'say C.']), `if takes else when the condition is false; a later if sees what the branch set (got ${JSON.stringify(log)})`);
flags.delete('morning'); log.length = 0;
// run
await r.run([{say: ['Before.']}, {run: 'inner'}, {say: ['Done.']}]);
must(same(log, ['say Before.', 'scene inner', 'say Inside.', 'scene p6-night', 'say Night.', 'flag morning', 'say Done.']), `run asks handlers.scene(id) for the script and runs it in place, before the next command (got ${JSON.stringify(log)})`);
must(r.running() === false, 'running() is false after a script with run and if (they do not queue behind themselves)');
must(await rejects(r.run([{run: 'nowhere'}]), /nowhere/), 'run of a scene that handlers.scene cannot give rejects (the error passes through)');
// choice
flags.delete('morning'); log.length = 0; asked = []; picks = [1];
const ch = {choice: [{say: 'Eat', do: [{say: ['You eat.']}, {'set-flag': 'fed'}]}, {say: 'Sleep', when: 'storm-night', do: [{say: ['You sleep.']}]}, {say: 'Read', when: 'morning', do: [{say: ['You read.']}]}, {say: 'Not now'}], ask: 'Well?'};
await r.run([ch, {say: ['Then.']}]);
must(asked.length === 1 && asked[0].step === ch, 'choice calls handlers.choice(step, replies) with the step itself');
must(asked[0] && same(asked[0].replies.map((x) => x.say), ['Eat', 'Sleep', 'Not now']), `replies are the step's replies whose when is true (none means true), in order (got ${JSON.stringify(asked[0] && asked[0].replies.map((x) => x.say))})`);
must(asked[0] && asked[0].replies[0] === ch.choice[0], 'replies are the reply objects themselves');
must(same(log, ['say You sleep.', 'say Then.']), `the index picked is in the replies shown: 1 is "Sleep"; its do runs, then the script goes on (got ${JSON.stringify(log)})`);
log.length = 0; picks = [2];
await r.run([ch, {say: ['Then.']}]);
must(same(log, ['say Then.']), `a reply with no do runs nothing (got ${JSON.stringify(log)})`);
picks = [7];
must(await rejects(r.run([ch]), /choice/), 'an index outside the replies rejects with a message saying "choice"');
must(r.running() === false, 'running() is false after the failed choice');
} catch (e) { failed++; console.log(`FAIL step-581: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/runner.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-581: systems/runner.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-581' : 'PASS step-581'); process.exit(failed ? 1 : 0);
