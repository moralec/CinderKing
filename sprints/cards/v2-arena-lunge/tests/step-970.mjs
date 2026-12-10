// step 970 (core/arena.js: keeping apart, no jump at the strike, the walk back): node plans/v2-arena-lunge/tests/step-970.mjs
// Design action-battle, addendum B (approved 7 Dec): newArena takes `space`, the least distance between the two bodies' centres
// (left out, BODY; less than BODY or not a number throws); Rowan cannot walk closer than it and the foe stops there; at the end of
// its tell the foe's body no longer jumps to Rowan (the screen draws a lunge instead); while it recovers it walks back from Rowan at
// its own speed to BACK (8) pixels beyond its reach, or the room's edge.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-970: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-970: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
const imp = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
try {
  const R = await imp('core/arena.js'); const { makeRng } = await imp('core/rng.js');
  must(R.BODY === 12 && R.BACK === 8, `BODY is 12 and BACK is 8 (got ${R.BODY}, ${R.BACK})`);
  const room = { w: 160, h: 32, wall: 4, hero: [10, 20], foe: [150, 20] };
  const mk = (more = {}, foeMoves = {}) => R.newArena({ room, dice: makeRng(3),
    hero: { hp: 30, maxHp: 30, ac: 14, attack: 5, damage: '1d8+3', moves: { speed: 90, reach: 34, swing: 0.25, round: 1.3 } },
    foe: { hp: 40, ac: 12, attacks: [{ bonus: 3, damage: '1d6+1' }], moves: { speed: 40, reach: 26, enter: 0.6, tell: 0.5, recover: 0.6, round: 1.3, bold: 99, ...foeMoves } },
    ...more });
  const d = (a) => Math.sqrt((a.hero.x - a.foe.x) ** 2 + (a.hero.y - a.foe.y) ** 2);
  // 1. space: default BODY, kept when given, refused when bad
  must(mk().space === 12, `space left out: 12 (got ${mk().space})`);
  must(mk({ space: 30 }).space === 30, `space 30 kept (got ${mk({ space: 30 }).space})`);
  for (const bad of [11, 0, NaN, '30', null]) { let t = null; try { mk({ space: bad }); } catch (x) { t = x; } must(t && /space/.test(t.message), `space ${JSON.stringify(bad)} throws, naming space (got ${t ? t.message : 'no error'})`); }
  // 2. Rowan walks right into a foe that stands still (speed 0): he stops at the space, not inside it
  { const a = mk({ space: 30 }, { speed: 0 }); for (let i = 0; i < 200; i++) R.step(a, { dx: 1 });
    must(d(a) >= 30 && d(a) < 32, `Rowan walking into a still foe stops 30 to 32 px from it (got ${d(a).toFixed(2)})`); }
  { const a = mk({}, { speed: 0 }); for (let i = 0; i < 200; i++) R.step(a, { dx: 1 });
    must(d(a) >= 12 && d(a) < 14, `with no space given, at BODY as before (got ${d(a).toFixed(2)})`); }
  // 3. the foe walks to a Rowan who stands still, and stops at the space (its reach here is the shared 34, 0.75 of it 25.5 < 30)
  { const a = mk({ space: 30 }); let min = 1e9, roll = null, at = null;
    for (let i = 0; i < 600 && !roll; i++) { const ev = R.step(a, {}); min = Math.min(min, d(a)); if (a.foe.state === 'tell' && !at) at = { x: a.foe.x, y: a.foe.y }; const r = ev.find((e) => e.kind === 'roll'); if (r) roll = r; }
    must(min >= 30 - 1e-9, `the foe never comes closer than 30 (closest ${min.toFixed(2)})`);
    must(roll && roll.by === 'foe', 'set-up: the foe strikes');
    // 4. no jump: at its strike the foe's body is where its tell began
    must(at && Math.abs(a.foe.x - at.x) < 1e-9 && Math.abs(a.foe.y - at.y) < 1e-9, `the foe's body stays put through its tell and strike (from ${JSON.stringify(at)} to ${JSON.stringify({ x: a.foe.x, y: a.foe.y })})`);
    // 5. after the hold, it recovers: it walks back to reach + 8 = 42 and no farther
    for (let i = 0; i < R.HOLD; i++) R.step(a, {});
    must(a.foe.state === 'recover', `after the hold the foe recovers (got ${a.foe.state})`);
    const d0 = d(a); R.step(a, {}); const d1 = d(a);
    must(d1 > d0, `it walks away from Rowan while it recovers (${d0.toFixed(2)} then ${d1.toFixed(2)})`);
    must(d1 - d0 <= 40 / 60 + 1e-9 + 8 / 9, `at most its speed a step (plus Rowan's knockback) (moved ${(d1 - d0).toFixed(3)})`);
    // (Rowan's own knockback, 8 px, may add to the distance; the foe itself stops walking once it is 42 away)
    let far = d1, fx = a.foe.x, walkedOn = false;
    while (a.foe.state === 'recover') { const was = d(a), x0 = a.foe.x; R.step(a, {}); if (was >= 42 && a.foe.x !== x0) walkedOn = true; far = Math.max(far, d(a)); fx = a.foe.x; }
    must(far > 40 && far <= 42 + 8 + 1e-9, `it walks back to about reach + 8 (42; with Rowan's knockback at most 50) (got ${far.toFixed(2)})`);
    must(!walkedOn, 'once 42 away it walks no farther'); }
  // 6. backed to the room's edge, it stays inside the walls
  { const a = mk({ space: 30 }); a.hero.x = 140; a.foe.x = 154; a.foe.state = 'recover'; a.foe.left = 60; for (let i = 0; i < 60; i++) R.step(a, {});
    must(a.foe.x <= 156 && a.foe.x >= 4, `walking back at the edge, the foe stays inside the walls (x ${a.foe.x})`); }
  // 7. the same arena, keys and dice give the same events
  { const run = () => { const a = mk({ space: 30 }); const out = []; for (let i = 0; i < 900 && !a.over; i++) out.push(...R.step(a, i % 40 === 0 ? { a: true, dx: 1 } : { dx: i % 3 ? 1 : 0 }).map((e) => e.kind)); return out.join(','); };
    must(run() === run(), 'the same run twice gives the same events'); }
} catch (x) { failed++; console.log(`FAIL step-970: ${x && x.stack || x}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-970' : 'PASS step-970'); process.exit(failed ? 1 : 0);
