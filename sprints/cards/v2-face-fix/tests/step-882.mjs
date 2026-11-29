// step 882 (systems/talk.js: the face fix works without a clock): node plans/v2-face-fix/tests/step-882.mjs   (in the build folder; exit 0 = pass)
// Card V2FS (step 877) made talk.js read engine.clock.now() on every open and close, even when layouts talk.measure has no stick_ms;
// an engine without a clock (the stand-ins of steps 802, 830, 833) then fails every say. And its comment used the word "window",
// which step 802/830 forbid in talk.js. This step: no clock is read unless stick_ms is set, and the word is gone.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-882: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-882: the test froze (a say never settled)'); process.exit(1); }, 20000);
try {
const f = path.resolve(process.cwd(), 'systems/talk.js');
const src = fs.readFileSync(f, 'utf8');
must(!/\b(Phaser|window|document)\b/.test(src) && !/export\s+default/.test(src), 'systems/talk.js: named exports only, no Phaser, window or document (not even in a comment)');
const {mkEngine, F} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-face-fix/tests/engine.mjs')).href);
const {createTalk} = await import(pathToFileURL(f).href + '?t=' + Date.now());
const flush = async () => { for (let i = 0; i < 12; i++) await F.flush(); };
function watch(p) { const st = {state: 'pending'}; p.then((v) => Object.assign(st, {state: 'resolved', value: v}), (e) => Object.assign(st, {state: 'rejected', message: String(e && e.message)})); return st; }
// 1. no clock, no stick_ms: say and choose work, twice in a row
{
  const e = await mkEngine(); delete e.clock; const t = createTalk(e);
  delete e.content.layouts.talk.measure.stick_ms;
  const a = watch(t.say(['Hi.', 'Bye.'], 'orwyn')); await flush(); e.input.press('a'); await flush(); e.input.press('a'); await flush();
  must(a.state === 'resolved' && a.value === true, `no clock: say resolves true after A, A (got ${JSON.stringify(a)})`);
  const b = watch(t.say(['Again.'], 'orwyn')); await flush(); e.input.press('a'); await flush();
  must(b.state === 'resolved' && b.value === true, `no clock: a second say works (got ${JSON.stringify(b)})`);
  const c = watch(t.say(['Hi.'], 'nobody-here')); await flush();
  must(c.state === 'rejected' && /nobody-here/.test(c.message), `no clock: an unknown speaker rejects naming it (got ${JSON.stringify(c)})`);
}
// 2. with stick_ms and a clock: the clock is read (the face still holds; step 877 checks the rest)
{
  const e = await mkEngine(); let reads = 0, now = 1000; e.clock = {now: () => { reads++; return now; }};
  e.content.layouts.talk.measure.stick_ms = 400; const t = createTalk(e);
  const a = watch(t.say(['Hi.'], 'orwyn')); await flush(); e.input.press('a'); await flush();
  must(a.state === 'resolved' && a.value === true && reads > 0, `stick_ms 400: say works and reads the clock (reads ${reads}, got ${JSON.stringify(a)})`);
}
} catch (err) { failed++; console.log(`FAIL step-882: ${err && err.stack || err}`); }
clearTimeout(dog);
if (failed) { console.log(`FAIL step-882 (${failed})`); process.exit(1); }
console.log('PASS step-882'); process.exit(0);
