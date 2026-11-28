// step 830 (systems/talk.js: say can be left with B): node plans/v2-prologue-pass/tests/step-830.mjs   (in the build folder; exit 0 = pass)
// Node: the real talk box on the build folder's data, with stand-ins for the screen, drawing, text and input (tests/fakes.mjs).
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-830: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-830: ${msg}`); } };
try {
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/talk.js'), 'utf8');
must(!/\b(Phaser|window|document)\b/.test(src) && !/export\s+default/.test(src), 'systems/talk.js: named exports only, no Phaser, window or document');
const {mkEngine, F} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-prologue-pass/tests/engine.mjs')).href);
const {createTalk} = await load('systems/talk.js');
must(typeof createTalk === 'function', 'systems/talk.js still exports createTalk');
const flush = async () => { for (let i = 0; i < 12; i++) await F.flush(); };
// the words in the box now (the name row left out), top to bottom
const words = (e) => e.text.live().filter((h) => h.visible && h.layer === 'box' && h.str !== '' && h.str !== 'Orwyn' && h.str !== 'Old Hollis').sort((a, b) => a.y - b.y || a.x - b.x).map((h) => h.str).join(' ');
const boxes = (e) => e.draw.live().filter((h) => h.layer === 'box').length;
const PAGES = ['Three hundred years ago.', 'What they don\'t know is Sir Cador.', 'Walked.'];
async function run(opts, keys) {
  const e = await mkEngine(); const t = createTalk(e);
  const p = opts === undefined ? t.say(PAGES, 'orwyn') : t.say(PAGES, 'orwyn', null, opts);
  let st = {done: false}; p.then((v) => { st = {done: true, value: v}; }, (err) => { st = {done: true, error: err}; });
  const seen = []; await flush(); seen.push(words(e));
  for (const k of keys) { e.input.press(k); await flush(); seen.push(st.done ? null : words(e)); }
  return {e, t, st, seen};
}
// 1. as today: A turns every page; B does nothing (the page stays, say does not resolve); say resolves true when the last page is turned
let r = await run(undefined, ['b', 'a', 'b', 'a', 'a']);
must(r.seen[0] === PAGES[0] && r.seen[1] === PAGES[0], `without {skip: true}, B leaves the page as it is (got ${JSON.stringify(r.seen.slice(0, 2))})`);
must(r.seen[2] === PAGES[1] && r.seen[3] === PAGES[1] && r.seen[4] === PAGES[2], `A turns the pages, B still does nothing (got ${JSON.stringify(r.seen)})`);
must(r.st.done && !r.st.error && r.st.value === true, `say resolves true when the last page is turned with A (got ${JSON.stringify(r.st)})`);
must(!r.t.open() && boxes(r.e) === 0 && r.e.input.names().join() === 'walk', `the box is gone and its key mode popped (open ${r.t.open()}, boxes ${boxes(r.e)}, modes ${r.e.input.names()})`);
// 2. {skip: true}: B on a page closes the box at once, the pages after it are never drawn, and say resolves false
r = await run({skip: true}, ['a', 'b']);
must(r.seen[0] === PAGES[0] && r.seen[1] === PAGES[1], `with {skip: true} A still turns the page (got ${JSON.stringify(r.seen.slice(0, 2))})`);
must(r.st.done && !r.st.error && r.st.value === false, `B on the second page: say resolves false (got ${JSON.stringify(r.st)})`);
must(!r.e.text.all.some((h) => h.str === PAGES[2]), 'the page after the one left with B is never drawn');
must(!r.t.open() && boxes(r.e) === 0 && r.e.text.live().filter((h) => h.layer === 'box').length === 0, `B leaves no box and no words behind (open ${r.t.open()}, boxes ${boxes(r.e)})`);
must(r.e.input.names().join() === 'walk', `B pops the box's key mode (modes ${JSON.stringify(r.e.input.names())})`);
// B on the first page
r = await run({skip: true}, ['b']);
must(r.st.done && r.st.value === false && !r.e.text.all.some((h) => h.str === PAGES[1]), `B on the first page: say resolves false and nothing more is drawn (got ${JSON.stringify(r.st)})`);
// 3. {skip: true} read to the end with A: true, as without it
r = await run({skip: true}, ['a', 'a', 'a']);
must(r.st.done && r.st.value === true && r.seen[2] === PAGES[2], `{skip: true} read to the end with A resolves true (got ${JSON.stringify(r.st)}, ${JSON.stringify(r.seen)})`);
// 4. the box opens again after a B (a talk can go on, or another start)
{
  const e = await mkEngine(); const t = createTalk(e);
  let v1;
  t.say(PAGES, 'orwyn', null, {skip: true}).then((v) => { v1 = v; }, () => {}); await flush(); e.input.press('b'); await flush();
  let ok = true, st = {done: false};
  if (t.open()) { must(false, 'after a B the box is still open'); ok = false; }
  else try { const p2 = t.say(['Go on.'], 'orwyn'); p2.then((v) => { st = {done: true, value: v}; }); await flush(); e.input.press('a'); await flush(); }
  catch (err) { ok = false; must(false, `say after a B throws: ${err.message}`); }
  must(ok && v1 === false && st.done && st.value === true, `after a B the box opens again for the next say (got ${JSON.stringify({v1, st})})`);
}
// 5. choose is unchanged: B picks the last reply
{
  const e = await mkEngine(); const t = createTalk(e);
  const p = t.choose({text: 'Sit and listen?'}, ['Sit down', 'Another time']); let got = null; p.then((i) => { got = i; });
  await flush(); e.input.press('b'); await flush();
  must(got === 1, `choose: B still picks the last reply (got ${got})`);
}
} catch (e) { failed++; console.log(`FAIL step-830: ${e && e.stack}`); }
console.log(failed ? 'FAIL step-830' : 'PASS step-830'); process.exit(failed ? 1 : 0);
