// step 982 (gfx/fx.js: a flash's strikes light the room, the window most): node plans/v2-storm-light/tests/step-982.mjs (build folder;
// exit 0 = pass). Design storm-light, changes 1-8: a flash with `strikes` picks one by weight (extras.random); one level k(t) (1 in
// each flicker span, 0 between, falling to 0 over `fade` after the last); the room light over extras.mapArea() for a flash `at` a spot
// (else, or with no mapArea, the whole screen) at room x k; at the spot's box (extras.flashAreas) the window at window x k, `glow.px`
// frames and the beam's rows, cut to the map's area; all made once, alpha and place each frame, gone at once when the overlay changes;
// the thunder `delay_ms` after, kept across an overlay with a flash, dropped by one without; the next wait after the light ends.
// A flash with no strikes is today's (steps 693 and 907 must still pass: run them too).
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-982: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-982: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-982: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
const J = (x) => JSON.stringify(x), near = (a, b) => Math.abs(a - b) < 1e-6;
try {
  const F = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-storm-light/tests/fakes.mjs')).href);
  const { makeClock } = await load('core/clock.js');
  const X = await load('gfx/fx.js');
  const LIGHT = 0xdce8ff;
  const lit = (d, c = LIGHT) => d.live().filter((h) => h.layer === 'light' && h.kind === 'rect' && h.colour === c);
  const box = (h) => [h.x, h.y, h.w, h.h];
  const A = { id: 'a', weight: 1, room: 0.4, window: 1, beam: 0.5, flicker: [[0, 50], [100, 150]], sound: 'tn', delay_ms: 30 };
  const B = { id: 'b', weight: 3, room: 0.2, window: 0.8, beam: 0.3, flicker: [[0, 40]], sound: 'tf', delay_ms: 500 };
  const flashDef = (more = {}) => ({ tint: '#28324a', alpha: 0.25, flash: { every: [100, 100], at: 'window', box: [9, 1, 15, 12], light: '#dce8ff', fade: 100,
    glow: { px: 2, alpha: 0.5 }, beam: { length: 10, left: 4, right: 2 }, strikes: [A, B], ...more } });
  const setUp = (r, more = {}) => {
    const d = F.fakeDraw(), hc = F.handClock(makeClock), heard = [], w = { area: [48, 33, 224, 176], spot: [153, 50, 15, 12] };
    const ex = { random: () => r, sound: (id) => heard.push([id, hc.now()]), flashAreas: () => [w.spot], mapArea: () => w.area, ...more };
    return { d, hc, heard, w, fx: X.createFx({ w: 320, h: 240 }, d, hc.clock, ex) };
  };
  // the room light (the rect the size of the map's area, or of the screen) and the window (the spot's box) of a strike
  const sort = (d, w) => { const L = lit(d);
    return { room: L.find((h) => h.w === w.area[2] && h.h === w.area[3]) || L.find((h) => h.w === 320 && h.h === 240), win: L.find((h) => J(box(h)) === J(w.spot)) }; };

  // the glow's lines (frame j of px: top, bottom, left, right around the box) and the beam's rows (1 px tall under the box, not glow)
  const glowBoxes = (spot, px) => { const [bx, by, bw, bh] = spot, out = [];
    for (let j = 1; j <= px; j++) out.push([bx - j, by - j, bw + 2 * j, 1], [bx - j, by + bh + j - 1, bw + 2 * j, 1], [bx - j, by - j + 1, 1, bh + 2 * j - 2], [bx + bw + j - 1, by - j + 1, 1, bh + 2 * j - 2]);
    return out.map(J); };
  const isGlow = (h, spot, px) => glowBoxes(spot, px).includes(J(box(h)));
  const beamRows = (d, spot, px) => lit(d).filter((h) => h.h === 1 && h.y >= spot[1] + spot[3] && !isGlow(h, spot, px)).sort((a, b) => a.y - b.y);

  // 1. the first strike: picked by weight, its parts, k = 1 at once
  { const o = setUp(0.1); o.fx.overlay(flashDef()); await o.hc.advance(100); const t0 = o.hc.now();
    const s = o.fx.lastStrike && o.fx.lastStrike();
    must(s && s.index === 0 && s.id === 'a' && s.at === t0, `random 0.1 picks the first strike (weights 1 and 3): lastStrike {index 0, id "a", at ${t0}} (got ${J(s)})`);
    const p = sort(o.d, o.w);
    must(p.room && J(box(p.room)) === J([48, 33, 224, 176]) && near(p.room.opacity, 0.4), `the room light: the map's area [48, 33, 224, 176] in the light colour at room 0.4 (got ${J(p.room && [box(p.room), p.room.opacity])})`);
    must(p.win && near(p.win.opacity, 1), `the window: the spot's box at window 1 (got ${J(p.win && p.win.opacity)})`);
    const glow = lit(o.d).filter((h) => isGlow(h, o.w.spot, 2));
    must(glow.length === 8, `glow.px 2: two frames of four lines each (got ${glow.length})`);
    const top1 = glow.find((h) => h.y === 49 && h.h === 1);
    must(top1 && J(box(top1)) === J([152, 49, 17, 1]) && near(top1.opacity, 0.5 * (1 - 1 / 3)), `the first frame's top line [152, 49, 17, 1] at glow.alpha x (1 - 1/3) (got ${J(top1 && [box(top1), top1.opacity])})`);
    const rows = beamRows(o.d, o.w.spot, 2);
    must(rows.length === 10, `beam.length 10: ten rows (got ${rows.length})`);
    must(rows[0] && J(box(rows[0])) === J([153, 62, 15, 1]) && near(rows[0].opacity, 0.5), `row 0 under the box: [153, 62, 15, 1] at beam 0.5 (got ${J(rows[0] && [box(rows[0]), rows[0].opacity])})`);
    must(rows[9] && J(box(rows[9])) === J([149, 71, 21, 1]) && near(rows[9].opacity, 0.05), `row 9 leans out (left 4, right 2): [149, 71, 21, 1] at 0.5 x 0.1 (got ${J(rows[9] && [box(rows[9]), rows[9].opacity])})`);
    const made = lit(o.d).length;
    // 2. k(t): between the spans 0, in the second 1, then the fade, then gone
    await o.hc.advance(20); must(near(sort(o.d, o.w).room.opacity, 0.4), 'at 20 ms (in the first span) still room 0.4');
    await o.hc.advance(40); let q = sort(o.d, o.w);
    must(lit(o.d).every((h) => h.opacity === 0), `at 60 ms (between the spans) every part at 0 (got ${J(lit(o.d).map((h) => h.opacity).filter((a) => a !== 0))})`);
    must(lit(o.d).length === made, `the parts are made once, not again each frame (${made}, then ${lit(o.d).length})`);
    must(o.heard.length === 1 && o.heard[0][0] === 'tn' && o.heard[0][1] >= t0 + 30, `the thunder after delay_ms 30 (heard ${J(o.heard)}, strike at ${t0})`);
    await o.hc.advance(50); q = sort(o.d, o.w); must(near(q.room.opacity, 0.4) && near(q.win.opacity, 1), 'at 110 ms (the second span) lit again');
    o.w.area = [40, 30, 224, 176]; o.w.spot = [145, 47, 15, 12];
    await o.hc.advance(60); q = sort(o.d, o.w);
    must(q.room && near(q.room.opacity, 0.4 * 0.8), `at 170 ms (20 of the 100 ms fade) room 0.4 x 0.8 (got ${q.room && q.room.opacity})`);
    must(q.room && q.room.x === 40 && q.room.y === 30, `the room light follows the map's area each frame (got ${J(q.room && box(q.room))})`);
    must(q.win && near(q.win.opacity, 0.8), `the window follows its spot: at the new box, window 1 x 0.8 (got ${J(q.win && [box(q.win), q.win.opacity])})`);
    await o.hc.advance(90);
    must(lit(o.d).length === 0, `after the light (150 + 100 ms) every part is gone (left ${lit(o.d).length})`);
    // 3. the next wait starts when the light ends
    const end = o.hc.now(); await o.hc.advance(99);
    must(o.fx.lastStrike().at === t0, `no new strike before every (100 ms) has passed since the light ended (at ${o.fx.lastStrike().at})`);
    await o.hc.advance(1); must(o.fx.lastStrike().at === end + 100, `the next strike ${100} ms after the light ended (${end + 100}, got ${o.fx.lastStrike().at})`);
    o.fx.overlay(null); await o.hc.advance(1); }

  // 4. weights: random 0.24 is still the first (0.96 < 1), 0.5 and 0.99 the second
  for (const [r, want] of [[0.24, 0], [0.5, 1], [0.99, 1]]) { const o = setUp(r); o.fx.overlay(flashDef()); await o.hc.advance(100);
    must(o.fx.lastStrike().index === want, `random ${r}: strike ${want} (got ${o.fx.lastStrike().index})`); o.fx.overlay(null); await o.hc.advance(1); }

  // 5. no `at`: the whole screen, nothing else; `at` with no mapArea: the whole screen with the window
  { const o = setUp(0.1); const def = flashDef(); delete def.flash.at; delete def.flash.box; o.fx.overlay(def); await o.hc.advance(100);
    must(lit(o.d).length === 1 && J(box(lit(o.d)[0])) === J([0, 0, 320, 240]), `no "at": one rect, the whole screen (got ${J(lit(o.d).map(box))})`);
    o.fx.overlay(null); await o.hc.advance(1); }
  { const o = setUp(0.1, { mapArea: undefined }); o.fx.overlay(flashDef()); await o.hc.advance(100);
    must(lit(o.d).some((h) => J(box(h)) === J([0, 0, 320, 240])) && lit(o.d).some((h) => J(box(h)) === J([153, 50, 15, 12])), `"at" with no mapArea: the whole screen and the window (got ${J(lit(o.d).map(box).slice(0, 3))})`);
    o.fx.overlay(null); await o.hc.advance(1); }
  { const o = setUp(0.1, { mapArea: () => null }); o.fx.overlay(flashDef()); await o.hc.advance(100);
    must(lit(o.d).some((h) => J(box(h)) === J([0, 0, 320, 240])), 'mapArea() null (no map): the whole screen'); o.fx.overlay(null); await o.hc.advance(1); }

  // 6. the beam's rows are cut to the map's area
  { const o = setUp(0.1); o.w.area = [151, 33, 100, 33]; o.fx.overlay(flashDef()); await o.hc.advance(100);
    const rows = beamRows(o.d, o.w.spot, 2);
    must(rows.length === 4 && rows.every((h) => h.y < 66), `rows below the area (y 66 on) are left out (got ys ${J(rows.map((h) => h.y))})`);
    must(rows.every((h) => h.x >= 151), `rows start inside the area (x 151 on; got ${J(rows.map((h) => h.x))})`);
    o.fx.overlay(null); await o.hc.advance(1); }

  // 7. the light colour left out is white; no fade: gone right after the last span
  { const o = setUp(0.5); const def = flashDef(); delete def.flash.light; delete def.flash.fade; o.fx.overlay(def); await o.hc.advance(100);
    must(lit(o.d, 0xffffff).length > 0 && lit(o.d).length === 0, 'no light: the parts are white');
    await o.hc.advance(39); must(lit(o.d, 0xffffff).length > 0, 'still lit at 39 ms (span 0-40)');
    await o.hc.advance(1); must(lit(o.d, 0xffffff).length === 0, `no fade: gone at 40 ms (left ${lit(o.d, 0xffffff).length})`);
    o.fx.overlay(null); await o.hc.advance(1); }

  // 8. the overlay changes in the middle of a strike: every part at once; the thunder kept or dropped
  { const o = setUp(0.1); o.fx.overlay(flashDef()); await o.hc.advance(100); await o.hc.advance(10);
    o.fx.overlay(null); await o.hc.advance(1);
    must(lit(o.d).length === 0, `overlay(null) mid-strike: every part gone by the next frame (left ${lit(o.d).length})`);
    await o.hc.advance(100); must(o.heard.length === 0, `and the thunder not heard yet is dropped (heard ${J(o.heard)})`); }
  { const o = setUp(0.1); o.fx.overlay(flashDef()); await o.hc.advance(100); await o.hc.advance(10);
    o.fx.overlay({ tint: '#ffe0a0', alpha: 0.14 }); await o.hc.advance(100);
    must(o.heard.length === 0 && lit(o.d).length === 0, `an overlay with no flash (the morning) drops it too (heard ${J(o.heard)})`); }
  { const o = setUp(0.1); o.fx.overlay(flashDef()); await o.hc.advance(100); await o.hc.advance(10);
    o.fx.overlay(flashDef({ every: [5000, 5000] })); await o.hc.advance(1);
    must(lit(o.d).length === 0, 'a new overlay with a flash (out into the storm): the old strike\'s parts go');
    await o.hc.advance(50); must(o.heard.length === 1 && o.heard[0][0] === 'tn', `but its thunder is still heard (heard ${J(o.heard)})`);
    o.fx.overlay(null); await o.hc.advance(1); }

  // 9. flash(ms, areas, alpha) itself is unchanged (the arena's warning calls it)
  { const d = F.fakeDraw(), hc = F.handClock(makeClock), fx = X.createFx({ w: 320, h: 240 }, d, hc.clock);
    const p = fx.flash(50); const w = d.live().filter((h) => h.layer === 'light' && h.colour === 0xffffff);
    must(w.length === 1 && J(box(w[0])) === J([0, 0, 320, 240]) && w[0].opacity === 1, 'flash(50) still one white rect over the screen');
    await hc.run(p, 10, 500); must(fx.lastStrike() === null, 'lastStrike() is null when no strike has come'); }
} catch (e) { failed++; console.log(`FAIL step-982: ${e && e.stack}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'gfx/fx.js'), 'utf8');
if (/setTimeout|setInterval|requestAnimationFrame|export default/.test(src)) { failed++; console.log('FAIL step-982: gfx/fx.js times only with the clock and has named exports only'); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-982' : 'PASS step-982'); process.exit(failed ? 1 : 0);
