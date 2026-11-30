// step 490 (input.js part 2: keys): node plans/v2-base-a/tests/step-490.mjs   (in the build folder; exit 0 = pass; headless Chromium, under 60 s)
import path from 'node:path'; import fs from 'node:fs';
const STEP = 'step-490', FILE = 'input.js';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
for (const rel of [FILE, 'gfx/screen.js', 'config.js']) if (!fs.existsSync(path.resolve(process.cwd(), rel))) { console.log(`FAIL ${STEP}: ${rel} is missing`); process.exit(1); }
const { start, fixture, D } = await import('./browser.mjs');
const watchdog = setTimeout(() => { console.log(`FAIL ${STEP}: the test took over 55 s`); process.exit(1); }, 55000);
const ctx = await start();
const J = (x) => JSON.stringify(x);
const raw = async (page, type, key, code, vk, text) => page.send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, ...(text && type === 'keyDown' ? { text } : {}) });
try {
  const f = await fixture(ctx, 'use=input', { width: 640, height: 480 });
  if (!f.ok) throw new Error('boot failed: ' + f.error);
  const p = f.page;
  const ev = (js) => D.evaluate(p, `(async () => { const I = __t.input; ${js} })()`);
  const got = async () => { const g = await ev(`const g = __t.got.slice(); __t.got.length = 0; return g`); return g; };
  await ev(`__t.got = []; __t.prevented = []; window.addEventListener('keydown', e => __t.prevented.push(e.defaultPrevented)); I.push({ name: 'rec', press: a => __t.got.push(a) })`);
  must(await ev(`return typeof I.push === 'function' && I.top().name === 'rec'`), 'part 1 stays: push and top');
  await D.press(p, 'ArrowUp', 40); await D.wait(120);
  must(J(await got()) === J(['up']), 'a short ArrowUp press gives one up');
  for (const [k, a] of [['ArrowDown', 'down'], ['ArrowLeft', 'left'], ['ArrowRight', 'right'], ['Space', 'a'], ['Escape', 'b'], ['Enter', 'start']]) {
    await D.press(p, k, 40); await D.wait(100); const g = await got();
    must(J(g) === J([a]), `${k} gives ${a} (got ${J(g)})`);
  }
  await raw(p, 'keyDown', 'z', 'KeyZ', 90, 'z'); await D.wait(40); await raw(p, 'keyUp', 'z', 'KeyZ', 90); await D.wait(100);
  await raw(p, 'keyDown', 'x', 'KeyX', 88, 'x'); await D.wait(40); await raw(p, 'keyUp', 'x', 'KeyX', 88); await D.wait(100);
  let g = await got(); must(J(g) === J(['a', 'b']), `Z gives a and X gives b (got ${J(g)})`);
  await D.press(p, 'A', 40); await D.wait(100); g = await got();
  must(g.length === 0, `a key that is not in config.KEYS gives nothing (got ${J(g)})`);
  const prev = await ev(`return __t.prevented.slice()`);
  must(prev.length >= 9 && prev.slice(0, 9).every(Boolean), `keydown events of the game's keys are preventDefault-ed (got ${J(prev.slice(0, 10))})`);
  await D.press(p, 'Space', 600); await D.wait(100); g = await got();
  must(J(g) === J(['a']), `holding Space for 600 ms gives one a: A, B and START never repeat (got ${J(g)})`);
  await D.press(p, 'ArrowRight', 525); await D.wait(60); g = await got();
  must(g.every(a => a === 'right') && g.length >= 3 && g.length <= 5, `holding ArrowRight for 525 ms gives right at once and again every REPEAT_MS (150): about 4 (got ${g.length}: ${J(g)})`);
  await D.wait(400); g = await got(); must(g.length === 0, `after the key is let go nothing more comes (got ${J(g)})`);
  await D.keyDown(p, 'ArrowDown'); await D.wait(200); await D.keyDown(p, 'ArrowLeft'); await D.wait(100); await got(); await D.wait(400);
  g = await got(); await D.keyUp(p, 'ArrowLeft'); await D.keyUp(p, 'ArrowDown'); await D.wait(100); await got();
  must(g.length >= 2 && g.every(a => a === 'left'), `with two arrows held, only the last one pressed repeats (got ${J(g)})`);
  await ev(`I.push({ name: 'top2', press: a => __t.got.push('top2:' + a) })`);
  await D.press(p, 'Enter', 40); await D.wait(100); g = await got();
  must(J(g) === J(['top2:start']), `keys go to the top mode only (got ${J(g)})`);
  must(p.errors.length === 0, `no errors on the page (got ${p.errors.slice(0, 2).join(' | ')})`);
} catch (e) { failed++; console.log(`FAIL ${STEP}: ${e && e.message}`); }
finally { await ctx.close(); clearTimeout(watchdog); }
const src = fs.readFileSync(path.resolve(process.cwd(), FILE), 'utf8');
if (/export default/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must have named exports only (engine rule D0)`); }
if (/\bimport\b/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} imports nothing (config is passed in)`); }
if (/ArrowUp|KeyZ|Escape/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} reads the keys from config.KEYS, never writes key names`); }
if (/\b150\b/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} takes the repeat time from config.REPEAT_MS`); }
console.log(failed ? `FAIL ${STEP}` : `PASS ${STEP}`); process.exit(failed ? 1 : 0);
