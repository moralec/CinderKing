// step 460 (core/story.js): node plans/v2-core-e/tests/step-460.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-460: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-460: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
const S = await load('core/story.js');
const read = (f) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-e/assets/' + f), 'utf8'));
const pack = read('prologue-pack.json'); const ST = read('prologue-states.json').states;
const st = (k) => JSON.parse(J(ST[k]));   // a fresh copy of a story state
for (const name of ["talkFor", "repliesFor"]) must(typeof S[name] === 'function', `core/story.js must export ${name}`);
const thing = (id) => pack.things.find(t => t.id === id);
const g0 = (t) => t && t.greet && t.greet[0];
must(g0(S.talkFor(pack, 'orwyn', st('start'))) === "Rowan, lad. Good, you're up.", "talkFor: Orwyn at stage 0 gives the hand-over talk (the first true talk)");
must(g0(S.talkFor(pack, 'orwyn', st('seeking'))) === 'How are you getting on, lad?', 'talkFor: Orwyn at stage 1 gives the active:lost-things talk');
must(g0(S.talkFor(pack, 'orwyn', st('all-found'))) === "All three. You're quicker than your father was at your age.", 'talkFor: Orwyn at stage 4 gives the stage:lost-things:4 talk, not the later active one');
must(g0(S.talkFor(pack, 'orwyn', st('key-given'))) === "Go on, lad. The chest won't open itself.", 'talkFor: Orwyn when lost-things is done');
must(g0(S.talkFor(pack, 'orwyn', st('morning'))) === 'Morning, lad. You heard it too, then.', 'talkFor: Orwyn in the morning (his first talk, listed before the done one)');
must(S.talkFor(pack, 'orwyn', st('empty')) === null, 'talkFor: null when no talk of that person is true (Orwyn with the quest off)');
must(S.talkFor(pack, 'nobody', st('start')) === null, 'talkFor: null for a person with no talks');
must(g0(S.talkFor(pack, 'pella-thrushcombe', st('start'))) === 'Morning, Rowan. Up early, for once.', 'talkFor: a talk with no when is true (Pella at the start)');
must(g0(S.talkFor(pack, 'pella-thrushcombe', st('key-given'))) === 'A key? To what? ...Go on, then, don\'t keep a girl guessing.', 'talkFor: Pella when lost-things is done');
const pella = pack.talks['pella-thrushcombe'][1];
const says = (k) => S.repliesFor(pella, st(k), pack.quests).map(r => r.say);
must(J(says('start')) === J(["What's that noise downstairs?", 'Anything to eat?', 'See you, Pella']), `repliesFor: Pella at stage 0 has three replies, no fourth (got ${J(says('start'))})`);
for (const k of ['seeking', 'one-found']) {
  const r = S.repliesFor(pella, st(k), pack.quests);
  must(r.length === 4 && r[2].say === "Seen anything of Orwyn's?" && /^A little bottle\?/.test(r[2].pages[0]) && r[3].say === 'See you, Pella', `repliesFor: Pella's fourth reply (the bottle) shows at stages 1-3, in its place (state ${k})`);
}
const r4 = S.repliesFor(pella, st('all-found'), pack.quests);
must(r4.length === 4 && /^Found them all\?/.test(r4[2].pages[0]), "repliesFor: at stage 4 the bottle reply is gone and the stage-4 one shows");
must(S.repliesFor(pella, st('seeking'))[2] === pella.replies[2], 'repliesFor returns the same reply objects, and quests may be left out');
const active = pack.talks.orwyn[4];
must(S.repliesFor(active, st('seeking'), pack.quests).length === 3, 'repliesFor: the Hollis reply is hidden without the hollis-tale flag');
const ht = st('seeking'); ht.flags.push('hollis-tale');
must(S.repliesFor(active, ht, pack.quests).length === 4, 'repliesFor: the Hollis reply shows with the hollis-tale flag');
must(J(S.repliesFor(pack.talks.orwyn[2], st('start'), pack.quests)) === '[]', 'repliesFor: a talk with no replies gives []');
const ch = {replies: [{say: 'East', when: 'chapter-1'}]};
must(S.repliesFor(ch, st('chapter-1'), pack.quests).length === 1 && S.repliesFor(ch, st('morning'), pack.quests).length === 0, 'repliesFor passes quests to cond (chapter-1 is true only once the crypt quest is past stage 0)');
const before = st('seeking'); const keep = J(before); S.talkFor(pack, 'pella-thrushcombe', before); S.repliesFor(pella, before, pack.quests);
must(J(before) === keep, 'talkFor and repliesFor must not change the state');
} catch (e) { failed++; console.log(`FAIL step-460: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only; imports only cond.js and state.js
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/story.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-460: core/story.js must not use Phaser, window, document or a default export (engine rule D0)'); }
for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) if (!['./cond.js', './state.js'].includes(m[1])) { failed++; console.log(`FAIL step-460: core/story.js may import only ./cond.js and ./state.js (found ${m[1]})`); }
if (!/from\s+['"]\.\/cond\.js['"]/.test(src)) { failed++; console.log("FAIL step-460: core/story.js must import cond from './cond.js'"); }
console.log(failed ? 'FAIL step-460' : 'PASS step-460'); process.exit(failed ? 1 : 0);
