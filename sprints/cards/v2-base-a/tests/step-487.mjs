// step 487 (gfx/draw.js part 2): node plans/v2-base-a/tests/step-487.mjs   (in the build folder; exit 0 = pass; headless Chromium, under 60 s)
import path from 'node:path'; import fs from 'node:fs';
const STEP = 'step-487', FILE = 'gfx/draw.js';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
for (const rel of [FILE, 'gfx/screen.js', 'config.js']) if (!fs.existsSync(path.resolve(process.cwd(), rel))) { console.log(`FAIL ${STEP}: ${rel} is missing`); process.exit(1); }
const { start, fixture, frames, grab, near, hex, D } = await import('./browser.mjs');
const watchdog = setTimeout(() => { console.log(`FAIL ${STEP}: the test took over 55 s`); process.exit(1); }, 55000);
const ctx = await start();
const J = (x) => JSON.stringify(x);
const A = 'plans/v2-base-a/assets/pictures/';
try {
  const f = await fixture(ctx, 'use=draw', { width: 640, height: 480 });
  if (!f.ok) throw new Error('boot failed: ' + f.error);
  const ev = (js) => D.evaluate(f.page, `(async () => { const G = __t.draw, S = __t.screen; ${js} })()`);
  await ev(`await S.loadImage('pic', '${A}test-pic.png'); await S.loadSheet('sheet', '${A}test-sheet.png', 16, 16);
    window.im = G.image('hud', 'pic', 10, 10); window.sp = G.sprite('hud', 'sheet', 1, 50, 10); window.ha = G.image('hud', 'pic', 100, 10, { alpha: 0.5 });
    window.rr = G.rect('hud', 200, 10, 5, 5, 0xffffff);`);
  await frames(f.page, 3);
  let g = await grab(f.page);
  const is = (x, y, n, what, tol) => { const c = g.at(x, y); must(near(c, hex(n), tol), `${what}: pixel ${x},${y} should be #${n.toString(16).padStart(6, '0')} (got rgb ${c})`); };
  is(10, 10, 0xffff00, 'image: its top-left corner (yellow edge) at 10,10'); is(15, 15, 0xff0000, 'image: red inside'); is(33, 25, 0xffff00, 'image: bottom-right corner at 33,25'); is(34, 15, 0, 'image: nothing right of it'); is(9, 15, 0, 'image: nothing left of it');
  is(55, 15, 0x00ff00, 'sprite frame 1 (green) at 50,10'); is(65, 25, 0x00ff00, 'sprite: 16x16'); is(66, 15, 0, 'sprite: nothing right of it');
  is(110, 15, 0x800000, 'image with alpha 0.5: half red', 50);
  let d = await ev(`return G.drawn()`);
  must(J(d[0]) === J({kind: 'image', id: 'pic', x: 10, y: 10, w: 24, h: 16, layer: 'hud'}), `drawn()[0] is {kind: 'image', id: 'pic', x: 10, y: 10, w: 24, h: 16, layer: 'hud'} (got ${J(d[0])})`);
  must(J(d[1]) === J({kind: 'sprite', id: 'sheet', x: 50, y: 10, w: 16, h: 16, layer: 'hud'}), `drawn()[1] is {kind: 'sprite', id: 'sheet', x: 50, y: 10, w: 16, h: 16, layer: 'hud'} (got ${J(d[1])})`);
  must(d.length === 4 && d[3].kind === 'rect', 'part 1 stays: the rect is listed after them');
  await ev(`sp.frame(2); im.crop(0, 0, 12, 16); im.move(10, 40);`); await frames(f.page, 3);
  g = await grab(f.page);
  is(55, 15, 0x0000ff, 'frame(2) shows the blue frame');
  is(15, 45, 0xff0000, 'crop(0, 0, 12, 16) keeps the left part, moved to 10,40'); is(10, 40, 0xffff00, 'crop: the corner stays'); is(25, 45, 0, 'crop: the right part is gone'); is(15, 15, 0, 'move: nothing at the old place');
  await ev(`sp.crop(8, 4, 8, 12)`); await frames(f.page, 3);
  g = await grab(f.page);
  is(52, 12, 0, 'a crop that starts inside: the cut-off part is not drawn'); is(60, 18, 0x0000ff, 'a crop that starts inside: the kept part stays where it was');
  d = await ev(`return G.drawn()`);
  must(d[0].x === 10 && d[0].y === 40 && d[0].w === 12 && d[0].h === 16, `drawn() gives the visible part of a cropped image: 10,40 12x16 (got ${J(d[0])})`);
  must(d[1].x === 58 && d[1].y === 14 && d[1].w === 8 && d[1].h === 12, `drawn() gives the visible part of the cropped sprite: 58,14 8x12 (got ${J(d[1])})`);
  await ev(`sp.frame(1)`); d = await ev(`return G.drawn()`);
  must(d[1].w === 8, 'the crop stays when the frame changes');
  const e1 = await ev(`try { G.image('hud', 'nothing-here', 0, 0); return 'no error'; } catch (e) { return e.message; }`);
  must(/nothing-here/.test(e1), `image() of a key that is not loaded throws an Error naming it (got ${J(e1)})`);
  const e2 = await ev(`try { G.sprite('hud', 'no-sheet', 0, 0, 0); return 'no error'; } catch (e) { return e.message; }`);
  must(/no-sheet/.test(e2), `sprite() of a key that is not loaded throws an Error naming it (got ${J(e2)})`);
  await ev(`im.destroy(); sp.show(false)`); must(await ev(`return G.drawn().length === 2`), 'destroy and show(false) take pictures out of drawn()');
  must(f.page.errors.length === 0, `no errors on the page (got ${f.page.errors.slice(0, 2).join(' | ')})`);
} catch (e) { failed++; console.log(`FAIL ${STEP}: ${e && e.message}`); }
finally { await ctx.close(); clearTimeout(watchdog); }
const src = fs.readFileSync(path.resolve(process.cwd(), FILE), 'utf8');
if (/export default/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must have named exports only (engine rule D0)`); }
if (/\b(320|240)\b/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must not write a screen number (engine rule D0)`); }
if (/\bimport\b/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} imports nothing`); }
console.log(failed ? `FAIL ${STEP}` : `PASS ${STEP}`); process.exit(failed ? 1 : 0);
