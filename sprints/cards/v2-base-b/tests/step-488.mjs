// step 488 (gfx/fx.js part 1: fades): node plans/v2-base-b/tests/step-488.mjs   (in the build folder; exit 0 = pass; headless Chromium, under 60 s)
import path from 'node:path'; import fs from 'node:fs';
const STEP = 'step-488', FILE = 'gfx/fx.js';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
for (const rel of [FILE, 'gfx/draw.js', 'gfx/screen.js', 'config.js', 'core/clock.js']) if (!fs.existsSync(path.resolve(process.cwd(), rel))) { console.log(`FAIL ${STEP}: ${rel} is missing`); process.exit(1); }
const { start, fixture, frames, grab, D } = await import('./browser.mjs');
const watchdog = setTimeout(() => { console.log(`FAIL ${STEP}: the test took over 55 s`); process.exit(1); }, 55000);
const ctx = await start();
const J = (x) => JSON.stringify(x);
try {
  const f = await fixture(ctx, 'use=draw,fx', { width: 640, height: 480 });
  if (!f.ok) throw new Error('boot failed: ' + f.error);
  const ev = (js) => D.evaluate(f.page, `(async () => { const X = __t.fx, G = __t.draw; ${js} })()`);
  for (const n of ['fade', 'isBlack', 'fading']) must(await ev(`return typeof X.${n} === 'function'`), `createFx(screen, draw, clock) returns ${n}()`);
  await ev(`G.rect('page', 0, 0, __t.screen.w, __t.screen.h, 0xffffff)`); await frames(f.page, 3);
  const px = async () => (await grab(f.page)).at(160, 120)[0];
  must(await px() > 230, 'before any fade the screen shows what is drawn (white)');
  must(await ev(`return X.isBlack() === false && X.fading() === false`), 'at the start isBlack() and fading() are false');
  must(await ev(`return G.drawn().filter(p => p.layer === 'fade').length === 0`), 'while clear, nothing on the fade layer is in drawn()');
  await ev(`window.t0 = performance.now(); window.done = null; window.p = X.fade('out', 600); window.isP = !!(p && p.then); p.then(() => { window.done = performance.now() - t0; })`);
  await D.wait(250);
  must(await ev(`return isP && X.fading() === true && window.done === null`), 'fade returns a promise; while it runs fading() is true');
  const mid = await px();
  must(mid > 25 && mid < 230, `half way through a fade out the screen is grey, not white or black (got ${mid})`);
  await ev(`await p`);
  const took = await ev(`return window.done`);
  must(took >= 570 && took < 1100, `fade('out', 600) resolves after about 600 ms by the clock (took ${Math.round(took)} ms)`);
  await frames(f.page, 2);
  must(await ev(`return X.isBlack() === true && X.fading() === false`), 'after a fade out, isBlack() is true and fading() false');
  must(await px() < 10, "after a fade out the screen is black (the 'fade' layer is in front of 'page')");
  await ev(`await X.fade('in', 200)`); await frames(f.page, 2);
  must(await ev(`return X.isBlack() === false && X.fading() === false`), 'after a fade in, isBlack() is false');
  must(await px() > 230, 'after a fade in the screen shows what is drawn again');
  must(await ev(`return G.drawn().filter(p => p.layer === 'fade').length === 0`), 'after a fade in nothing on the fade layer is in drawn()');
  const t = await ev(`const t0 = performance.now(); await X.fade('out'); const ms = performance.now() - t0; await X.fade('in', 50); return ms`);
  must(t >= 300 - 30 && t < 300 + 500, `fade with no ms takes FADE_MS from config.js (300 ms; took ${Math.round(t)} ms)`);
  const e = await ev(`try { await X.fade('sideways', 100); return 'no error'; } catch (e) { return e.message; }`);
  must(/sideways/.test(e), `fade('sideways') throws an Error naming it (got ${J(e)})`);
  must(f.page.errors.length === 0, `no errors on the page (got ${f.page.errors.slice(0, 2).join(' | ')})`);
} catch (e) { failed++; console.log(`FAIL ${STEP}: ${e && e.message}`); }
finally { await ctx.close(); clearTimeout(watchdog); }
const src = fs.readFileSync(path.resolve(process.cwd(), FILE), 'utf8');
if (/export default/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must have named exports only (engine rule D0)`); }
if (/\b(320|240)\b/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} takes the screen size from the screen, never writes 320 or 240 (engine rule D0)`); }
for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) if (m[1] !== '../config.js') { failed++; console.log(`FAIL ${STEP}: ${FILE} may import only ../config.js (found ${m[1]})`); }
if (/\bPhaser\b|\.scene\b|\.layer\(/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} draws only through draw (a rect on the 'fade' layer and its handle), never Phaser, screen.scene or screen.layer`); }
if (/setTimeout|setInterval|requestAnimationFrame|tweens/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} times fades with the clock it is given, never setTimeout, setInterval, requestAnimationFrame or Phaser tweens (engine rule 10)`); }
console.log(failed ? `FAIL ${STEP}` : `PASS ${STEP}`); process.exit(failed ? 1 : 0);
