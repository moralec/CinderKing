// step 840 (systems/hint.js): node plans/v2-hint-arrow/tests/step-840.mjs   (in the build folder; exit 0 = pass)
// The arrow over what A would use (author 28 Nov, mockup B): createHint(engine).update(), called every frame, shows a small gold
// arrow (rects from data/layouts.json "hint") over the person, thing or counter Rowan faces while he stands still on the walking map,
// and hides it otherwise. Stand-ins for the engine; the real layouts.json.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-840: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-840: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
const L = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data/layouts.json'), 'utf8')).hint;
must(L && Array.isArray(L.rows) && L.rows.length === 6, 'set-up: data/layouts.json has "hint" with six rows');
const { createHint } = await load('systems/hint.js');
must(typeof createHint === 'function', 'systems/hint.js exports createHint');
// stand-ins
const made = [];
const draw = { rect(layer, x, y, w, h, colour, alpha) {
  const it = { layer, x, y, w, h, colour, alpha: alpha ?? 1, shown: true, dead: false };
  made.push(it);
  return { move(nx, ny) { it.x = nx; it.y = ny; }, show(on) { it.shown = !!on; }, depth() {}, alpha(a) { it.alpha = a; }, destroy() { it.dead = true; } };
} };
const shown = () => made.filter((r) => !r.dead && r.shown);
let now = 0, cam = { x: 100, y: 40 };
const walkMode = { name: 'walk' }, talkMode = { name: 'talk' };
let top = walkMode, busy = false, rowan = { x: 10, y: 10, facing: 'up' };
const occupants = {};   // "x,y" -> {kind, id}
const mapData = { id: 'town', counters: [{ x: 3, y: 4 }] };
const engine = {
  config: { TILE: 16 }, content: { cast: { hero: { id: 'rowan' } }, layouts: { hint: L }, game: { maps: [] },   // game.maps: the rooms a door can lead into (V2AR, 28 Nov); none here
    // a thing shows the arrow only when it has something to say now (V2AR): the well and the box each have a line
    pack: { things: [{ id: 'well', says: [{ pages: ['The village well.'] }] }, { id: 'box', says: [{ pages: ['A box.'] }] }], quests: {} } },
  state: { used: [], flags: {} }, draw,
  clock: { now: () => now },
  input: { top: () => top },
  walk: { mode: walkMode, busy: () => busy },
  map: { current: () => mapData, toScreen: (px, py) => ({ x: px - cam.x, y: py - cam.y }) },
  actors: { where: (who) => (who === 'rowan' ? { ...rowan } : null), at: (x, y) => occupants[`${x},${y}`] || null },
};
const h = createHint(engine);
must(h && typeof h.update === 'function', 'createHint gives {update}');
const fill = parseInt(L.fill.slice(1), 16), ink = parseInt(L.ink.slice(1), 16);
// the arrow's pixels as a set "x,y" -> colour, from the shown rects
const pixels = () => { const m = new Map(); for (const r of shown()) for (let i = 0; i < r.w; i++) for (let j = 0; j < r.h; j++) m.set(`${r.x + i},${r.y + j}`, r.colour); return m; };
// the expected arrow with its top-middle at (cx, top)
const expect = (cx, top) => { const m = new Map(); L.rows.forEach(([dx, w, gold], r) => { for (let i = 0; i < w; i++) m.set(`${cx + dx + i},${top + r}`, ink); if (gold) for (let i = 1; i < w - 1; i++) m.set(`${cx + dx + i},${top + r}`, fill); }); return m; };
const same = (a, b) => a.size === b.size && [...a].every(([k, v]) => b.get(k) === v);
const show = (m) => J([...m].slice(0, 6));
// 1. nothing in front: no arrow
h.update(); must(shown().length === 0, `facing an empty cell: nothing shown (got ${shown().length} rects)`);
// 2. a thing in front (up from 10,10 is 10,9): the arrow over the cell, top at cell top + thing_dy, its middle at the cell's middle
occupants['10,9'] = { kind: 'thing', id: 'well', solid: true };
h.update();
let want = expect(10 * 16 + 8 - cam.x, 9 * 16 + L.thing_dy - cam.y);
must(same(pixels(), want), `facing a thing: the arrow of the six rows over it (got ${show(pixels())}, want ${show(want)})`);
must(shown().every((r) => r.layer === L.layer), `drawn on the "${L.layer}" layer`);
const count = made.length;
for (let i = 0; i < 30; i++) h.update();
must(made.length === count, `updates every frame reuse the same rects (made ${made.length - count} more over 30 frames)`);
// 3. it bobs by the clock: bob px down in every other bob_ms
now = L.bob_ms; h.update();
want = expect(10 * 16 + 8 - cam.x, 9 * 16 + L.thing_dy - cam.y + L.bob);
must(same(pixels(), want), `after bob_ms the arrow is ${L.bob} px lower (got ${show(pixels())})`);
now = 2 * L.bob_ms; h.update();
must(same(pixels(), expect(10 * 16 + 8 - cam.x, 9 * 16 + L.thing_dy - cam.y)), 'and back up after another bob_ms');
// 4. the camera moves: the arrow follows the map
cam = { x: 80, y: 20 }; h.update();
must(same(pixels(), expect(10 * 16 + 8 - cam.x, 9 * 16 + L.thing_dy - cam.y)), 'when the camera moves the arrow stays over the thing');
// 5. walking (busy), another mode on top (a talk box), or Rowan not on the map: hidden
busy = true; h.update(); must(shown().length === 0, 'while Rowan is stepping: hidden'); busy = false;
top = talkMode; h.update(); must(shown().length === 0, 'while another mode (the talk box) is on top: hidden'); top = walkMode;
const keep = rowan; rowan = null; engine.actors.where = () => null; h.update(); must(shown().length === 0, 'Rowan not on the map: hidden');
engine.actors.where = (who) => (who === 'rowan' && rowan ? { ...rowan } : null); rowan = keep;
h.update(); must(shown().length > 0, 'standing still again in front of the thing: shown again');
// 6. a person: above the head, top at feet (cell bottom) + person_dy
occupants['11,10'] = { kind: 'person', id: 'pella', solid: true }; rowan = { x: 10, y: 10, facing: 'right' };
h.update();
must(same(pixels(), expect(11 * 16 + 8 - cam.x, 10 * 16 + 16 + L.person_dy - cam.y)), `facing a person: the arrow above the head (got ${show(pixels())})`);
// 7. the four facings: down and left
occupants['10,11'] = { kind: 'thing', id: 'box', solid: true }; rowan = { x: 10, y: 10, facing: 'down' }; h.update();
must(same(pixels(), expect(10 * 16 + 8 - cam.x, 11 * 16 + L.thing_dy - cam.y)), 'facing down at a thing: over that thing');
// since V2AR (28 Nov, the author: arrows "once you step on any square adjacent"): facing away, the box beside him still has its arrow
rowan = { x: 10, y: 10, facing: 'left' }; h.update();
// the well (up), Pella (right) and the box (down) are all beside him: the first in the order up, right, down, left wins: the well
must(same(pixels(), expect(10 * 16 + 8 - cam.x, 9 * 16 + L.thing_dy - cam.y)), 'facing left, things beside him: the arrow over the first of them, up first (V2AR)');
delete occupants['10,9']; h.update();
must(same(pixels(), expect(11 * 16 + 8 - cam.x, 10 * 16 + 16 + L.person_dy - cam.y)), 'without the well: over Pella, on his right (V2AR)');
delete occupants['11,10']; delete occupants['10,11']; h.update(); must(shown().length === 0, 'facing left at nothing, nothing beside him: hidden');
// 8. a counter cell (nobody on it): the arrow over the counter
rowan = { x: 3, y: 5, facing: 'up' }; h.update();
must(same(pixels(), expect(3 * 16 + 8 - cam.x, 4 * 16 + L.thing_dy - cam.y)), `facing a counter cell: the arrow over it (got ${show(pixels())})`);
// 9. Rowan himself is never a target (a stand-in that reports him on the faced cell)
occupants['3,4'] = { kind: 'person', id: 'rowan', solid: true }; h.update();
// (V2AR: a counter counts only with nobody on it, so this stand-in hides the counter's arrow; Rowan is still never pointed at as a person)
must(!same(pixels(), expect(3 * 16 + 8 - cam.x, 4 * 16 + 16 + L.person_dy - cam.y)), 'a cell reported as Rowan\'s own is not a person to point at');
delete occupants['3,4']; mapData.counters = []; h.update(); must(shown().length === 0, 'no counter, nobody: hidden');
// 10. no walk mode yet (before New game): hidden, no throw
const h2 = createHint({ ...engine, walk: undefined }); let threw = null; try { h2.update(); } catch (e) { threw = e; }
must(!threw, `no walk yet: update does nothing (threw ${threw && threw.message})`);
} catch (x) { failed++; console.log(`FAIL step-840: ${x && x.stack}`); }
console.log(failed ? 'FAIL step-840' : 'PASS step-840'); process.exit(failed ? 1 : 0);
