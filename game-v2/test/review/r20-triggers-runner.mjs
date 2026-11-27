// Review 5 (talk), r20: a trigger script that throws must not lock the trigger queue (systems/triggers.js), and `run` of a scene the
// pack does not have names it (systems/runner.js). Node, fake runner and handlers. Run from the build folder: node test/review/r20-triggers-runner.mjs
import {harness, load} from './_lib.mjs';
const T = harness('r20-triggers-runner');
const {createTriggers} = await load('systems/triggers.js');
const {createRunner} = await load('systems/runner.js');
const ran = [];
const pack = {quests: {}, scenes: {}, triggers: [
  {id: 'bad', on: 'enter', map: 'a', do: [{boom: 1}]},
  {id: 'good', on: 'enter', map: 'b', do: [{ok: 1}]}]};
const engine = {content: {pack}, state: {flags: [], quests: {}, used: [], notes: {}, bag: {}},
  runner: {running: () => false, run: async (script) => { if (script[0].boom) throw new Error('boom'); ran.push(script); }}};
const tr = createTriggers(engine);
tr.fire('enter', {map: 'a', from: null});
let threw = false; try { await tr.drain(); } catch (e) { threw = /boom/.test(e.message); }
T.must(threw, 'the first drain rejects with the script\'s error (nothing swallowed)');
tr.fire('enter', {map: 'b', from: null});
let second = 'resolved'; try { await Promise.race([tr.drain(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 500))]); } catch (e) { second = e.message; }
T.must(second === 'resolved' && ran.length === 1 && ran[0][0].ok === 1, `after a failed script the next drain runs the next trigger (got ${second}, ran ${JSON.stringify(ran)})`);
T.must(tr.waiting() === 0, `the queue is empty again (waiting ${tr.waiting()})`);
// runner: run of an unknown scene names it
const rn = createRunner({scene: (id) => pack.scenes[id]}, () => true);
let msg = ''; try { await rn.run([{run: 'no-such-scene'}]); } catch (e) { msg = e.message; }
T.must(/unknown scene: "no-such-scene"/.test(msg), `run of a scene the pack lacks throws naming it (got "${msg}")`);
T.must(rn.running() === false, 'and the runner is free afterwards');
T.end();
