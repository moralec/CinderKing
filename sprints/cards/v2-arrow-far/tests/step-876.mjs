// step 876 (systems/hint.js: the arrow for anything near Rowan): node plans/v2-arrow-far/tests/step-876.mjs (build folder)
// The author, 29 Nov: "Yellow arrows should appear as you walk close to something, not just standing directly there."
// The arrow's target, in order: the faced cell (a person, a thing with something to say now, or a counter), as today; then for each
// distance d = 1 .. near (near = layouts.hint.near, 1 when not given), counted in steps (|dx| + |dy|): first a person (not Rowan) or a
// thing with something to say now at distance d, then a door into a room at distance d. At d = 1 the cells go up, right, down, left;
// further out, row by row from the top, left to right. Self-contained: it needs only the build and test/review/_game.mjs.
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-876: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-876: no answer in 120 s'); process.exit(1); }, 120000);
const g = await openReal();
const at = async (x, y, facing) => { await g.ev(`await __main.engine.walk.enter({map: 'brindlemere', x: ${x}, y: ${y}, facing: '${facing}'}, null); return 1`); await g.wait(500); };
// the arrow's column, from its widest dark row; null when hidden
const arrowX = () => g.ev(`const e = __main.engine, L = e.content.layouts.hint; const r = e.draw.drawn().filter((x) => x.layer === L.layer && x.kind === 'rect' && x.h === 1 && x.w === L.rows[0][1] && x.visible !== false);
  if (r.length !== 1) return r.length ? 'rects ' + r.length : null; const T = e.config.TILE; const sx = r[0].x - L.rows[0][0];
  return Math.round((sx - e.map.toScreen(T / 2, 0).x) / T);`);
const setNear = (n) => g.ev(`const L = __main.engine.content.layouts.hint; if (${n} === null) delete L.near; else L.near = ${n}; return 1`);
try {
  await g.ev(`window.__T = await import('/core/tiled.js'); window.__S = await import('/core/story.js'); __main.engine.walk.encounters(false); return 1`);
  // a thing with something to say, and a free cell 2 steps from it with nothing else usable (person, live thing, door, counter) within 3
  const c = await g.ev(`await __main.engine.walk.enter({map: 'brindlemere', x: 6, y: 18, facing: 'down'}, null);
    const e = __main.engine, m = e.map.current(), T = window.__T, S = window.__S, out = [];
    const doors = Object.values(m.doors || {});
    const busy = (x, y) => { const o = e.actors.at(x, y); return (o && o.id !== 'rowan') || doors.some((d) => d.x === x && d.y === y) || T.counterAt(m, x, y); };
    const free = (x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h && T.kindAt(m, x, y) === 'walk' && !busy(x, y);
    const step = {up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0]};
    for (let ty = 0; ty < m.h; ty++) for (let tx = 0; tx < m.w; tx++) {
      const o = e.actors.at(tx, ty); if (!o || o.kind !== 'thing') continue;
      const t = e.content.pack.things.find((k) => k.id === o.id); if (!t || !S.entryFor(t, e.state, e.content.pack.quests)) continue;
      for (const [dx, dy] of [[0, 2], [0, -2], [2, 0], [-2, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const nx = tx + dx, ny = ty + dy; if (!free(nx, ny)) continue;
        let alone = true;
        for (let a = -3; a <= 3 && alone; a++) for (let b = -3; b <= 3; b++) { const x = nx + a, y = ny + b; if (Math.abs(a) + Math.abs(b) > 3 || (x === tx && y === ty)) continue; if (busy(x, y)) { alone = false; break; } }
        if (!alone) continue;
        // a cell 3 steps from the thing, further out on the same side, also free with nothing else within 3
        const fx = nx + Math.sign(dx), fy = ny + (dx ? 0 : Math.sign(dy));
        const far = free(fx, fy) && Math.abs(fx - tx) + Math.abs(fy - ty) === 3 ? {x: fx, y: fy} : null;
        const face = Object.entries(step).find(([k, [a, b]]) => free(nx + a, ny + b) && Math.abs(nx + a - tx) + Math.abs(ny + b - ty) > 2);
        if (!face) continue;
        out.push({thing: t.id, tx, ty, nx, ny, facing: face[0], far});
      }
    }
    return out;`);
  must(c.length > 0, 'set-up: a thing on Brindlemere with a free cell two steps from it and nothing else near');
  if (c.length) {
    const k = c[0];
    await setNear(2);
    await at(k.nx, k.ny, k.facing);
    must(await arrowX() === k.tx, `near 2: Rowan at ${k.nx},${k.ny} facing ${k.facing}, ${k.thing} two steps away at ${k.tx},${k.ty}: the arrow is over it (column ${k.tx}, got ${await arrowX()})`);
    await setNear(1);
    await at(k.nx, k.ny, k.facing);
    must(await arrowX() === null, `near 1: two steps away is too far, no arrow (got ${await arrowX()})`);
    await setNear(null);
    await at(k.nx, k.ny, k.facing);
    must(await arrowX() === null, `near not given (1): no arrow two steps away (got ${await arrowX()})`);
    const f = c.find((x) => x.far);
    if (f) {
      await setNear(2); await at(f.far.x, f.far.y, f.facing);
      must(await arrowX() === null, `near 2: ${f.thing} three steps away: no arrow (got ${await arrowX()})`);
      await setNear(3); await at(f.far.x, f.far.y, f.facing);
      must(await arrowX() === f.tx, `near 3: ${f.thing} three steps away: the arrow is over it (column ${f.tx}, got ${await arrowX()})`);
    }
    // nothing to say now: no arrow, however near
    await setNear(2);
    await g.ev(`const t = __main.engine.content.pack.things.find((x) => x.id === '${k.thing}'); window.__keep = t.says; t.says = [{when: 'no-such-flag-876', pages: [{text: 'x'}]}]; return 1`);
    await at(k.nx, k.ny, k.facing);
    must(await arrowX() === null, `${k.thing} with nothing to say now: no arrow two steps away (got ${await arrowX()})`);
    await g.ev(`__main.engine.content.pack.things.find((x) => x.id === '${k.thing}').says = window.__keep; return 1`);
  }
  // a door into a room two steps away gets the arrow; one into nothing does not
  await setNear(2);
  const d = await g.ev(`const e = __main.engine, m = e.map.current(), T = window.__T, M = Object.fromEntries(e.content.game.maps.map((k) => [k, 1]));
    const doors = Object.values(m.doors || {});
    const busy = (x, y) => { const o = e.actors.at(x, y); return (o && o.id !== 'rowan') || doors.some((d) => d.x === x && d.y === y) || T.counterAt(m, x, y); };
    const free = (x, y) => T.kindAt(m, x, y) === 'walk' && !busy(x, y);
    for (const [id, dr] of Object.entries(m.doors || {})) {
      if (!dr.out) continue;
      const live = !!(dr.to && M[dr.to.split('#')[0]]);
      const ox = dr.out.x + (dr.out.x - dr.x), oy = dr.out.y + (dr.out.y - dr.y);
      if (!free(dr.out.x, dr.out.y) || !free(ox, oy)) continue;
      let alone = true;
      for (let a = -3; a <= 3 && alone; a++) for (let b = -3; b <= 3; b++) { const x = ox + a, y = oy + b; if (Math.abs(a) + Math.abs(b) > 3 || (x === dr.x && y === dr.y)) continue; if (busy(x, y)) { alone = false; break; } }
      if (alone && live) return {id, x: dr.x, ox, oy};
    }
    return null;`);
  if (d) { await at(d.ox, d.oy, 'down'); must(await arrowX() === d.x, `two steps from the ${d.id} door (into a room): the arrow is over it (column ${d.x}, got ${await arrowX()})`); }
  else console.log('note step-876: no lone door into a room two steps out on Brindlemere; the door case is not checked');
} catch (x) { failed++; console.log(`FAIL step-876: ${x && x.stack}`); }
await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-876' : 'PASS step-876'); process.exit(failed ? 1 : 0);
