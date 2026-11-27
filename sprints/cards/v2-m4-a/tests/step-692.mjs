// step 692 (gfx/fx.js): node plans/v2-m4-a/tests/step-692.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-692: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-692: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-m4-a/assets', rel);
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const {makeClock} = await load('core/clock.js');
const X = await load('gfx/fx.js');
const ov = JSON.parse(fs.readFileSync(asset('game/data/overlays.json'), 'utf8'));
const draw = F.fakeDraw(), hc = F.handClock(makeClock);
const fx = X.createFx({w: 320, h: 240}, draw, hc.clock);
for (const f of ['fade', 'isBlack', 'fading', 'overlay']) must(fx && typeof fx[f] === 'function', `createFx returns {fade, isBlack, fading, overlay, ...} (missing ${f}; keep part 1)`);
const light = () => draw.live().filter((h) => h.layer === 'light');
must(light().length === 0, 'no overlay at first: nothing on the "light" layer');
const r = fx.overlay(ov.night);
must(r === undefined, 'overlay returns nothing');
let L = light();
must(L.length === 1 && L[0].kind === 'rect' && L[0].x === 0 && L[0].y === 0 && L[0].w === 320 && L[0].h === 240, `overlay(night) draws one rectangle over the whole screen on "light" (got ${JSON.stringify(L.map((h) => [h.kind, h.x, h.y, h.w, h.h]))})`);
must(L[0] && L[0].colour === 0x101a40 && L[0].opacity === 0.6, `its colour is the tint as a number and its alpha the def's (got ${L[0] && L[0].colour}, ${L[0] && L[0].opacity})`);
fx.overlay(ov['storm-indoor']);
L = light();
must(L.length === 1 && L[0].colour === 0x28324a && L[0].opacity === 0.25, `a new overlay replaces the old (got ${JSON.stringify(L.map((h) => [h.colour, h.opacity]))})`);
fx.overlay(null);
must(light().length === 0, 'overlay(null) takes the overlay away');
fx.overlay(null);
must(light().length === 0, 'overlay(null) twice is fine');
fx.overlay({alpha: 0.5});
must(light().length === 0, 'a def with no tint draws no tint');
fx.overlay(null);
must(throws(() => fx.overlay('night'), /night/), 'overlay of something that is not a def (an id string) throws naming it');
const d2 = F.fakeDraw(); const fx2 = X.createFx({w: 400, h: 300}, d2, hc.clock); fx2.overlay(ov.night);
must(d2.live().some((h) => h.layer === 'light' && h.w === 400 && h.h === 300), 'the tint is the screen\'s size (screen.w, screen.h)');
const p = fx.fade('out', 100); const st = await hc.run(p, 10);
must(st.done && fx.isBlack(), 'fade still works (part 1 kept)');
} catch (e) { failed++; console.log(`FAIL step-692: ${e && e.stack}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'gfx/fx.js'), 'utf8');
if (/setTimeout|setInterval|requestAnimationFrame|\b320\b|\b240\b|export default/.test(src)) { failed++; console.log('FAIL step-692: gfx/fx.js times only with the clock (no setTimeout, setInterval, requestAnimationFrame), writes no screen number, no default export'); }
console.log(failed ? 'FAIL step-692' : 'PASS step-692'); process.exit(failed ? 1 : 0);
