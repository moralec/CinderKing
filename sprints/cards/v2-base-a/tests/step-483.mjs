// step 483 (gfx/screen.js part 2): node plans/v2-base-a/tests/step-483.mjs   (in the build folder; exit 0 = pass; headless Chromium, under 60 s)
import path from 'node:path'; import fs from 'node:fs';
const STEP = 'step-483', FILE = 'gfx/screen.js';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
for (const rel of [FILE, 'config.js', 'vendor/phaser.min.js', 'assets/fonts/press-start-8.png']) if (!fs.existsSync(path.resolve(process.cwd(), rel))) { console.log(`FAIL ${STEP}: ${rel} is missing`); process.exit(1); }
const { start, fixture, D } = await import('./browser.mjs');
const watchdog = setTimeout(() => { console.log(`FAIL ${STEP}: the test took over 55 s`); process.exit(1); }, 55000);
const ctx = await start();
const A = 'plans/v2-base-a/assets/pictures/';
try {
  const f = await fixture(ctx, '', { width: 640, height: 480 });
  if (!f.ok) throw new Error('boot failed: ' + f.error);
  const ev = (js) => D.evaluate(f.page, `(async () => { const S = __t.screen; ${js} })()`);
  for (const n of ['loadImage', 'loadSheet', 'free', 'has', 'getJson']) must(await ev(`return typeof S.${n} === 'function'`), `the Screen has ${n}()`);
  must(await ev(`return typeof S.layer === 'function' && S.scale === 2`), 'part 1 stays: layer() and scale');
  const font = await ev(`const F = __t.C.FONT; return { tex: S.has(F.key), bmf: S.scene.cache.bitmapFont.exists(F.key) }`);
  must(font.tex && font.bmf, `boot loads the font: has(FONT.key) and a bitmap font under FONT.key (got texture ${font.tex}, bitmap font ${font.bmf})`);
  const img = await ev(`const r = S.loadImage('pic', '${A}test-pic.png'); const isP = r && typeof r.then === 'function'; await r;
    const src = S.scene.textures.get('pic').getSourceImage(); return { isP, has: S.has('pic'), w: src.width, h: src.height }`);
  must(img.isP && img.has && img.w === 24 && img.h === 16, `loadImage returns a promise; after it, has('pic') and the picture is 24x16 (got ${JSON.stringify(img)})`);
  const sh = await ev(`await S.loadSheet('sheet', '${A}test-sheet.png', 16, 16); const t = S.scene.textures.get('sheet');
    return { has: S.has('sheet'), frames: t.getFrameNames().length, fw: t.get(2).width }`);
  must(sh.has && sh.frames === 4 && sh.fw === 16, `loadSheet cuts the 64x16 sheet into four 16x16 frames (got ${JSON.stringify(sh)})`);
  const both = await ev(`await Promise.all([S.loadImage('pic2', '${A}test-pic.png'), S.loadSheet('sheet2', '${A}test-sheet.png', 16, 16)]); return S.has('pic2') && S.has('sheet2')`);
  must(both, 'two loads asked at once both finish (Promise.all of loadImage and loadSheet)');
  const again = await ev(`await S.loadImage('pic', '${A}test-pic.png'); return S.has('pic')`);
  must(again, 'loadImage of a key that is already loaded resolves at once');
  const miss = await ev(`try { await S.loadImage('nope', '${A}missing.png'); return 'resolved'; } catch (e) { return String(e && e.message); }`);
  must(/missing\.png/.test(miss), `loadImage of a missing file rejects with an Error naming the address (got ${JSON.stringify(miss)})`);
  const after = await ev(`await S.loadImage('pic3', '${A}test-pic.png'); return S.has('pic3')`);
  must(after, 'loading still works after a failed load');
  const js = await ev(`return await S.getJson('${A}test.json')`);
  must(js && js.hello === 'world' && js.n === 3, `getJson returns the parsed file (got ${JSON.stringify(js)})`);
  const jm = await ev(`try { await S.getJson('${A}nothing.json'); return 'resolved'; } catch (e) { return String(e && e.message); }`);
  must(/nothing\.json/.test(jm), `getJson of a missing file rejects with an Error naming the address (got ${JSON.stringify(jm)})`);
  const fr = await ev(`S.free('pic'); let ok = true; try { S.free('never-loaded'); } catch (e) { ok = false; } return { gone: !S.has('pic'), ok }`);
  must(fr.gone && fr.ok, `free('pic') removes it (has false); free of an unknown key does nothing (got ${JSON.stringify(fr)})`);
  const bad = f.page.errors.filter(e => !/missing\.png|nothing\.json|404/.test(e));
  must(bad.length === 0, `no other errors on the page (got ${bad.slice(0, 2).join(' | ')})`);
} catch (e) { failed++; console.log(`FAIL ${STEP}: ${e && e.message}`); }
finally { await ctx.close(); clearTimeout(watchdog); }
const src = fs.readFileSync(path.resolve(process.cwd(), FILE), 'utf8');
if (/export default/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must have named exports only (engine rule D0)`); }
if (/\b(320|240)\b/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} must take the screen size from config.SCREEN, never write 320 or 240 (engine rule D0)`); }
if (/\bimport\b/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} imports nothing (config is passed to boot)`); }
if (/press-start|assets\/fonts/.test(src)) { failed++; console.log(`FAIL ${STEP}: ${FILE} takes the font's files from config.FONT, never writes their names`); }
console.log(failed ? `FAIL ${STEP}` : `PASS ${STEP}`); process.exit(failed ? 1 : 0);
