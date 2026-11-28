// step 772 (core/itemfacts.js part 2): node plans/v2-items-card/tests/step-772.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-772: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-772: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (fn, re) => { try { fn(); } catch (e) { return re.test(e && e.message); } return false; };
try {
const {mkEngine} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-items-card/tests/engine.mjs')).href);
const IF = await load('core/itemfacts.js');
const TF = await load('core/textfit.js');
must(typeof IF.facts === 'function', 'facts (part 1) must still be exported');
must(typeof IF.table === 'function', 'core/itemfacts.js must export table');
const e = await mkEngine(); const s = e.state, c = e.content;
s.hero.worn = {weapon: 'rapier'}; s.bag = {dagger: 1, 'potion-of-healing': 2, shield: 1, 'brass-key': 1, 'leather-armor': 1};
const chk = (id, want, what = '') => { let got; try { got = IF.table(id, s, c); } catch (x) { must(false, `table("${id}") threw: ${x.message}`); return; }
  for (const [k, v] of Object.entries(want)) must(same(got[k], v), `table("${id}")${what}.${k} is ${JSON.stringify(v)} (got ${JSON.stringify(got[k])})`); };
// the approved dagger card: ROWAN NOW WITH IT / E Rapier → Dagger / Attack +5 +5 / Damage 1d8+3 1d4+3 (down)
chk('dagger', {head: ['ROWAN', 'NOW', 'WITH IT'], rows: ['E Rapier → Dagger', ['Attack', '+5', '+5'], ['Damage', '1d8+3', '1d4+3']], marks: ['', '', 'down'], sentence: 'A hit does 2 less on average.'});
chk('rapier', {head: ['ROWAN', 'NOW', 'WITHOUT'], rows: ['E Rapier → bare hands', ['Attack', '+5', '+5'], ['Damage', '1d8+3', '4']], marks: ['', '', 'down'], sentence: 'Without it, 3.5 less a hit.'});
// the approved shield card: empty → Shield, AC 13 -> 15 (up), Foes need 2 more to hit you.
chk('shield', {head: ['ROWAN', 'NOW', 'WITH IT'], rows: ['empty → Shield', ['AC', '12', '14'], ''], marks: ['', 'up', ''], sentence: 'Foes need 2 more to hit you.'});
chk('leather-armor', {rows: ['empty → Leather Armor', ['AC', '12', '13'], ''], marks: ['', 'up', ''], sentence: 'Foes need 1 more to hit you.'});
s.hero.worn.armor = 'leather-armor'; delete s.bag['leather-armor'];
chk('leather-armor', {head: ['ROWAN', 'NOW', 'WITHOUT'], rows: ['E Leather Armor → empty', ['AC', '13', '12'], ''], marks: ['', 'down', ''], sentence: 'Without it, AC 12.'}, ' (worn)');
s.bag['padded-armor'] = 1; chk('padded-armor', {rows: ['E Leather Armor → Padded Armor', ['AC', '13', '13'], ''], marks: ['', '', ''], sentence: 'Your AC stays the same.'});
s.bag.longsword = 1; chk('longsword', {rows: ['E Rapier → Longsword', ['Attack', '+5', '+5'], ['Damage', '1d8+3', '1d8+3']], marks: ['', '', ''], sentence: 'Hits do the same on average.'});
// the potion: HP now and after; full HP keeps it
chk('potion-of-healing', {head: ['ROWAN', 'NOW', 'AFTER'], rows: [['HP', '12/12', '12/12'], '', 'HP is full: it is kept.'], marks: ['', '', ''], sentence: 'In a fight: Item, then A.'}, ' (full HP)');
s.hero.hp = 5; chk('potion-of-healing', {rows: [['HP', '5/12', '9-12/12'], '', 'At full HP it is kept.'], marks: ['up', '', '']}, ' (hurt)');
s.hero.hp = 1; chk('potion-of-healing', {rows: [['HP', '1/12', '5-11/12'], '', 'At full HP it is kept.']}, ' (badly hurt)');
// quest things: what they are for, in Rowan's words (CK-121), no sentence
chk('brass-key', {head: ['ROWAN', '', ''], rows: TF.rows("It should open Father's old chest by my bed.", 36, 36, 0).map((r) => r.text).concat(['', '', '']).slice(0, 3), marks: ['', '', ''], sentence: ''});
// the father's note has its own use_note since 28 Nov (data, words for the author); a quest thing without one says texts' keep line
const note = c.items['fathers-note'], noteWords = note && note.use_note;
if (noteWords) chk('fathers-note', {rows: TF.rows(noteWords, 36, 36, 0).map((r) => r.text).concat(['', '', '']).slice(0, 3), sentence: ''});
if (note) { delete note.use_note; chk('fathers-note', {rows: ['I should keep this safe.', '', ''], sentence: ''}, ' (a quest thing with no use_note)'); if (noteWords) note.use_note = noteWords; }
s.bag['rope-hempen-50-feet'] = 1; chk('rope-hempen-50-feet', {rows: ['No use from the bag.', '', ''], sentence: 'Nothing to wear or drink.'});
must(throws(() => IF.table('nope', s, c), /unknown item: "nope"/), 'an unknown id throws');
} catch (e) { failed++; console.log(`FAIL step-772: ${e && e.message}`); }
console.log(failed ? 'FAIL step-772' : 'PASS step-772'); process.exit(failed ? 1 : 0);
