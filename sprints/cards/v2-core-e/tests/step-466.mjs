// step 466 (core/story.js): node plans/v2-core-e/tests/step-466.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-466: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-466: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
const S = await load('core/story.js');
const read = (f) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-e/assets/' + f), 'utf8'));
const pack = read('prologue-pack.json'); const ST = read('prologue-states.json').states;
const st = (k) => JSON.parse(J(ST[k]));   // a fresh copy of a story state
for (const name of ["talkFor", "repliesFor", "lineFor", "thingsOn", "entryFor", "placesOn", "gateFor", "closedBlocks", "lockFor", "lightFor", "journal"]) must(typeof S[name] === 'function', `core/story.js must export ${name}`);
const thing = (id) => pack.things.find(t => t.id === id);
const T = (q) => pack.journal.find(e => e.when === q).text;
let j = S.journal(pack, st('start'));
// changed 27 Nov (author: "Quest lost things is appearing before you get any quests"): a quest on at stage 0 is not listed until its first advance
must(J(j) === J({now: null, quests: []}), `journal at the start: no line yet; lost-things (on, stage 0, not given yet) and the crypt quest (off) are left out (got ${J(j)})`);
j = S.journal(pack, st('one-found'));
must(j.now === T('stage:lost-things:1-3') && j.quests[0].text === T('stage:lost-things:1-3'), 'journal during the search: now and the quest text are the stage 1-3 entry');
must(J(j.quests[0].notes) === J(['I found the key.']), 'journal: the notes so far');
j = S.journal(pack, st('all-found'));
must(J(j.quests[0].notes) === J(['I found the key.', 'I found the shield.', 'I found the draught.']), `journal: the notes in the order found, not sorted (got ${J(j.quests[0].notes)})`);
must(j.quests[0].text === T('stage:lost-things:4'), 'journal: the stage 4 text');
j = S.journal(pack, st('key-given'));
must(j.now === T('done:lost-things') && j.quests[0].status === 'done' && j.quests[0].text === T('done:lost-things'), 'journal once the quest is done: status done, the done entry');
must(S.journal(pack, st('storm')).now === T('storm-night'), 'journal on the storm night: the storm line (the first true entry)');
must(S.journal(pack, st('morning')).now === T('morning'), 'journal in the morning: the morning line');
j = S.journal(pack, st('chapter-1'));
must(j.now === T('stage:the-restless-crypt:1'), 'journal in chapter 1: the crypt line comes first');
must(J(j.quests.map(q => [q.id, q.status])) === J([['lost-things', 'done'], ['the-restless-crypt', 'on']]), `journal: one item per quest that is not off, in the pack's order (got ${J(j.quests.map(q => [q.id, q.status]))})`);
must(j.quests[1].name === 'The Restless Crypt' && j.quests[1].text === T('stage:the-restless-crypt:1') && J(j.quests[1].notes) === '[]', 'journal: the crypt quest with its name, text and no notes');
must(J(S.journal(pack, st('empty'))) === J({now: null, quests: []}), 'journal of an empty state: {now: null, quests: []}');
const s = st('all-found'); S.journal(pack, s).quests[0].notes.push('x');
must(s.notes['lost-things'].length === 3, 'journal: notes is a copy (changing it does not change the state)');
} catch (e) { failed++; console.log(`FAIL step-466: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only; imports only cond.js and state.js
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/story.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-466: core/story.js must not use Phaser, window, document or a default export (engine rule D0)'); }
for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) if (!['./cond.js', './state.js'].includes(m[1])) { failed++; console.log(`FAIL step-466: core/story.js may import only ./cond.js and ./state.js (found ${m[1]})`); }
if (!/from\s+['"]\.\/cond\.js['"]/.test(src)) { failed++; console.log("FAIL step-466: core/story.js must import cond from './cond.js'"); }
console.log(failed ? 'FAIL step-466' : 'PASS step-466'); process.exit(failed ? 1 : 0);
