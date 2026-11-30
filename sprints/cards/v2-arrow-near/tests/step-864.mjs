// step 864 (systems/hint.js: the arrow for anything beside Rowan, and doors): node plans/v2-arrow-near/tests/step-864.mjs (build folder)
// The author, 28 Nov: "they only activate if you stand right in the right position. They should activate once you step on any square
// on the grid adjacent to it"; "Doors should also have the yellow arrow (the ones that have a room inside)"; and arrows on things with
// nothing to do are wrong. The arrow's target, in order: the faced cell when it holds a person (not Rowan) or a thing with something
// to say now (core/story.js entryFor not null), or a counter; else the first of the cells up, right, down, left of Rowan holding such
// a person or thing; else the first of the faced cell, then up, right, down, left, that is a door of the map whose `to` names a map of
// engine.content.game.maps (the maps in the game; drawn like a thing: top = cell top + thing_dy). A thing with nothing to say now gets no arrow.
import { setUp, FIND } from './_near.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-864: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-864: no answer in 120 s'); process.exit(1); }, 120000);
const g = await setUp();
const J = (x) => JSON.stringify(x);
const at = async (x, y, facing) => { await g.ev(`await __main.engine.walk.enter({map: 'brindlemere', x: ${x}, y: ${y}, facing: '${facing}'}, null); return 1`); await g.wait(500); };
// the arrow's cell: from its first dark row's x (layouts hint rows[0][0] left of the cell's middle); null when hidden
const arrowX = () => g.ev(`const e = __main.engine, L = e.content.layouts.hint; const r = e.draw.drawn().filter((x) => x.layer === L.layer && x.kind === 'rect' && x.h === 1 && x.w === L.rows[0][1]);
  if (r.length !== 1) return r.length ? 'rects ' + r.length : null; const T = e.config.TILE; const sx = r[0].x - L.rows[0][0];
  return Math.round((sx - e.map.toScreen(T / 2, 0).x) / T);`);
try {
  await g.ev(`__main.engine.walk.encounters(false); return 1`);
  const c = await g.ev(`await __main.engine.walk.enter({map: 'brindlemere', x: 6, y: 18, facing: 'down'}, null); ${FIND}`);
  must(c.length > 0, 'set-up: a thing on Brindlemere with a free cell beside it');
  if (c.length) {
    const k = c[0];
    await at(k.nx, k.ny, k.away);
    must(await arrowX() === k.tx, `Rowan at ${k.nx},${k.ny} facing ${k.away}, ${k.thing} on his ${k.toward}: the arrow is over it (column ${k.tx}, got ${await arrowX()})`);
    await at(k.nx, k.ny, k.toward);
    must(await arrowX() === k.tx, `facing it: the arrow is still over it (got ${await arrowX()})`);
    // nothing to say now: no arrow
    await g.ev(`const t = __main.engine.content.pack.things.find((x) => x.id === '${k.thing}'); window.__keep = t.says; t.says = [{when: 'no-such-flag-864', pages: [{text: 'x'}]}]; return 1`);
    await at(k.nx, k.ny, k.away); 
    must(await arrowX() === null, `${k.thing} with nothing to say now: no arrow (got ${await arrowX()})`);
    await at(k.nx, k.ny, k.toward);
    must(await arrowX() === null, `nor when facing it (got ${await arrowX()})`);
    await g.ev(`__main.engine.content.pack.things.find((x) => x.id === '${k.thing}').says = window.__keep; return 1`);
  }
  // doors: Maren's (to maren-cottage, in the game) has the arrow from its doorstep, facing away; the barn's (to nothing) has none
  const doors = await g.ev(`const m = __main.engine.map.current(), M = Object.fromEntries(__main.engine.content.game.maps.map((k) => [k, 1])); const A = __main.engine.actors;
    const alone = (d) => [[0, -1], [1, 0], [0, 1], [-1, 0]].every(([a, b]) => !A.at(d.out.x + a, d.out.y + b));
    return Object.entries(m.doors).filter(([id, d]) => alone(d)).map(([id, d]) => ({id, x: d.x, y: d.y, out: d.out, live: !!(d.to && M[d.to.split('#')[0]])}))`);
  const live = doors.find((d) => d.live), dead = doors.find((d) => !d.live);
  must(live && dead, `set-up: a door into a room and one into nothing (${J(doors.map((d) => [d.id, d.live]))})`);
  const away = (d) => (d.out.y > d.y ? 'down' : d.out.y < d.y ? 'up' : d.out.x > d.x ? 'right' : 'left');
  if (live) { await at(live.out.x, live.out.y, away(live)); must(await arrowX() === live.x, `on ${live.id}'s doorstep facing away: the arrow is over the door (column ${live.x}, got ${await arrowX()})`); }
  if (dead) { await at(dead.out.x, dead.out.y, away(dead)); const x = await arrowX(); must(x !== dead.x, `the ${dead.id} door leads nowhere: no arrow over it (got ${x})`); }
} catch (x) { failed++; console.log(`FAIL step-864: ${x && x.stack}`); }
await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-864' : 'PASS step-864'); process.exit(failed ? 1 : 0);
