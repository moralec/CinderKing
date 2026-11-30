// step 603 (systems/walk.js): node plans/v2-talk-b/tests/step-603.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-603: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-603: ${msg}`); } };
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
const within = (p, ms = 3000) => Promise.race([p.then(() => 'done', (err) => 'error: ' + err.message), new Promise((r) => setTimeout(() => r('timeout'), ms))]);
must(typeof walk.mode.busy === 'function', 'the walking mode has busy() (the hook reads it for idle)');
log.length = 0;
await walk.enter('brindlemere#rowan', null);
must(log[0] === 'fade out' && log[log.length - 1] === 'fade in' && log.filter((l) => l === 'fade in').length === 1, `entering with no trigger: as before, one fade out and one fade in at the end (log: ${JSON.stringify(log)})`);
// the trigger on coming home from the house, once the chest is open: its scene runs under black
St.setFlag(e.state, 'chest-opened');
log.length = 0;
const r1 = await within(walk.enter('brindlemere#rowan', 'rowan-house'));
must(r1 === 'done', `enter resolves (${r1})`);
const iPut = log.findIndex((l) => l.startsWith('put rowan')), iSay = log.indexOf('say -/-: (The sun is going down over the pond.)'), iIn = log.indexOf('fade in');
must(iSay > iPut, `the enter trigger's scene runs after Rowan is put on the map (log: ${JSON.stringify(log)})`);
must(iIn > iSay && log.filter((l) => l === 'fade in').length === 1, `under black: the screen fades in only when the scene says so (its fade in), not before, and not twice (log: ${JSON.stringify(log)})`);
must(log.indexOf('overlay #101a40') > iPut && log.indexOf('overlay #101a40') < iSay, "the scene's own commands run in order (its overlay first)");
must(e.state.flags.includes('evening') && e.state.used.includes('home-again'), 'the scene changed the state; the once trigger is used');
must(log.slice(iSay).some((l) => l.startsWith('places ')), 'after the trigger scripts the walk refreshes');
must(walk.busy() === false && e.runner.running() === false, 'afterwards busy() and running() are false');
// once: not again
log.length = 0; await walk.enter('brindlemere#rowan', 'rowan-house');
must(!log.some((l) => l.startsWith('say ')), 'a once trigger does not run again');
// a scene that does not fade in: the walk fades in after it
e.state.used = []; e.content.pack.scenes.evening = [{say: [{text: 'Dusk.'}]}];
log.length = 0; await walk.enter('brindlemere#rowan', 'rowan-house');
must(log.indexOf('say -/-: (Dusk.)') >= 0 && log.indexOf('fade in') > log.indexOf('say -/-: (Dusk.)') && log.filter((l) => l === 'fade in').length === 1, `when the trigger's script ends still black, the walk fades in once (log: ${JSON.stringify(log)})`);
// travel inside a script: the trigger of the map it reaches runs after that script ends, never in the middle of it
e.state.used = [];
await walk.enter('rowan-house#door', 'brindlemere');
e.content.pack.things[1].says = [{pages: [{text: 'Off you go.'}], do: [{travel: 'brindlemere#rowan'}, {say: [{text: 'Still the chest script.'}]}]}];
await e.actors.put('rowan', 2, 5, 'left');
log.length = 0;
const r2 = await within(walk.mode.press('a'));
must(r2 === 'done', `a script that travels to a map with a trigger ends (no waiting on itself): ${r2}`);
const s = log.filter((l) => l.startsWith('say ') || l.startsWith('load '));
must(same(s, ['say -/-: (Off you go.)', 'load brindlemere', 'say -/-: (Still the chest script.)', 'say -/-: (Dusk.)']), `the trigger fired by the travel runs after the script that travelled (log: ${JSON.stringify(s)})`);
must(e.map.current().id === 'brindlemere' && walk.busy() === false && e.runner.running() === false, 'he is in the village and nothing is running');
// a trigger waiting when a key comes (a wear trigger fired while a page was open): the key runs it and does nothing else
e.content.pack.triggers.push({id: 'fits', on: 'wear', items: ['shield'], once: true, do: [{say: [{text: 'It fits. Almost.'}]}]});
e.triggers.fire('wear', {item: 'shield'});
await e.actors.put('rowan', 43, 33, 'down'); log.length = 0;
await walk.mode.press('left');
must(log.includes('say -/-: (It fits. Almost.)') && !log.includes('face rowan left') && !log.some((l) => l.startsWith('step')), `a press while triggers wait drains them and does not turn or step (log: ${JSON.stringify(log)})`);
must(e.triggers.waiting() === 0, 'nothing waits afterwards');
log.length = 0; await walk.mode.press('left');
must(log.includes('face rowan left'), 'the next press walks as usual');
} catch (e) { failed++; console.log(`FAIL step-603: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/walk.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-603: systems/walk.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-603' : 'PASS step-603'); process.exit(failed ? 1 : 0);
