// step 771 (core/itemfacts.js): node plans/v2-items-card/tests/step-771.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-771: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-771: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (fn, re) => { try { fn(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const {mkEngine} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-items-card/tests/engine.mjs')).href);
const IF = await load('core/itemfacts.js');
const TF = await load('core/textfit.js');
must(typeof IF.facts === 'function', 'core/itemfacts.js must export facts');
const e = await mkEngine(); const s = e.state, c = e.content;
s.hero.worn = {weapon: 'rapier'}; s.bag = {dagger: 1, 'potion-of-healing': 2, shield: 1, 'brass-key': 1};
const chk = (id, want) => { let got; try { got = IF.facts(id, s, c); } catch (x) { must(false, `facts("${id}") threw: ${x.message}`); return; }
  for (const [k, v] of Object.entries(want)) must(same(got[k], v), `facts("${id}").${k} is ${JSON.stringify(v)} (got ${JSON.stringify(got[k])})`); };
chk('dagger', {id: 'dagger', name: 'Dagger', line: 'Simple weapon · 2 gp', icon: null, act: 'wield', facts: ['1d4 piercing damage.', 'Finesse, light, thrown 20/60.', 'Weighs 1 lb. One in the bag.']});
chk('rapier', {name: 'Rapier', line: 'Martial weapon · 25 gp', act: 'off', facts: ['1d8 piercing damage.', 'Finesse.', 'Weighs 2 lb.']});
chk('shortbow', {act: 'wield', facts: ['1d6 piercing damage.', 'Two-handed, range 80/320.', 'Weighs 2 lb.']});
chk('club', {line: 'Simple weapon · 0.1 gp', facts: ['1d4 bludgeoning damage.', 'Light.', 'Weighs 2 lb.']});
chk('potion-of-healing', {name: 'Potion of Healing', line: 'Potion · 50 gp', icon: 'ui:potion', act: 'drink', facts: ['Heals 2d4 + 2 HP: 4 to 10.', 'Used up when drunk.', 'Two in the bag.']});
chk('leather-armor', {line: 'Light armour · 10 gp', act: 'wear', facts: ['AC 11, plus DEX.', 'Quiet: no stealth penalty.', 'Weighs 10 lb. No STR needed.']});
chk('hide-armor', {line: 'Medium armour · 10 gp', facts: ['AC 12, plus DEX up to +2.', 'Quiet: no stealth penalty.', 'Weighs 12 lb. No STR needed.']});
chk('chain-mail', {line: 'Heavy armour · 75 gp', facts: ['AC 16.', 'Noisy: stealth penalty.', 'Weighs 55 lb. Needs STR 13.']});
chk('shield', {line: 'Shield · 10 gp', icon: 'ui:shield', act: 'wear', facts: ['+2 AC while you carry it.', 'Held in the other hand.', 'Weighs 6 lb. One in the bag.']});
const key = c.items['brass-key'];
chk('brass-key', {name: 'Brass Key', line: 'Quest item', icon: 'ui:key', act: null, facts: TF.rows(key.desc, 36, 36, 0).map((r) => r.text).slice(0, 3)});
chk('fathers-note', {line: 'Quest item', icon: 'ui:note', act: 'read'});
chk('moonpetal-draught', {line: 'Quest item', act: null});
chk('healing-draught', {line: 'Potion', act: 'drink', facts: ['Heals 2d4 + 2 HP: 4 to 10.', 'Used up when drunk.']});
chk('longsword-plus-1', {line: 'Gear', act: 'wield', facts: TF.rows(c.items['longsword-plus-1'].desc, 36, 36, 0).map((r) => r.text).slice(0, 3)});
// worn: off, even a shield
s.hero.worn.shield = 'shield'; delete s.bag.shield; chk('shield', {act: 'off', facts: ['+2 AC while you carry it.', 'Held in the other hand.', 'Weighs 6 lb.']});
// counts of ten and more are figures; a row too long for 36 letters becomes two, and only three rows are kept
s.bag.dagger = 12; chk('dagger', {facts: ['1d4 piercing damage.', 'Finesse, light, thrown 20/60.', 'Weighs 1 lb. 12 in the bag.']});
c.items['big-club'] = {id: 'big-club', name: 'Big Club', kind: 'weapon', cost_gp: 1, weight: 123456789, category: 'simple melee', damage: '1d4', damage_type: 'bludgeoning', properties: ['monk']};
s.bag['big-club'] = 7; chk('big-club', {facts: ['1d4 bludgeoning damage.', 'Weighs 123456789 lb.', 'Seven in the bag.']});
c.items['big-club'].properties = ['heavy']; chk('big-club', {facts: ['1d4 bludgeoning damage.', 'Heavy.', 'Weighs 123456789 lb.']});
c.items['odd-potion'] = {id: 'odd-potion', name: 'Odd', kind: 'potion', cost_gp: 1, effect: {heal: 'lots'}};
must(throws(() => IF.facts('odd-potion', s, c), /bad dice: "lots"/), 'a heal text that is not dice throws \'bad dice: "lots"\'');
c.items['minus'] = {id: 'minus', name: 'Minus', kind: 'potion', cost_gp: 1, effect: {heal: '1d4-1'}}; chk('minus', {facts: ['Heals 1d4 - 1 HP: 0 to 3.', 'Used up when drunk.']});
must(throws(() => IF.facts('no-such-thing', s, c), /unknown item: "no-such-thing"/), 'an unknown id throws \'unknown item: "no-such-thing"\'');
} catch (e) { failed++; console.log(`FAIL step-771: ${e && e.message}`); }
const src = fs.existsSync(path.resolve(process.cwd(), 'core/itemfacts.js')) ? fs.readFileSync(path.resolve(process.cwd(), 'core/itemfacts.js'), 'utf8') : '';
if (/\bPhaser\b|\bwindow\b|\bdocument\b|export default/.test(src)) { failed++; console.log('FAIL step-771: core/itemfacts.js must not use Phaser, window, document or a default export (engine rule D0)'); }
if (/'(dagger|rapier|brass-key|potion-of-healing)'/.test(src)) { failed++; console.log('FAIL step-771: no item id in code (D0)'); }
console.log(failed ? 'FAIL step-771' : 'PASS step-771'); process.exit(failed ? 1 : 0);
