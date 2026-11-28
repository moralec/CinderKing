// step 833 (systems/talk.js: say rejects again when a page cannot be drawn): node plans/v2-say-errors/tests/step-833.mjs   (in the build folder; exit 0 = pass)
// Node: the real talk box on the build folder's data, with stand-ins (tests/fakes.mjs). Card V2PP2 made `say` catch every error so that
// B could leave a page; since then an unknown speaker, an unknown mood or a page too long for the box never settles (the step-583 check
// of card V2TA froze). This step: such a `say` rejects naming the problem, as before, and B with {skip: true} still resolves false.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-833: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-833: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-833: the test froze (a say never settled)'); process.exit(1); }, 20000);
try {
const {mkEngine, F} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-say-errors/tests/engine.mjs')).href);
const {createTalk} = await load('systems/talk.js');
const flush = async () => { for (let i = 0; i < 12; i++) await F.flush(); };
// settles within the flushes: {state: 'resolved', value} | {state: 'rejected', message} | {state: 'pending'}
// watch(p): an object that becomes the promise's outcome in place; outcome(p): watch, flush, then the outcome
function watch(p) { const st = {state: 'pending'}; p.then((v) => Object.assign(st, {state: 'resolved', value: v}), (e) => Object.assign(st, {state: 'rejected', message: String(e && e.message)})); return st; }
async function outcome(p) { const st = watch(p); await flush(); return st; }
const cases = [
  [['Hi.'], 'nobody-here', null, /nobody-here/, 'an unknown speaker'],
  [['Hi.'], 'orwyn', 'angry', /angry/, 'a mood the person does not have'],
  [[Array(40).fill('A very long sentence goes on.').join(' ')], 'orwyn', null, /fit/, 'a page that does not fit the box'],
];
for (const skip of [false, true]) for (const [pages, who, mood, re, what] of cases) {
  const e = await mkEngine(); const t = createTalk(e);
  const st = await outcome(skip ? t.say(pages, who, mood, {skip: true}) : t.say(pages, who, mood));
  must(st.state === 'rejected' && re.test(st.message), `${what}${skip ? ' (with {skip: true})' : ''}: say rejects naming it (got ${JSON.stringify(st)})`);
  must(!t.open() && e.input.names().join() === 'walk' && e.draw.live().filter((h) => h.layer === 'box').length === 0,
    `${what}${skip ? ' (with {skip: true})' : ''}: after it the box is closed and its key mode popped (modes ${JSON.stringify(e.input.names())})`);
  // and the box opens again for the next say
  const r2 = watch(t.say(['Go on.'], 'orwyn')); await flush(); e.input.press('a'); await flush();
  must(r2.state === 'resolved' && r2.value === true, `${what}: the next say works (got ${JSON.stringify(r2)})`);
}
// an error on the SECOND page (the first drew): rejects too, after A turned the first
{
  const e = await mkEngine(); const t = createTalk(e);
  let st = {state: 'pending'}; t.say(['Fine.', Array(40).fill('A very long sentence goes on.').join(' ')], 'orwyn', null, {skip: true})
    .then((v) => { st = {state: 'resolved', value: v}; }, (x) => { st = {state: 'rejected', message: String(x && x.message)}; });
  await flush(); e.input.press('a'); await flush();
  must(st.state === 'rejected' && /fit/.test(st.message) && !t.open(), `an error on the second page rejects and closes the box (got ${JSON.stringify(st)})`);
}
// B with {skip: true} still leaves (step 830), and A to the end still resolves true
{
  const e = await mkEngine(); const t = createTalk(e);
  const r = watch(t.say(['One.', 'Two.'], 'orwyn', null, {skip: true})); await flush(); e.input.press('b'); await flush();
  must(r.state === 'resolved' && r.value === false && !t.open(), `B with {skip: true} resolves false (got ${JSON.stringify(r)})`);
  const e2 = await mkEngine(); const t2 = createTalk(e2);
  const r2 = watch(t2.say(['One.', 'Two.'], 'orwyn')); await flush(); e2.input.press('a'); await flush(); e2.input.press('a'); await flush();
  must(r2.state === 'resolved' && r2.value === true, `A to the end resolves true (got ${JSON.stringify(r2)})`);
}
} catch (e) { failed++; console.log(`FAIL step-833: ${e && e.stack}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-833' : 'PASS step-833'); process.exit(failed ? 1 : 0);
