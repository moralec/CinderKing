// step 890 (systems/reach.js, and systems/hint.js drawing from it): node plans/v2-reach/tests/step-890.mjs (build folder; exit 0 = pass)
// The author, 29 Nov: "if the yellow arrow appears you should be able to interact with things from that location". The arrow's target
// moves out of systems/hint.js into systems/reach.js, reachTarget(engine), so that A (step 891) can use the very same choice:
// {kind: 'person' | 'thing' | 'counter' | 'door', x, y, id | name} or null, chosen exactly as the arrow chooses today (steps 864, 876).
// facingToward(from, x, y): the larger axis; on a diagonal Rowan keeps his facing if it points along one of the two, else up or down.
import fs from 'node:fs';
import path from 'node:path';
import { setUp, FIND2, LONEDOOR } from './_reach.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-890: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-890: no answer in 150 s'); process.exit(1); }, 150000);
const file = (p) => { try { return fs.readFileSync(path.resolve(process.cwd(), p), 'utf8'); } catch { return null; } };
const src = file('systems/reach.js');
must(src !== null, 'systems/reach.js exists');
if (src !== null) {
  must(!/\b(Phaser|window|document)\b/.test(src) && !/export\s+default/.test(src), 'systems/reach.js: named exports only, no Phaser, window or document');
  must(/export\s+function\s+reachTarget\b/.test(src) && /export\s+function\s+facingToward\b/.test(src), 'systems/reach.js exports reachTarget and facingToward');
}
const hint = file('systems/hint.js') || '';
must(/from\s+'\.\/reach\.js'/.test(hint) && /reachTarget\(/.test(hint), "systems/hint.js takes its target from reachTarget (import from './reach.js')");
must(!/\bring\b|entryFor|doorTop/.test(hint), 'systems/hint.js no longer chooses the target itself (no ring, entryFor or doorTop of its own)');
const g = await setUp();
const arrowX = () => g.ev(`const e = __main.engine, L = e.content.layouts.hint; const r = e.draw.drawn().filter((x) => x.layer === L.layer && x.kind === 'rect' && x.h === 1 && x.w === L.rows[0][1] && x.visible !== false);
  if (r.length !== 1) return r.length ? 'rects ' + r.length : null; const T = e.config.TILE; return Math.round((r[0].x - L.rows[0][0] - e.map.toScreen(T / 2, 0).x) / T);`);
try {
  const ok = await g.ev(`try { window.__R = await import('/systems/reach.js'); return typeof window.__R.reachTarget; } catch (x) { return 'no systems/reach.js: ' + x.message; }`);
  must(ok === 'function', `reachTarget can be imported (${ok})`);
  if (ok !== 'function') throw new Error('stop');
  const R = (ex) => g.ev(`return window.__R.${ex}`);
  // facingToward
  must(await R(`facingToward({x: 5, y: 5, facing: 'left'}, 5, 3)`) === 'up', 'facingToward: straight up');
  must(await R(`facingToward({x: 5, y: 5, facing: 'up'}, 7, 4)`) === 'right', 'facingToward: two right, one up: right (the larger axis)');
  must(await R(`facingToward({x: 5, y: 5, facing: 'right'}, 6, 6)`) === 'right', 'facingToward: diagonal down-right while facing right: keeps right');
  must(await R(`facingToward({x: 5, y: 5, facing: 'left'}, 6, 6)`) === 'down', 'facingToward: diagonal down-right while facing left: down');
  must(await R(`facingToward({x: 5, y: 5, facing: 'down'}, 4, 4)`) === 'up', 'facingToward: diagonal up-left while facing down: up');
  // a live thing two steps off (diagonal when there is one): the target, and the arrow over it
  await g.at(6, 18, 'down');
  const c = await g.ev(FIND2('thing'));
  const k = c.find((x) => x.diag) || c[0];
  must(k, 'set-up: a live thing on Brindlemere with a free cell two steps from it and nothing else near');
  if (k) {
    await g.at(k.nx, k.ny, k.away);
    const t = await R('reachTarget(__main.engine)');
    must(t && t.kind === 'thing' && t.id === k.id && t.x === k.tx && t.y === k.ty, `Rowan at ${k.nx},${k.ny} facing ${k.away}: the target is ${k.id} at ${k.tx},${k.ty} (got ${JSON.stringify(t)})`);
    must(await arrowX() === k.tx, `and the arrow is over it (column ${k.tx}, got ${await arrowX()})`);
  }
  // a person two steps off
  const p = (await g.ev(FIND2('person')))[0];
  if (p) {
    await g.at(p.nx, p.ny, p.away);
    const t = await R('reachTarget(__main.engine)');
    must(t && t.kind === 'person' && t.id === p.id, `two steps from ${p.id}: the target is that person (got ${JSON.stringify(t)})`);
  } else console.log('note step-890: no lone person two steps out on Brindlemere now; the person case is not checked');
  // a door into a room, Rowan on its out cell facing away: the door; nothing near: null and no arrow
  const d = await g.ev(LONEDOOR);
  must(d, 'set-up: a door into a room on Brindlemere with nobody near its out cell');
  if (d) {
    await g.at(d.out.x, d.out.y, 'down');
    const t = await R('reachTarget(__main.engine)');
    must(t && t.kind === 'door' && t.name === d.name && t.x === d.x && t.y === d.y, `on the out cell of the ${d.name} door facing down: the target is the door (got ${JSON.stringify(t)})`);
    must(await arrowX() === d.x, `and the arrow is over the door (got ${await arrowX()})`);
  }
} catch (x) { if (x.message !== 'stop') { failed++; console.log(`FAIL step-890: ${x && x.stack}`); } }
await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-890' : 'PASS step-890'); process.exit(failed ? 1 : 0);
