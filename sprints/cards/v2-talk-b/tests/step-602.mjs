// step 602 (systems/walk.js): node plans/v2-talk-b/tests/step-602.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-602: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-602: ${msg}`); } };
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
const putAt = (x, y, f) => e.actors.put('rowan', x, y, f);
const pressA = async () => { log.length = 0; e.said.length = 0; await walk.mode.press('a'); };
const says = () => log.filter((l) => l.startsWith('say ') || l.startsWith('choose '));
// Elder Maren: plain lines, one page a press, in turn
await putAt(8, 18, 'left');
await pressA();
must(log.includes('face elder-maren right'), `the person turns to face Rowan (log: ${JSON.stringify(log.filter((l) => l.startsWith('face')))})`);
must(same(says(), ['say elder-maren/-: Brindlemere has stood by its pond for three hundred years.']), `a talk with turn: true says one page, its first (log: ${JSON.stringify(says())})`);
must(e.said[0] && e.said[0].running === true, 'the page is said as a script through engine.runner.run');
must(e.state.seen.lines['elder-maren'] === 1, `the next turn is kept in the state (setTurn: ${JSON.stringify(e.state.seen.lines)})`);
await pressA();
must(same(says(), ['say elder-maren/-: Orwyn was looking for you, Rowan. Down by the water.']), `the next A says the next page (log: ${JSON.stringify(says())})`);
await pressA();
must(says()[0] === 'say elder-maren/-: Brindlemere has stood by its pond for three hundred years.', 'after the last page it starts again from the first');
must(log.some((l) => l.startsWith('places ')), 'after a talk the walk refreshes (places, things, light worked out again)');
// Pella, the quest hand-over: a talk with no replies says its greeting (in its mood), then runs its do
St.moveQuest(e.state, 'lost-things', 'on');
await putAt(11, 26, 'left');
await pressA();
must(log.includes('face pella-thrushcombe right'), 'Pella turns to face him');
must(same(says(), ["say pella-thrushcombe/worried: Rowan! Orwyn's lost his things in the wind. | Go and help him look, would you?", 'say -/-: (Quest added: Lost Things)']), `a talk with no replies: all its greeting pages in one say with who and the talk's mood, then its do (log: ${JSON.stringify(says())})`);
must(St.questStage(e.state, 'lost-things') === 1, 'the do moved the quest');
// Pella's replies: an answer returns to the replies under its last page; a reply with do runs it; leave ends the talk
e.picks = [1, 0];
await pressA();
const R4 = "What's that noise downstairs? / Anything to eat? / Seen anything of Orwyn's? / See you, Pella", R3 = "What's that noise downstairs? / Seen anything of Orwyn's? / See you, Pella";
const want = [
  `choose pella-thrushcombe/-: Morning, Rowan. Up early, for once. [${R4}] -> 1`,
  "say pella-thrushcombe/happy: Bread and a heel of cheese. On the house... this once. | (You eat at the bar. It's good.)",
  `choose pella-thrushcombe/-: Morning, Rowan. Up early, for once. [${R3}] -> 0`,
  `choose pella-thrushcombe/worried: Rats. Big ones, by the sound of it. Don't you go down there; I'll deal with it. [${R3}] -> 2`,
  "say pella-thrushcombe/-: Orwyn was in early, grumbling about the wind. He'll want you."];
const got = says();
must(got[0] === want[0], `the greeting's last page is the ask of the replies whose when is true (got ${got[0]})`);
must(got[1] === want[1], `a reply with do: all its pages are said, in the reply's mood (got ${got[1]})`);
must(e.state.flags.includes('fed'), "then its do runs (set-flag fed)");
must(got[2] === want[2], `after a reply with do the replies come back under the greeting's last page, worked out again ("Anything to eat?" is gone: not:fed) (got ${got[2]})`);
must(got[3] === want[3], `a reply with neither do nor leave: the replies come back under its last page, in its mood (got ${got[3]})`);
must(got[4] === want[4] && got.length === 5, `a leave reply ("See you, Pella", picked with B): its pages, then the talk ends (got ${JSON.stringify(got.slice(4))})`);
must(walk.busy() === false && e.runner.running() === false, 'afterwards busy() and running() are false');
// a greeting of two pages with replies: the first page is said, the replies sit under the second
const t2 = e.content.pack.talks['pella-thrushcombe'][1]; t2.greet = ['Morning, Rowan.', 'Up early, for once.'];
e.picks = [];
await pressA();
must(same(says().slice(0, 2), ['say pella-thrushcombe/-: Morning, Rowan.', `choose pella-thrushcombe/-: Up early, for once. [${R3}] -> 2`]), `a greeting of several pages: all but the last said, the last is the ask (log: ${JSON.stringify(says().slice(0, 2))})`);
// a reply list where no reply is true: just the pages
t2.replies.forEach((r) => { r.when = 'morning'; });
await pressA();
must(same(says(), ['say pella-thrushcombe/-: Morning, Rowan. | Up early, for once.']), `when none of the replies is true the greeting is said and the talk ends (log: ${JSON.stringify(says())})`);
// a person with no talk
e.content.pack.talks['elder-maren'] = [];
await putAt(8, 18, 'left'); await pressA();
must(says().length === 0 && walk.busy() === false, 'a person with no true talk: nothing is said');
} catch (e) { failed++; console.log(`FAIL step-602: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/walk.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-602: systems/walk.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-602' : 'PASS step-602'); process.exit(failed ? 1 : 0);
