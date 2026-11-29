// step 891 (systems/walk.js: A acts on what the yellow arrow points at): node plans/v2-reach/tests/step-891.mjs (build folder; exit 0 = pass)
// The author, 29 Nov: "if the yellow arrow appears you should be able to interact with things from that location. Entering a house
// should also be acceptable with A". A takes its target from systems/reach.js reachTarget (step 890), the arrow's own: Rowan turns
// toward it (facingToward: the larger axis), then a person is talked to, a thing runs its entry, a counter's keeper is talked to as
// today; a door into a room is gone through as walking into it is (a door next to him in a straight line: a step onto it, then in).
import fs from 'node:fs';
import path from 'node:path';
import { setUp, FIND2, LONEDOOR, toward } from './_reach.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-891: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-891: no answer in 170 s'); process.exit(1); }, 170000);
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/walk.js'), 'utf8');
must(!/\b(Phaser|window|document)\b/.test(src) && !/export\s+default/.test(src), 'systems/walk.js: named exports only, no Phaser, window or document');
must(/from\s+'\.\/reach\.js'/.test(src) && /reachTarget\(engine\)/.test(src), "systems/walk.js: A takes its target from reachTarget(engine) (import from './reach.js')");
const g = await setUp();
try {
  // a live thing two steps off, diagonal when there is one: A turns Rowan toward it and runs its entry (a box opens)
  await g.at(6, 18, 'down');
  const c = await g.ev(FIND2('thing'));
  const k = c.find((x) => x.diag) || c[0];
  must(k, 'set-up: a live thing on Brindlemere with a free cell two steps from it');
  if (k) {
    await g.at(k.nx, k.ny, k.away);
    await g.key('a');
    const r = await g.rowan(), want = toward(k);
    must(Array.isArray(want) ? want.includes(r.facing) : r.facing === want, `A at ${k.nx},${k.ny} facing ${k.away}: Rowan turns toward ${k.id} at ${k.tx},${k.ty} (${JSON.stringify(want)}, facing ${r.facing})`);
    must(await g.talking(), `and ${k.id}'s entry runs: a box opens`);
    await g.close2();
  }
  // a person two steps off: A talks to them
  const p = (await g.ev(FIND2('person')))[0];
  if (p) {
    await g.at(p.nx, p.ny, p.away);
    await g.key('a');
    must(await g.talking(), `A two steps from ${p.id} at ${p.tx},${p.ty} (Rowan at ${p.nx},${p.ny}): they talk`);
    await g.close2();
  } else console.log('note step-891: no lone person two steps out on Brindlemere now; the person case is not checked');
  // a door into a room: on its out cell facing away, A goes in (the room's map); and from one cell further out, too
  const d = await g.ev(LONEDOOR);
  must(d, 'set-up: a door into a room on Brindlemere with nobody near its out cell');
  if (d) {
    const room = d.to.split('#')[0];
    await g.at(d.out.x, d.out.y, 'down');
    await g.key('a', 2500);
    must(await g.mapId() === room, `A on the out cell of the ${d.name} door facing down: Rowan goes in, ${room} (on ${await g.mapId()})`);
    await g.at(d.out.x, d.out.y + 1, 'left');
    await g.key('a', 2500);
    must(await g.mapId() === room, `A two cells below the ${d.name} door, facing left: in as well (on ${await g.mapId()})`);
  }
  // nothing near: A does nothing
  if (d) {
    await g.at(d.out.x, d.out.y + 3, 'down');
    const before = await g.rowan();
    await g.key('a');
    const after = await g.rowan();
    must(await g.mapId() === 'brindlemere' && !(await g.talking()) && after.x === before.x && after.y === before.y, 'A with nothing in reach: nothing happens');
  }
} catch (x) { failed++; console.log(`FAIL step-891: ${x && x.stack}`); }
await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-891' : 'PASS step-891'); process.exit(failed ? 1 : 0);
