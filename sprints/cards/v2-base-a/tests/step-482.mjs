// step 482 (gfx/screen.js part 1): node plans/v2-base-a/tests/step-482.mjs   (in the build folder; exit 0 = pass; headless Chromium, under 60 s)
import path from 'node:path'; import fs from 'node:fs';
const STEP = 'step-482', FILE = 'gfx/screen.js';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
for (const rel of [FILE, 'config.js', 'vendor/phaser.min.js']) if (!fs.existsSync(path.resolve(process.cwd(), rel))) { console.log(`FAIL ${STEP}: ${rel} is missing`); process.exit(1); }
const { start, fixture, frames, D } = await import('./browser.mjs');
const watchdog = setTimeout(() => { console.log(`FAIL ${STEP}: the test took over 55 s`); process.exit(1); }, 55000);
const ctx = await start();
try {
  for (const [w, h, s] of [[640, 480, 2], [1280, 960, 4], [1000, 700, 2], [500, 400, 1]]) {
    const f = await fixture(ctx, '', { width: w, height: h });
    if (!f.ok) { must(false, `boot failed at a ${w}x${h} window: ${f.error}`); continue; }
    const r = await D.evaluate(f.page, `(() => { const cs = document.querySelectorAll('canvas'), c = cs[0], b = c.getBoundingClientRect(), S = __t.screen;
      return { n: cs.length, cw: c.width, ch: c.height, bw: b.width, bh: b.height, left: b.left, top: b.top, sw: S.w, sh: S.h, scale: S.scale,
        pix: getComputedStyle(c).imageRendering }; })()`);
    must(r.n === 1, `one canvas on the page (got ${r.n})`);
    must(r.cw === 320 && r.ch === 240, `the canvas is 320x240 pixels (got ${r.cw}x${r.ch})`);
    must(r.sw === 320 && r.sh === 240, `screen.w and screen.h are 320 and 240 (got ${r.sw}, ${r.sh})`);
    must(r.scale === s && r.bw === 320 * s && r.bh === 240 * s, `at a ${w}x${h} window the canvas is shown at ${s}x: ${320 * s}x${240 * s} and screen.scale ${s} (got ${r.bw}x${r.bh}, scale ${r.scale})`);
    const L = Math.floor((w - 320 * s) / 2), T = Math.floor((h - 240 * s) / 2);
    must(Math.abs(r.left - L) <= 1 && Math.abs(r.top - T) <= 1, `at ${w}x${h} the canvas is centred at left ${L}, top ${T} (got ${r.left}, ${r.top})`);
    must(r.pix === 'pixelated', `the canvas has image-rendering: pixelated (got ${r.pix})`);
    if (w === 1000) {
      await D.resize(f.page, 1280, 960); await D.wait(400);
      const r2 = await D.evaluate(f.page, `(() => { const b = document.querySelector('canvas').getBoundingClientRect(); return { bw: b.width, left: b.left, top: b.top, scale: __t.screen.scale }; })()`);
      must(r2.scale === 4 && r2.bw === 1280 && Math.abs(r2.left) <= 1 && Math.abs(r2.top) <= 1, `after the window grows to 1280x960 the canvas is 4x and screen.scale 4 (got ${r2.bw} wide, scale ${r2.scale}, at ${r2.left}, ${r2.top})`);
    }
    if (w === 1280) {
      const L8 = await D.evaluate(f.page, `(() => { const S = __t.screen, out = {}; for (const n of __t.C.LAYERS) { const l = S.layer(n); out[n] = l ? l.depth : null; }
        let err = ''; try { S.layer('roof'); } catch (e) { err = e.message; } return { out, err, scene: !!(S.scene && S.scene.add) }; })()`);
      const ds = Object.values(L8.out);
      must(ds.every(d => typeof d === 'number') && ds.every((d, i) => i === 0 || d > ds[i - 1]), `layer(name) gives the eight layers, each drawn in front of the one before (depths ${JSON.stringify(L8.out)})`);
      must(/roof/.test(L8.err), `layer('roof') throws an Error naming "roof" (got ${JSON.stringify(L8.err)})`);
      must(L8.scene, 'screen.scene is the Phaser scene (it has scene.add)');
      const f0 = await D.evaluate(f.page, '__t.frames()'); await D.wait(300); const f1 = await D.evaluate(f.page, '__t.frames()');
      must(f1 - f0 >= 5, `onFrame is called every frame (${f1 - f0} calls in 300 ms)`);
      must(f.page.errors.length === 0, `no errors on the page (got ${f.page.errors.slice(0, 2).join(' | ')})`);
    }
  }
  const bad = await fixture(ctx, 'renderer=bogus', { width: 640, height: 480 });
  must(!bad.ok && /bogus/.test(bad.error || ''), `boot with RENDERER 'bogus' fails with an Error naming "bogus" (got ${JSON.stringify(bad.error)})`);
} catch (e) { failed++; console.log(`FAIL ${STEP}: ${e && e.message}`); }
finally { await ctx.close(); clearTimeout(watchdog); }
// engine rule D0: named exports only; sizes from config, never a screen number; imports nothing
const src = fs.readFileSync(path.resolve(process.cwd(), FILE), 'utf8');
if (/export default/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must have named exports only (engine rule D0)`); }
if (/\b(320|240)\b/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must take the screen size from config.SCREEN, never write 320 or 240 (engine rule D0)`); }
if (/\bimport\b/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} imports nothing (config is passed to boot; Phaser is the global from vendor/phaser.min.js)`); }
if (/__game/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must not touch window.__game (only hook.js does)`); }
console.log(failed ? `FAIL ${STEP}` : `PASS ${STEP}`); process.exit(failed ? 1 : 0);
