// step 693 (gfx/fx.js): node plans/v2-m4-a/tests/step-693.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-693: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-693: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-m4-a/assets', rel);
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const {makeClock} = await load('core/clock.js');
const X = await load('gfx/fx.js');
const ov = JSON.parse(fs.readFileSync(asset('game/data/overlays.json'), 'utf8'));
const white = (d) => d.live().filter((h) => h.layer === 'light' && h.kind === 'rect' && h.colour === 0xffffff);
// flash(ms)
let draw = F.fakeDraw(), hc = F.handClock(makeClock);
let fx = X.createFx({w: 320, h: 240}, draw, hc.clock);
must(typeof fx.flash === 'function', 'createFx returns flash too');
fx.overlay(ov.night);
const p = fx.flash(50);
must(p && typeof p.then === 'function', 'flash(ms) returns a promise');
let w = white(draw);
must(w.length === 1 && w[0].x === 0 && w[0].y === 0 && w[0].w === 320 && w[0].h === 240, `flash draws a white (0xffffff) rectangle over the whole screen on "light" at once (got ${JSON.stringify(w.map((h) => [h.x, h.y, h.w, h.h]))})`);
const all = draw.live().filter((h) => h.layer === 'light');
must(all.indexOf(w[0]) > all.findIndex((h) => h.colour === 0x101a40), 'the flash is drawn after (in front of) the tint');
let done = false; p.then(() => { done = true; });
await hc.advance(40);
must(!done && white(draw).length === 1, 'it stays while the time has not passed (by the clock)');
await hc.advance(10);
must(done && white(draw).length === 0, 'after ms it is gone and the promise resolves');
const p2 = fx.flash(); const st = await hc.run(p2, 10, 1000);
must(st.done && st.ms >= 90 && st.ms <= 100, `flash() with no ms lasts 90 ms (took ${st.ms})`);
// the timed flash of an overlay
draw = F.fakeDraw(); hc = F.handClock(makeClock); const heard = [];
fx = X.createFx({w: 320, h: 240}, draw, hc.clock, {random: () => 0, sound: (id) => heard.push(id)});
fx.overlay(ov['storm-indoor']);   // flash every 4000-8000 ms, 90 ms, sound thunder
for (let t = 0; t < 3990; t += 10) await hc.advance(10);
must(white(draw).length === 0 && heard.length === 0, 'no flash before the shortest wait (every[0] with random() 0)');
for (let t = 0; t < 20 && !white(draw).length; t += 10) await hc.advance(10);
must(white(draw).length === 1, 'the overlay flashes after every[0] + random() * (every[1] - every[0]) ms');
must(heard.length === 1 && heard[0] === 'thunder', `each flash asks for its sound through extras.sound (heard ${JSON.stringify(heard)})`);
for (let t = 0; t < 100; t += 10) await hc.advance(10);
must(white(draw).length === 0, 'the flash lasts the def\'s ms (90), then goes');
for (let t = 0; t < 4100 && heard.length < 2; t += 10) await hc.advance(10);
must(heard.length === 2, 'and it comes again: the next wait starts when the flash ends');
fx.overlay(null);
for (let t = 0; t < 10000; t += 50) await hc.advance(50);
must(heard.length === 2 && white(draw).length === 0, 'overlay(null) stops the flashes');
// random in the middle
draw = F.fakeDraw(); hc = F.handClock(makeClock); const h2 = [];
fx = X.createFx({w: 320, h: 240}, draw, hc.clock, {random: () => 0.5, sound: (id) => h2.push(hc.now())});
const t0 = hc.now(); fx.overlay(ov['storm-indoor']);
for (let t = 0; t < 7000 && !h2.length; t += 10) await hc.advance(10);
must(h2.length === 1 && Math.abs(h2[0] - t0 - 6000) <= 10, `random() 0.5 waits 4000 + 0.5 * 4000 = 6000 ms (waited ${h2[0] - t0})`);
fx.overlay(ov.night);
for (let t = 0; t < 10000; t += 50) await hc.advance(50);
must(h2.length === 1, 'a new overlay without flash stops the old one\'s flashes');
const fx3 = X.createFx({w: 320, h: 240}, F.fakeDraw(), hc.clock); fx3.overlay(ov['storm-indoor']);
for (let t = 0; t < 9000; t += 100) await hc.advance(100);
must(true, 'with no extras the flashes still run (no sound asked)');
} catch (e) { failed++; console.log(`FAIL step-693: ${e && e.stack}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'gfx/fx.js'), 'utf8');
if (/setTimeout|setInterval|requestAnimationFrame|\b320\b|\b240\b|export default/.test(src)) { failed++; console.log('FAIL step-693: gfx/fx.js times only with the clock (no setTimeout, setInterval, requestAnimationFrame), writes no screen number, no default export'); }
console.log(failed ? 'FAIL step-693' : 'PASS step-693'); process.exit(failed ? 1 : 0);
