// step 878 (core/bag.js: fits, and wear in a chosen place): node plans/v2-gear-screen/tests/step-878.mjs (build folder)
// The Gear screen (card V2GS) has twelve places. fits(item) lists the places an item can be worn in, first choice first: a plain
// weapon, armour or shield its kind; a slotted item its slot, where the SRD's 'ring' fits 'ring1' and 'ring2', 'hands' fits 'gloves',
// 'wrists' 'bracers', 'waist' 'belt', 'feet' 'boots'; [] for a thing nobody wears. wear(state, id, item, slot) wears in `slot`, which
// must be one of fits(item) (else it throws, changing nothing); without a slot, the first free place it fits, else the first.
// Self-contained: it needs only the build and test/review/_game.mjs.
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-878: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-878: no answer in 120 s'); process.exit(1); }, 120000);
const g = await openReal();
try {
  const r = await g.ev(`const B = await import('/core/bag.js'); const out = {};
    if (typeof B.fits !== 'function') return {nofits: true};
    out.weapon = B.fits({kind: 'weapon'}); out.armor = B.fits({kind: 'armor'}); out.shield = B.fits({kind: 'shield'});
    out.ring = B.fits({kind: 'magic', slot: 'ring'}); out.hands = B.fits({kind: 'magic', slot: 'hands'});
    out.wrists = B.fits({kind: 'magic', slot: 'wrists'}); out.waist = B.fits({kind: 'magic', slot: 'waist'});
    out.feet = B.fits({kind: 'magic', slot: 'feet'}); out.cloak = B.fits({kind: 'magic', slot: 'cloak'}); out.potion = B.fits({kind: 'potion'});
    const ring = {kind: 'magic', slot: 'ring'};
    const s = {bag: {a: 1, b: 1, c: 1, sword: 1, axe: 1}, hero: {worn: {}}};
    out.r1 = B.wear(s, 'a', ring); out.r2 = B.wear(s, 'b', ring); out.r3 = B.wear(s, 'c', ring);
    out.worn1 = {...s.hero.worn}; out.bag1 = {...s.bag};
    out.r4 = B.wear(s, 'a', ring, 'ring2'); out.worn2 = {...s.hero.worn}; out.bag2 = {...s.bag};
    try { B.wear(s, 'sword', {kind: 'weapon'}, 'shield'); out.threw = false; } catch (e) { out.threw = true; }
    out.worn3 = {...s.hero.worn}; out.bag3 = {...s.bag};
    out.w1 = B.wear(s, 'sword', {kind: 'weapon'}); out.w2 = B.wear(s, 'axe', {kind: 'weapon'}, 'weapon'); out.worn4 = {...s.hero.worn}; out.bag4 = {...s.bag};
    try { B.wear(s, 'x', {kind: 'potion'}); out.potThrew = false; } catch (e) { out.potThrew = true; }
    return out;`);
  if (r.nofits) must(false, 'core/bag.js exports no fits()');
  else {
    const sorted = (o) => (o && typeof o === 'object' && !Array.isArray(o)) ? Object.keys(o).sort().map((k) => [k, o[k]]) : o;
    const eq = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
    for (const [k, want] of Object.entries({weapon: ['weapon'], armor: ['armor'], shield: ['shield'], ring: ['ring1', 'ring2'], hands: ['gloves'],
      wrists: ['bracers'], waist: ['belt'], feet: ['boots'], cloak: ['cloak'], potion: []})) must(eq(r[k], want), `fits(${k}) is ${JSON.stringify(want)} (got ${JSON.stringify(r[k])})`);
    must(eq(r.r1, {slot: 'ring1', was: null}) && eq(r.r2, {slot: 'ring2', was: null}), `two rings go to ring1 then ring2 (got ${JSON.stringify([r.r1, r.r2])})`);
    must(eq(r.r3, {slot: 'ring1', was: 'a'}) && eq(r.worn1, {ring1: 'c', ring2: 'b'}) && r.bag1.a === 1 && !r.bag1.c,
      `a third ring, with both places taken, goes to ring1 and sends its ring back to the bag (got ${JSON.stringify([r.r3, r.worn1, r.bag1])})`);
    must(eq(r.r4, {slot: 'ring2', was: 'b'}) && eq(r.worn2, {ring1: 'c', ring2: 'a'}) && r.bag2.b === 1 && !r.bag2.a,
      `wear(.., 'ring2') wears in ring2 and sends its ring back (got ${JSON.stringify([r.r4, r.worn2, r.bag2])})`);
    must(r.threw && eq(r.worn3, r.worn2) && eq(r.bag3, r.bag2), `a weapon in the shield's place throws and changes nothing (threw ${r.threw}, worn ${JSON.stringify(r.worn3)})`);
    must(eq(r.w1, {slot: 'weapon', was: null}) && eq(r.w2, {slot: 'weapon', was: 'sword'}) && r.worn4.weapon === 'axe' && r.bag4.sword === 1 && !r.bag4.axe,
      `a plain weapon is worn as today, with or without the slot (got ${JSON.stringify([r.w1, r.w2, r.worn4, r.bag4])})`);
    must(r.potThrew, 'wearing a potion still throws');
  }
  must(!g.errors.length, `no page errors (got ${JSON.stringify(g.errors.slice(0, 3))})`);
} catch (e) { must(false, 'threw: ' + (e && e.stack || e)); }
clearTimeout(dog); await g.close();
if (failed) process.exit(1);
console.log('PASS step-878');
