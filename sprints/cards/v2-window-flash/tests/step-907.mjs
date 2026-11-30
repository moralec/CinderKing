// step 907 (gfx/fx.js: the storm's flash only at the windows): node plans/v2-window-flash/tests/step-907.mjs (build folder; exit 0 = pass)
// The author, 30 Nov: "Game still has the old full screen flashing lights instead of only the window of the hero['s house]"; the script
// (PROLOGUE-SCRIPT.md, the storm night): "rain on the roof, a flash at the window now and then". flash(ms, areas): with a list of
// screen boxes [x, y, w, h] it draws one white rect per box on "light" (an empty list: none, the thunder still comes); without one, the
// whole screen as before. The overlay's flash loop: when def.flash.at is a string and createFx's extras has flashAreas(flash), each
// flash asks it for the boxes (the camera may have moved) and draws those, with def.flash.alpha (1 when absent).
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-907: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-907: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
  const F = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-window-flash/tests/fakes.mjs')).href);
  const {makeClock} = await load('core/clock.js');
  const X = await load('gfx/fx.js');
  const white = (d) => d.live().filter((h) => h.layer === 'light' && h.kind === 'rect' && h.colour === 0xffffff);
  const box = (h) => [h.x, h.y, h.w, h.h];
  // 1. flash(ms) with no areas: the whole screen, as before (step 693)
  { const d = F.fakeDraw(), hc = F.handClock(makeClock), fx = X.createFx({w: 320, h: 240}, d, hc.clock);
    const p = fx.flash(50); const w = white(d);
    must(w.length === 1 && J(box(w[0])) === J([0, 0, 320, 240]), `flash(50) still lights the whole screen (got ${J(w.map(box))})`);
    await hc.run(p, 10, 500); must(white(d).length === 0, 'and is gone after its time'); }
  // 2. flash(ms, areas): one white rect per box, nothing else; gone after the time
  { const d = F.fakeDraw(), hc = F.handClock(makeClock), fx = X.createFx({w: 320, h: 240}, d, hc.clock);
    const p = fx.flash(60, [[112, 8, 16, 32], [200, 8, 16, 32]]); const w = white(d);
    must(w.length === 2 && J(w.map(box)) === J([[112, 8, 16, 32], [200, 8, 16, 32]]), `flash(60, two boxes) draws exactly those two white rects (got ${J(w.map(box))})`);
    const st = await hc.run(p, 10, 500); must(st.done && st.ms >= 60 && st.ms <= 70, `it lasts its 60 ms (took ${st.ms})`); must(white(d).length === 0, 'both are gone after it');
    const p2 = fx.flash(40, []); must(white(d).length === 0, 'flash(40, []) draws nothing (no window in sight)'); const st2 = await hc.run(p2, 10, 500);
    must(st2.done && st2.ms >= 40, `and still waits its 40 ms (took ${st2.ms})`);
    const p3 = fx.flash(30, [[5, 6, 7, 8]], 0.75); const w3 = white(d);
    must(w3.length === 1 && w3[0].opacity === 0.75, `flash(ms, areas, alpha) draws with that alpha (got ${J(w3.map((h) => h.opacity))})`); await hc.run(p3, 10, 500); }
  // 3. the overlay's flash loop asks extras.flashAreas when def.flash.at is set
  { const d = F.fakeDraw(), hc = F.handClock(makeClock); const asked = []; let boxes = [[100, 0, 16, 32]];
    const fx = X.createFx({w: 320, h: 240}, d, hc.clock, {random: () => 0, sound: () => {}, flashAreas: (f) => { asked.push(f); return boxes; }});
    const def = {tint: '#28324a', alpha: 0.25, flash: {every: [100, 100], ms: 50, at: 'window', alpha: 0.9}};
    fx.overlay(def); await hc.advance(100); await hc.advance(1);
    let w = white(d);
    must(asked.length === 1 && asked[0] === def.flash, `the loop asks flashAreas(def.flash) once per flash (asked ${asked.length})`);
    must(w.length === 1 && J(box(w[0])) === J([100, 0, 16, 32]) && w[0].opacity === 0.9, `and lights only its box, at def.flash.alpha (got ${J(w.map((h) => [box(h), h.opacity]))})`);
    await hc.advance(60); boxes = [[60, 0, 16, 32]]; await hc.advance(100); await hc.advance(1);
    w = white(d); must(w.length === 1 && w[0].x === 60, `the next flash asks again (the camera moved): its new box (got ${J(w.map(box))})`);
    await hc.advance(60); fx.overlay(null); }
  // 4. without `at` (the outdoor storm), or without flashAreas: the whole screen
  { const d = F.fakeDraw(), hc = F.handClock(makeClock);
    const fx = X.createFx({w: 320, h: 240}, d, hc.clock, {random: () => 0, sound: () => {}, flashAreas: () => [[1, 2, 3, 4]]});
    fx.overlay({flash: {every: [100, 100], ms: 50}}); await hc.advance(100); await hc.advance(1);
    let w = white(d); must(w.length === 1 && J(box(w[0])) === J([0, 0, 320, 240]), `a flash with no "at" lights the whole screen (got ${J(w.map(box))})`);
    await hc.advance(60); fx.overlay(null);
    const d2 = F.fakeDraw(), hc2 = F.handClock(makeClock), fx2 = X.createFx({w: 320, h: 240}, d2, hc2.clock, {random: () => 0});
    fx2.overlay({flash: {every: [100, 100], ms: 50, at: 'window'}}); await hc2.advance(100); await hc2.advance(1);
    w = white(d2); must(w.length === 1 && w[0].w === 320, `"at" with no flashAreas given: the whole screen (got ${J(w.map(box))})`); await hc2.advance(60); fx2.overlay(null); }
} catch (e) { failed++; console.log(`FAIL step-907: ${e && e.stack}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'gfx/fx.js'), 'utf8');
if (/setTimeout|setInterval|requestAnimationFrame|export default/.test(src)) { failed++; console.log('FAIL step-907: gfx/fx.js times only with the clock and has named exports only'); }
console.log(failed ? 'FAIL step-907' : 'PASS step-907'); process.exit(failed ? 1 : 0);
