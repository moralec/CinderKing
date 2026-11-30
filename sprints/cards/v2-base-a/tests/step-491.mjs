// step 491 (input.js part 3: game pads): node plans/v2-base-a/tests/step-491.mjs   (in the build folder; exit 0 = pass; headless Chromium, under 60 s)
import path from 'node:path'; import fs from 'node:fs';
const STEP = 'step-491', FILE = 'input.js';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
for (const rel of [FILE, 'gfx/screen.js', 'config.js']) if (!fs.existsSync(path.resolve(process.cwd(), rel))) { console.log(`FAIL ${STEP}: ${rel} is missing`); process.exit(1); }
const { start, fixture, D } = await import('./browser.mjs');
const watchdog = setTimeout(() => { console.log(`FAIL ${STEP}: the test took over 55 s`); process.exit(1); }, 55000);
const ctx = await start();
const J = (x) => JSON.stringify(x);
try {
  const f = await fixture(ctx, 'use=input', { width: 640, height: 480 });
  if (!f.ok) throw new Error('boot failed: ' + f.error);
  const p = f.page;
  const ev = (js) => D.evaluate(p, `(async () => { const I = __t.input; ${js} })()`);
  const got = async () => ev(`const g = __t.got.slice(); __t.got.length = 0; return g`);
  // a pretend pad: the page's navigator.getGamepads() returns it; the test presses its buttons and moves its stick
  await ev(`__t.got = []; I.push({ name: 'rec', press: a => __t.got.push(a) });
    __t.pad = { id: 'test pad', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    __t.pads = [__t.pad]; Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => __t.pads });`);
  const btn = (i, on) => ev(`__t.pad.buttons[${i}] = { pressed: ${on}, value: ${on ? 1 : 0} }`);
  await D.wait(100); must((await got()).length === 0, 'a pad with nothing pressed gives nothing');
  await btn(0, true); await D.wait(400); await btn(0, false); await D.wait(100);
  let g = await got(); must(J(g) === J(['a']), `pad button 0 held for 400 ms gives one a (got ${J(g)})`);
  for (const [i, a] of [[1, 'b'], [9, 'start'], [13, 'down'], [14, 'left']]) {
    await btn(i, true); await D.wait(80); await btn(i, false); await D.wait(100); g = await got();
    must(J(g) === J([a]), `pad button ${i} gives ${a} (got ${J(g)})`);
  }
  await btn(12, true); await D.wait(525); await btn(12, false); await D.wait(60); g = await got();
  must(g.every(a => a === 'up') && g.length >= 3 && g.length <= 5, `pad button 12 (d-pad up) held for 525 ms repeats every REPEAT_MS like a key: about 4 ups (got ${J(g)})`);
  await ev(`__t.pad.axes[0] = 0.9`); await D.wait(80); await ev(`__t.pad.axes[0] = 0`); await D.wait(100); g = await got();
  must(J(g) === J(['right']), `the stick pushed right (axis 0 at 0.9) gives right (got ${J(g)})`);
  await ev(`__t.pad.axes[1] = -0.9`); await D.wait(80); await ev(`__t.pad.axes[1] = 0`); await D.wait(100); g = await got();
  must(J(g) === J(['up']), `the stick pushed up (axis 1 at -0.9) gives up (got ${J(g)})`);
  await ev(`__t.pad.axes[0] = -0.3`); await D.wait(150); await ev(`__t.pad.axes[0] = 0`); await D.wait(50); g = await got();
  must(g.length === 0, `the stick inside PAD.stick (0.3 < 0.5) gives nothing (got ${J(g)})`);
  await ev(`__t.pads = [null, null]`); await D.wait(100);
  await D.press(p, 'Enter', 40); await D.wait(100); g = await got();
  must(J(g) === J(['start']), `with no pad connected keys still work (got ${J(g)})`);
  await ev(`Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: undefined })`); await D.wait(100);
  must(p.errors.length === 0, `no errors on the page, even with no pad or no Gamepad API (got ${p.errors.slice(0, 2).join(' | ')})`);
} catch (e) { failed++; console.log(`FAIL ${STEP}: ${e && e.message}`); }
finally { await ctx.close(); clearTimeout(watchdog); }
const src = fs.readFileSync(path.resolve(process.cwd(), FILE), 'utf8');
if (/export default/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must have named exports only (engine rule D0)`); }
if (/\bimport\b/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} imports nothing (config is passed in)`); }
if (/buttons\[\s*(0|1|9|12|13|14|15)\s*\]/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} reads the pad's buttons from config.PAD, never writes their numbers`); }
console.log(failed ? `FAIL ${STEP}` : `PASS ${STEP}`); process.exit(failed ? 1 : 0);
