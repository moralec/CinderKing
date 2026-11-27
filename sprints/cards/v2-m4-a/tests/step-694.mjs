// step 694 (gfx/fx.js): node plans/v2-m4-a/tests/step-694.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-694: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-694: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-m4-a/assets', rel);
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const {makeClock} = await load('core/clock.js');
const X = await load('gfx/fx.js');
const ov = JSON.parse(fs.readFileSync(asset('game/data/overlays.json'), 'utf8'));
const draw = F.fakeDraw(), hc = F.handClock(makeClock);
const fx = X.createFx({w: 320, h: 240}, draw, hc.clock, {random: () => 0.99});
const drops = () => draw.live().filter((h) => h.layer === 'light' && h.kind === 'rect' && h.w === 1 && h.h === 6);
fx.overlay(ov.storm);   // tint + rain {drops: 60, angle: 20}
let D = drops();
must(D.length === 60, `the rain is a pool of def.rain.drops (60) rectangles of 1 x 6 px on "light" (got ${D.length})`);
must(draw.live().filter((h) => h.layer === 'light' && h.colour === 0x28324a).length === 1, 'the storm\'s tint is drawn too');
must(D[0] && D[0].colour === 0xc8d8f0 && D[0].opacity === 0.7, `a drop is 0xc8d8f0 at alpha 0.7 (got ${D[0] && D[0].colour}, ${D[0] && D[0].opacity})`);
must(D.every((h, i) => h.x === (i * 53) % 320 && h.y === (i * 97) % 240), `drop i starts at x (i * 53) % screen.w, y (i * 97) % screen.h (got drop 3 at ${D[3] && [D[3].x, D[3].y]})`);
for (let i = 0; i < 10; i++) await hc.advance(10);
D = drops();
const dx = Math.round(18 * Math.tan(20 * Math.PI / 180));
must(D[0].y === 18 && D[0].x === dx, `after 100 ms by the clock a drop has fallen 180 px a second * 0.1 = 18 px and moved 18 * tan(20 deg) = ${dx} px right (drop 0 at ${D[0].x}, ${D[0].y})`);
const i5 = 5, y5 = (5 * 97) % 240;   // 5: starts at 245 % 240 = 5
must(D[i5].y === y5 + 18, 'every drop moves the same');
for (let i = 0; i < 190; i++) await hc.advance(10);   // 2 s in all: 360 px, more than the screen's height
D = drops();
must(D.every((h) => h.x >= 0 && h.x < 320 && h.y >= 0 && h.y < 240), 'drops that leave the screen come back on the other side (all stay inside)');
must(D[0].y === 360 - 240, `a drop below the bottom wraps to the top (drop 0 at y ${D[0].y}, wanted 360 - 240 = 120)`);
fx.overlay(null);
must(drops().length === 0 && draw.live().filter((h) => h.layer === 'light').length === 0, 'overlay(null) removes the rain');
const gone = draw.all.filter((h) => h.destroyed && h.w === 1), snap = JSON.stringify(gone.map((h) => [h.x, h.y]));
for (let i = 0; i < 20; i++) await hc.advance(10);
must(JSON.stringify(gone.map((h) => [h.x, h.y])) === snap, 'and the rain stops moving (no frame moves a removed drop)');
fx.overlay(ov.storm); fx.overlay(ov.night);
must(drops().length === 0, 'a new overlay without rain removes the old rain');
} catch (e) { failed++; console.log(`FAIL step-694: ${e && e.stack}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'gfx/fx.js'), 'utf8');
if (/setTimeout|setInterval|requestAnimationFrame|\b320\b|\b240\b|export default/.test(src)) { failed++; console.log('FAIL step-694: gfx/fx.js times only with the clock (no setTimeout, setInterval, requestAnimationFrame), writes no screen number, no default export'); }
console.log(failed ? 'FAIL step-694' : 'PASS step-694'); process.exit(failed ? 1 : 0);
