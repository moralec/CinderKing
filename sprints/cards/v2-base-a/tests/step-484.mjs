// step 484 (gfx/text.js part 1): node plans/v2-base-a/tests/step-484.mjs   (in the build folder; exit 0 = pass; headless Chromium, under 60 s)
import path from 'node:path'; import fs from 'node:fs';
const STEP = 'step-484', FILE = 'gfx/text.js';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
for (const rel of [FILE, 'gfx/screen.js', 'config.js']) if (!fs.existsSync(path.resolve(process.cwd(), rel))) { console.log(`FAIL ${STEP}: ${rel} is missing`); process.exit(1); }
const { start, fixture, frames, grab, litBox, near, D } = await import('./browser.mjs');
const watchdog = setTimeout(() => { console.log(`FAIL ${STEP}: the test took over 55 s`); process.exit(1); }, 55000);
const ctx = await start();
const J = (x) => JSON.stringify(x);
try {
  const f = await fixture(ctx, 'use=text', { width: 640, height: 480 });
  if (!f.ok) throw new Error('boot failed: ' + f.error);
  const ev = (js) => D.evaluate(f.page, `(async () => { const T = __t.text; ${js} })()`);
  for (const n of ['write', 'drawn', 'width']) must(await ev(`return typeof T.${n} === 'function'`), `createText(screen) returns ${n}()`);
  must(await ev(`return T.width('abc') === 24 && T.width('ab\\nabcd') === 32 && T.width('') === 0`), 'width(str): 8 px a letter, the widest row (abc 24, ab/abcd 32, empty 0)');
  const h = await ev(`const h = T.write('hud', 40, 50, 'HELLO'); return !!h && typeof h === 'object'`);
  must(h, 'write returns a handle object');
  await ev(`T.write('box', 300, 100, 'Hi\\nthere', { right: true, ink: 0x00ff00 })`);
  await frames(f.page, 3);
  const d = await ev(`return T.drawn()`);
  must(Array.isArray(d) && d.length === 2, `drawn() lists the two texts (got ${J(d)})`);
  const a = d[0] || {}, b = d[1] || {};
  must(a.text === 'HELLO' && J(a.rows) === J(['HELLO']) && a.x === 40 && a.y === 50 && a.w === 40 && a.h === 8 && a.layer === 'hud', `drawn()[0] is {text: 'HELLO', rows: ['HELLO'], x: 40, y: 50, w: 40, h: 8, layer: 'hud'} (got ${J(a)})`);
  must(b.text === 'Hi\nthere' && J(b.rows) === J(['Hi', 'there']) && b.x === 260 && b.y === 100 && b.w === 40 && b.h === 18 && b.layer === 'box', `drawn()[1]: right-aligned at 300, two rows 10 px apart: {x: 260, y: 100, w: 40, h: 18, layer: 'box'} (got ${J(b)})`);
  const g = await grab(f.page);
  const white = (c) => c[0] > 200 && c[1] > 200 && c[2] > 200, green = (c) => c[1] > 200 && c[0] < 80 && c[2] < 80, lit = (c) => c[0] + c[1] + c[2] > 120;
  const wb = litBox(g, white, 30, 40, 100, 70);
  must(wb && wb.x0 >= 40 && wb.x1 < 80 && wb.y0 >= 50 && wb.y1 < 58 && wb.x1 - wb.x0 >= 34 && wb.y1 - wb.y0 >= 5, `HELLO's white pixels lie in its drawn box 40..79 x 50..57 and fill it (got ${J(wb)})`);
  const gb = litBox(g, green, 250, 90, 310, 125);
  must(gb && gb.x0 >= 260 && gb.x1 < 300 && gb.y0 >= 100 && gb.y1 < 118 && gb.y1 >= 110 && gb.x1 >= 290, `the green text's pixels lie in its box 260..299 x 100..117 and reach its second row and right edge (got ${J(gb)})`);
  const all = litBox(g, lit); const out = all && (all.x0 < 40 || all.y0 < 50 || all.x1 >= 300 || all.y1 >= 118);
  must(all && !out, `nothing else is drawn on the screen (all lit pixels ${J(all)})`);
  must(!litBox(g, lit, 82, 40, 255, 98), 'no pixels between the two texts');
  const e1 = await ev(`try { T.write('hud', 0, 0, 'a\\u4e00b'); return 'no error'; } catch (e) { return e.message; }`);
  must(/一/.test(e1), `a letter the font does not have throws an Error naming it (got ${J(e1)})`);
  const e2 = await ev(`try { T.write('roof', 0, 0, 'x'); return 'no error'; } catch (e) { return e.message; }`);
  must(/roof/.test(e2), `an unknown layer throws an Error naming it (got ${J(e2)})`);
  must(await ev(`return T.drawn().length === 2`), 'a write that threw adds nothing to drawn()');
  const acc = await ev(`T.write('hud', 0, 200, 'Café… “yes” — ▶'); return T.drawn().length`);
  must(acc === 3, 'the font has the accents, quotes, dash, ellipsis and the cursor (é … “ ” — ▶)');
} catch (e) { failed++; console.log(`FAIL ${STEP}: ${e && e.message}`); }
finally { await ctx.close(); clearTimeout(watchdog); }
const src = fs.readFileSync(path.resolve(process.cwd(), FILE), 'utf8');
if (/export default/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must have named exports only (engine rule D0)`); }
if (/\b(320|240)\b/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must not write a screen number (engine rule D0)`); }
for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) if (m[1] !== '../config.js') { failed++; console.log(`FAIL ${STEP}: ${FILE} may import only ../config.js (found ${m[1]})`); }
if (/__game/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must not touch window.__game (only hook.js does)`); }
console.log(failed ? `FAIL ${STEP}` : `PASS ${STEP}`); process.exit(failed ? 1 : 0);
