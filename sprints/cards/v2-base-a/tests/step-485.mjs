// step 485 (gfx/text.js part 2): node plans/v2-base-a/tests/step-485.mjs   (in the build folder; exit 0 = pass; headless Chromium, under 60 s)
import path from 'node:path'; import fs from 'node:fs';
const STEP = 'step-485', FILE = 'gfx/text.js';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
for (const rel of [FILE, 'gfx/screen.js', 'config.js']) if (!fs.existsSync(path.resolve(process.cwd(), rel))) { console.log(`FAIL ${STEP}: ${rel} is missing`); process.exit(1); }
const { start, fixture, frames, grab, litBox, D } = await import('./browser.mjs');
const watchdog = setTimeout(() => { console.log(`FAIL ${STEP}: the test took over 55 s`); process.exit(1); }, 55000);
const ctx = await start();
const J = (x) => JSON.stringify(x);
try {
  const f = await fixture(ctx, 'use=text', { width: 640, height: 480 });
  if (!f.ok) throw new Error('boot failed: ' + f.error);
  const ev = (js) => D.evaluate(f.page, `(async () => { const T = __t.text; ${js} })()`);
  const lit = (c) => c[0] + c[1] + c[2] > 120;
  await ev(`window.h1 = T.write('hud', 10, 10, 'ONE'); window.h2 = T.write('hud', 300, 30, 'TWO', { right: true })`);
  for (const n of ['set', 'move', 'show', 'destroy']) must(await ev(`return typeof h1.${n} === 'function'`), `the handle has ${n}()`);
  must(await ev(`return T.width('ab') === 16 && T.drawn().length === 2`), 'part 1 stays: width() and drawn()');
  await ev(`h1.set('ONE\\nMORE')`);
  let d = await ev(`return T.drawn()[0]`);
  must(d && d.text === 'ONE\nMORE' && J(d.rows) === J(['ONE', 'MORE']) && d.w === 32 && d.h === 18 && d.x === 10, `set(str) changes the text: drawn shows rows ONE/MORE, w 32, h 18 (got ${J(d)})`);
  await ev(`h2.set('LONGER')`);
  d = await ev(`return T.drawn()[1]`);
  must(d && d.x === 252 && d.w === 48, `set on right-aligned text keeps its right edge at 300 (x 252, w 48; got ${J(d)})`);
  await ev(`h1.move(100, 150)`); await frames(f.page, 3);
  d = await ev(`return T.drawn()[0]`);
  must(d && d.x === 100 && d.y === 150, `move(x, y) moves the text (got ${J(d)})`);
  let g = await grab(f.page);
  const b1 = litBox(g, lit, 0, 0, 240, 240);
  must(b1 && b1.x0 >= 100 && b1.x1 < 132 && b1.y0 >= 150 && b1.y1 < 168, `after move the pixels are at 100..131 x 150..167, none at the old place (got ${J(b1)})`);
  await ev(`h2.move(200, 60)`);
  d = await ev(`return T.drawn()[1]`);
  must(d && d.x === 152 && d.y === 60, `move on right-aligned text: x is the right edge (x 152; got ${J(d)})`);
  await ev(`h1.show(false)`); await frames(f.page, 3);
  must(await ev(`return T.drawn().length === 1 && T.drawn()[0].text === 'LONGER'`), 'show(false) hides the text: it leaves drawn()');
  g = await grab(f.page);
  must(!litBox(g, lit, 95, 145, 140, 175), 'show(false): no pixels where it was');
  await ev(`h1.show(true)`); await frames(f.page, 3);
  must(await ev(`return T.drawn().length === 2 && T.drawn()[0].text === 'ONE\\nMORE'`), 'show(true) brings it back, in its place in the list');
  await ev(`h2.destroy()`); await frames(f.page, 3);
  must(await ev(`return T.drawn().length === 1`), 'destroy() removes the text from drawn()');
  g = await grab(f.page);
  must(!litBox(g, lit, 145, 55, 205, 70), 'destroy(): no pixels where it was');
  const ok = await ev(`try { h2.set('x'); h2.move(1, 1); h2.show(true); h2.destroy(); return T.drawn().length === 1; } catch (e) { return 'threw: ' + e.message; }`);
  must(ok === true, `calls on a destroyed handle do nothing (got ${J(ok)})`);
  must(f.page.errors.length === 0, `no errors on the page (got ${f.page.errors.slice(0, 2).join(' | ')})`);
} catch (e) { failed++; console.log(`FAIL ${STEP}: ${e && e.message}`); }
finally { await ctx.close(); clearTimeout(watchdog); }
const src = fs.readFileSync(path.resolve(process.cwd(), FILE), 'utf8');
if (/export default/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must have named exports only (engine rule D0)`); }
if (/\b(320|240)\b/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must not write a screen number (engine rule D0)`); }
for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) if (m[1] !== '../config.js') { failed++; console.log(`FAIL ${STEP}: ${FILE} may import only ../config.js (found ${m[1]})`); }
console.log(failed ? `FAIL ${STEP}` : `PASS ${STEP}`); process.exit(failed ? 1 : 0);
