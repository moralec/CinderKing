// step 462 (core/story.js): node plans/v2-core-e/tests/step-462.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-462: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-462: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
const S = await load('core/story.js');
const read = (f) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-e/assets/' + f), 'utf8'));
const pack = read('prologue-pack.json'); const ST = read('prologue-states.json').states;
const st = (k) => JSON.parse(J(ST[k]));   // a fresh copy of a story state
for (const name of ["talkFor", "repliesFor", "lineFor", "thingsOn", "entryFor"]) must(typeof S[name] === 'function', `core/story.js must export ${name}`);
const thing = (id) => pack.things.find(t => t.id === id);
const on = (k, m) => S.thingsOn(pack, m, st(k));
let t = on('start', 'brindlemere');
must(J(t.map(x => x.id)) === J(['oak-shield', 'moonpetal-draught', 'brass-key']), `thingsOn: the three finds on brindlemere, in pack order (got ${J(t.map(x => x.id))})`);
must(J(t[0]) === J({id: 'oak-shield', spot: 'reeds', sprite: 'ui:shield', solid: true}), `thingsOn: {id, spot, sprite, solid} with solid true by default (got ${J(t[0])})`);
must(t[1].solid === false && t[1].spot === 'north-grass', 'thingsOn: solid false when the thing says so');
t = on('one-found', 'brindlemere');
must(t.length === 3 && t[2].sprite === null && t[0].sprite === 'ui:shield' && t[1].sprite === 'ui:bottle', 'thingsOn: a found thing (used) keeps its place but its sprite is null; the others still show');
t = on('key-given', 'brindlemere');
must(t.every(x => x.sprite === null), 'thingsOn: no sprites once the quest is done (show is false)');
t = on('start', 'rowan-house');
must(J(t.map(x => x.id)) === J(['fathers-chest', 'hearth', 'bed']) && t.every(x => x.sprite === null && x.solid === true), 'thingsOn: things with no sprite give sprite null (the chest, the hearth, the bed)');
must(J(on('start', 'fenn-store')) === '[]', 'thingsOn: [] for a map with no things');
const first = (id, k) => { const e = S.entryFor(thing(id), st(k), pack.quests); return e && e.pages && e.pages[0] && e.pages[0].text; };
must(first('oak-shield', 'start') === "Someone's things. Orwyn will know whose.", 'entryFor: the shield before the mission (stage 0)');
must(first('oak-shield', 'seeking') === "Orwyn's oak shield, half in the reeds.", 'entryFor: the shield during the search (its once entry)');
must(first('oak-shield', 'one-found') === "Orwyn's oak shield, half in the reeds.", 'entryFor: another thing being used does not use up the shield');
must(S.entryFor(thing('brass-key'), st('one-found'), pack.quests) === null, 'entryFor: a used once entry never answers again (the key, found already: null)');
must(/^The key turns stiffly/.test(first('fathers-chest', 'key-given')), 'entryFor: the chest opens with the key when the quest is done');
must(/^Empty, but for the smell/.test(first('fathers-chest', 'chest')), 'entryFor: the chest is empty once opened (its first entry)');
must(S.entryFor(thing('fathers-chest'), st('seeking'), pack.quests) === null, 'entryFor: null when no entry is true (the chest during the search)');
must(first('bed', 'storm') === 'Go to sleep?' && S.entryFor(thing('bed'), st('morning')) === null, 'entryFor: the bed on the storm night only (quests may be left out)');
const keep = J(ST['seeking']); S.thingsOn(pack, 'brindlemere', ST['seeking']); S.entryFor(thing('oak-shield'), ST['seeking'], pack.quests);
must(J(ST['seeking']) === keep, 'thingsOn and entryFor must not change the state');
} catch (e) { failed++; console.log(`FAIL step-462: ${e && e.message}`); }
// the engine rule for core/: no browser things, no Phaser, named exports only; imports only cond.js and state.js
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/story.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-462: core/story.js must not use Phaser, window, document or a default export (engine rule D0)'); }
for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) if (!['./cond.js', './state.js'].includes(m[1])) { failed++; console.log(`FAIL step-462: core/story.js may import only ./cond.js and ./state.js (found ${m[1]})`); }
if (!/from\s+['"]\.\/cond\.js['"]/.test(src)) { failed++; console.log("FAIL step-462: core/story.js must import cond from './cond.js'"); }
console.log(failed ? 'FAIL step-462' : 'PASS step-462'); process.exit(failed ? 1 : 0);
