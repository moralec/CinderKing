// step 892 (systems/walk.js: a door can be walked into from beside it): node plans/v2-reach/tests/step-892.mjs (build folder; exit 0 = pass)
// The author, 29 Nov: "Lets make the entrances to the houses wider, so you can enter if you are at n, n-1 or n+1 on the x axis".
// Walking into a solid cell (the wall beside a door) whose neighbour across the way (left or right of it when walking up or down;
// above or below it when walking left or right) is a door that opens this way (its dir, or none): as if Rowan had walked into the
// door itself: its lock line, or in (no step: he is not in front of it). Walking into a wall with no door beside it: nothing, as today.
import { setUp, LONEDOOR } from './_reach.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-892: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-892: no answer in 170 s'); process.exit(1); }, 170000);
const g = await setUp();
const solid = (x, y) => g.ev(`return __main.engine.map.solid(${x}, ${y})`);
try {
  const d = await g.ev(LONEDOOR);
  must(d, 'set-up: a door into a room on Brindlemere with nobody near its out cell');
  if (d) {
    const room = d.to.split('#')[0];
    const up = d.out.y > d.y;     // the door is entered walking up (its out cell below it)
    const key = up ? 'up' : 'down';
    for (const sx of [d.out.x - 1, d.out.x + 1]) {
      if (!(await solid(sx, d.y))) { console.log(`note step-892: ${sx},${d.y} beside the ${d.name} door is not solid; skipped`); continue; }
      await g.at(sx, d.out.y, key);
      await g.key(key, 2500);
      must(await g.mapId() === room, `at ${sx},${d.out.y}, beside the ${d.name} door's out cell, walking ${key}: in, ${room} (on ${await g.mapId()})`);
    }
    // two cells to the side: a plain wall, nothing
    if (await solid(d.out.x - 2, d.y) && !(await solid(d.out.x - 2, d.out.y))) {
      await g.at(d.out.x - 2, d.out.y, key);
      await g.key(key, 1500);
      const r = await g.rowan();
      must(await g.mapId() === 'brindlemere' && r.x === d.out.x - 2 && r.y === d.out.y && !(await g.talking()), `two cells to the side of the door, walking ${key} into the wall: nothing (on ${await g.mapId()} at ${r.x},${r.y})`);
    }
  }
  // a door that leads nowhere: walked into from in front it says its lock line; from beside it, the same line
  const n = await g.ev(`const m = __main.engine.map.current(); const r = Object.entries(m.doors).find(([k, d]) => !d.to && d.out && d.out.y > d.y); return r ? {name: r[0], ...r[1]} : null`);
  if (n) {
    await g.at(n.out.x, n.out.y, 'up'); await g.key('up', 900);
    const front = await g.talking();
    const lineFront = front ? await g.ev(`return __main.engine.text.drawn().filter((t) => t.layer === 'box').map((t) => t.text).join(' ')`) : null;
    await g.close2();
    if (front && await solid(n.out.x + 1, n.y)) {
      await g.at(n.out.x + 1, n.out.y, 'up'); await g.key('up', 900);
      const side = await g.talking();
      const lineSide = side ? await g.ev(`return __main.engine.text.drawn().filter((t) => t.layer === 'box').map((t) => t.text).join(' ')`) : null;
      must(side && lineSide === lineFront, `the ${n.name} door (leads nowhere): from beside it, the same lock line as from in front (${JSON.stringify(lineFront)} / ${JSON.stringify(lineSide)})`);
      await g.close2();
    } else console.log(`note step-892: the ${n.name} door says no line from in front; the lock-line case is not checked`);
  }
} catch (x) { failed++; console.log(`FAIL step-892: ${x && x.stack}`); }
await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-892' : 'PASS step-892'); process.exit(failed ? 1 : 0);
