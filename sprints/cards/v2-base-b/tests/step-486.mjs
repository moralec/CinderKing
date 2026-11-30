// step 486 (gfx/draw.js part 1): node plans/v2-base-b/tests/step-486.mjs   (in the build folder; exit 0 = pass; headless Chromium, under 60 s)
import path from 'node:path'; import fs from 'node:fs';
const STEP = 'step-486', FILE = 'gfx/draw.js';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
for (const rel of [FILE, 'gfx/screen.js', 'config.js']) if (!fs.existsSync(path.resolve(process.cwd(), rel))) { console.log(`FAIL ${STEP}: ${rel} is missing`); process.exit(1); }
const { start, fixture, frames, grab, near, hex, D } = await import('./browser.mjs');
const watchdog = setTimeout(() => { console.log(`FAIL ${STEP}: the test took over 55 s`); process.exit(1); }, 55000);
const ctx = await start();
const J = (x) => JSON.stringify(x);
try {
  const f = await fixture(ctx, 'use=draw', { width: 640, height: 480 });
  if (!f.ok) throw new Error('boot failed: ' + f.error);
  const ev = (js) => D.evaluate(f.page, `(async () => { const G = __t.draw; ${js} })()`);
  for (const n of ['box', 'rect', 'drawn']) must(await ev(`return typeof G.${n} === 'function'`), `createDraw(screen) returns ${n}()`);
  await ev(`window.r1 = G.rect('hud', 10, 20, 30, 12, 0xff00ff);
    window.b1 = G.box('box', 100, 100, 40, 20, { fill: 0x0000ff, edge: 0xffff00 });
    window.b2 = G.box('box', 160, 100, 20, 10);
    window.pr = G.rect('page', 150, 10, 20, 20, 0xff0000); window.hr = G.rect('hud', 150, 10, 20, 20, 0x00ff00);
    window.al = G.rect('hud', 250, 10, 10, 10, 0xffffff); al.alpha(0.5); window.A = G.rect('hud', 200, 10, 20, 20, 0xffffff); window.B = G.rect('hud', 200, 10, 20, 20, 0x00ffff); A.depth(5);`);
  for (const n of ['move', 'frame', 'depth', 'show', 'crop', 'alpha', 'destroy']) must(await ev(`return typeof r1.${n} === 'function'`), `a handle has ${n}()`);
  await frames(f.page, 3);
  let g = await grab(f.page);
  const is = (x, y, n, what) => { const c = g.at(x, y); must(near(c, hex(n)), `${what}: pixel ${x},${y} should be #${n.toString(16).padStart(6, '0')} (got rgb ${c})`); };
  is(10, 20, 0xff00ff, 'rect top-left corner'); is(39, 31, 0xff00ff, 'rect bottom-right corner'); is(9, 25, 0, 'left of the rect'); is(40, 25, 0, 'right of the rect'); is(20, 32, 0, 'below the rect');
  is(100, 100, 0xffff00, 'box edge, top-left'); is(139, 119, 0xffff00, 'box edge, bottom-right'); is(120, 100, 0xffff00, 'box edge, top'); is(101, 101, 0x0000ff, 'box fill inside the 1 px edge'); is(120, 110, 0x0000ff, 'box fill'); is(140, 110, 0, 'right of the box');
  is(160, 100, 0xffffff, 'a box with no style: white edge'); is(165, 105, 0x101830, 'a box with no style: fill #101830');
  is(160, 20, 0xff0000, "layers: the 'page' rect is in front of the 'hud' rect drawn after it");
  is(210, 20, 0xffffff, 'depth(5) brings a rect in front of a later one on the same layer');
  is(255, 15, 0x808080, 'alpha(0.5) on a white rect over black: grey', 50);
  let d = await ev(`return G.drawn()`);
  must(Array.isArray(d) && d.length === 8, `drawn() lists the eight parts (got ${d && d.length})`);
  must(J(d[0]) === J({kind: 'rect', id: null, x: 10, y: 20, w: 30, h: 12, layer: 'hud'}), `drawn()[0] is {kind: 'rect', id: null, x: 10, y: 20, w: 30, h: 12, layer: 'hud'} (got ${J(d[0])})`);
  must(J(d[1]) === J({kind: 'box', id: null, x: 100, y: 100, w: 40, h: 20, layer: 'box'}), `drawn()[1] is the box (got ${J(d[1])})`);
  await ev(`A.show(false); r1.move(0, 200); B.destroy();`); await frames(f.page, 3);
  g = await grab(f.page);
  is(210, 20, 0, 'show(false) on the front rect and destroy() on the back one: nothing left there');
  is(0, 200, 0xff00ff, 'move(x, y) moves the rect'); is(10, 25, 0, 'move: nothing at the old place');
  d = await ev(`return G.drawn()`);
  must(d.length === 6 && !d.some(p => p.x === 200), `hidden and destroyed parts leave drawn() (got ${d.length} parts)`);
  must(d[0].x === 0 && d[0].y === 200, `drawn() shows the moved rect at 0,200 (got ${J(d[0])})`);
  await ev(`A.show(true)`); must(await ev(`return G.drawn().length === 7`), 'show(true) puts it back in drawn()');
  const ok = await ev(`try { B.move(1, 1); B.show(true); B.destroy(); r1.frame(2); r1.crop(0, 0, 2, 2); return G.drawn().length === 7; } catch (e) { return 'threw: ' + e.message; }`);
  must(ok === true, `a destroyed handle does nothing; frame() and crop() do nothing on a rect (got ${J(ok)})`);
  const e2 = await ev(`try { G.rect('roof', 0, 0, 1, 1, 0); return 'no error'; } catch (e) { return e.message; }`);
  must(/roof/.test(e2), `an unknown layer throws an Error naming it (got ${J(e2)})`);
  must(f.page.errors.length === 0, `no errors on the page (got ${f.page.errors.slice(0, 2).join(' | ')})`);
} catch (e) { failed++; console.log(`FAIL ${STEP}: ${e && e.message}`); }
finally { await ctx.close(); clearTimeout(watchdog); }
const src = fs.readFileSync(path.resolve(process.cwd(), FILE), 'utf8');
if (/export default/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must have named exports only (engine rule D0)`); }
if (/\b(320|240)\b/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must not write a screen number (engine rule D0)`); }
if (/\bimport\b/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} imports nothing (it works through the screen it is given)`); }
console.log(failed ? `FAIL ${STEP}` : `PASS ${STEP}`); process.exit(failed ? 1 : 0);
