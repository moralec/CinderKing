// Review fixes F1, F6, F7 (core/bag.js).
import {load, harness, SRD, fresh} from './_lib.mjs';
const T = harness('review-r1-bag'); const B = await load('core/bag.js');
// F1: the SRD's real rapier/armour/shield have no `slot`; wearing them must work (slot from kind, as hero.js whatIf does).
let s = fresh(); B.add(s, 'rapier'); B.add(s, 'leather-armor'); B.add(s, 'shield');
let r; try { r = B.wear(s, 'rapier', SRD.rapier); } catch (e) { r = e; }
T.must(r && r.slot === 'weapon' && s.hero.worn.weapon === 'rapier' && B.count(s, 'rapier') === 0, `wear a real SRD rapier (got ${r && (r.message || JSON.stringify(r))})`);
try { B.wear(s, 'leather-armor', SRD['leather-armor']); B.wear(s, 'shield', SRD.shield); } catch (e) { T.must(false, 'wear real armour and shield: ' + e.message); }
T.must(s.hero.worn.armor === 'leather-armor' && s.hero.worn.shield === 'shield', 'armour and shield go to their kind slots');
T.must(B.armed(s), 'armed after wearing the real rapier');
B.add(s, 'ring-of-protection'); B.wear(s, 'ring-of-protection', SRD['ring-of-protection']);
T.must(s.hero.worn.ring === 'ring-of-protection', 'an item with an explicit slot still uses it');
T.must(T.throws(() => B.wear(s, 'healing-draught', SRD['healing-draught']), /cannot wear: "healing-draught"/), 'a potion still cannot be worn');
// F6: counts never negative or NaN.
s = fresh();
T.must(T.throws(() => B.add(s, 'x', -3), /bad count/), 'add with a negative n throws');
T.must(T.throws(() => B.add(s, 'x', 1.5), /bad count/), 'add with a fraction throws');
T.must(T.throws(() => B.remove(s, 'x', 0), /bad count/), 'remove 0 throws');
T.must(JSON.stringify(s.bag) === '{}', 'nothing changed after the bad calls (no NaN, no negative key)');
// F7: an id with no item data is a bug to report, not a row to hide.
s = fresh(); B.add(s, 'mystery');
T.must(T.throws(() => B.rows(s, SRD), /unknown item: "mystery"/), 'rows throws naming an unknown id');
T.end();
