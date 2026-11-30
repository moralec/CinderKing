// step 447 (core/effects.js): node plans/v2-core-d/tests/step-447.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-447: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-447: ${msg}`); } };
const asset = (name) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-core-d/assets/' + name), 'utf8'));
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
try {
// fakes: a small item table, the engine's words, a pack's quests, and small SRD rules (only the fields the effects need)
const content = {items: {rapier: {name: 'Rapier', kind: 'weapon', category: 'martial melee', damage: '1d8', properties: ['finesse']},
    'leather-armor': {name: 'Leather Armor', kind: 'armor', category: 'light', ac: {base: 11, dex_bonus: true}},
    shield: {name: 'Shield', kind: 'shield', ac_bonus: 2}, 'healing-draught': {name: 'Healing Draught', kind: 'potion'},
    'fathers-note': {name: "Father's Note", kind: 'note'}, 'brass-key': {name: 'Brass Key', kind: 'key'}},
  texts: {texts: 1, received: 'Rowan received {items}.', quest_added: 'Quest added: {name}', level_up: 'Rowan is now level {level}.'},
  pack: {quests: {'lost-things': {name: 'Lost Things', kind: 'side', chapter: 'P'}, 'the-crypt': {name: 'The Crypt', kind: 'main', chapter: 1}}},
  srd: {rules: {level_xp: [0, 300, 900, 2700], proficiency_bonus: [2, 2, 2, 2], hit_die: {Ranger: 10}}}};
const fresh = () => ({flags: [], quests: {}, notes: {}, used: [], bag: {}, gold: 0,
  hero: {level: 1, xp: 0, hp: 5, cls: 'Ranger', stats: {str: 16, dex: 14, con: 15, int: 9, wis: 13, cha: 11}, worn: {}}});
const empty = (r) => r && Array.isArray(r.lines) && r.lines.length === 0 && r.questAdded === null && r.levels === 0;

const E = await load('core/effects.js');
let s = fresh();
let r = E.applyEffect({give: ['rapier']}, s, content);
must(JSON.stringify(r.lines) === JSON.stringify(['Rowan received Rapier.']) && r.questAdded === null && r.levels === 0 && s.bag.rapier === 1, `give one item: the received line (got ${JSON.stringify(r.lines)})`);
r = E.applyEffect({give: ['shield', 'healing-draught'], gold: 15}, s, content);
must(JSON.stringify(r.lines) === JSON.stringify(['Rowan received Shield, Healing Draught and 15 gp.']) && s.gold === 15, `items then gold, joined with commas and "and" (got ${JSON.stringify(r.lines)})`);
r = E.applyEffect({give: ['shield', 'healing-draught']}, s, content); must(r.lines[0] === 'Rowan received Shield and Healing Draught.', `two parts: "A and B" (got ${JSON.stringify(r.lines)})`);
r = E.applyEffect({give: [], gold: 5}, s, content); must(r.lines[0] === 'Rowan received 5 gp.' && s.gold === 20, 'gold alone');
r = E.applyEffect({give: [], gold: 0}, s, content); must(r.lines.length === 0 && s.gold === 20, 'nothing given (0 gold): no line');
r = E.applyEffect({give: ['healing-draught', 'healing-draught'], line: 'Orwyn hands you two draughts.'}, s, content);
must(JSON.stringify(r.lines) === JSON.stringify(['Orwyn hands you two draughts.']) && s.bag['healing-draught'] === 4, 'give with line returns that line; an id listed twice adds 2');
let before = JSON.stringify(s);
must(throws(() => E.applyEffect({give: ['rapier', 'unicorn']}, s, content), /unknown item.*unicorn/) && JSON.stringify(s) === before, 'an unknown item throws and changes nothing');
r = E.applyEffect({take: ['healing-draught'], gold: 5}, s, content); must(empty(r) && s.bag['healing-draught'] === 3 && s.gold === 15, 'take removes the items and the gold; no lines');
r = E.applyEffect({take: [], gold: 15}, s, content); must(s.gold === 0, 'take exactly all the gold leaves 0');
before = JSON.stringify(s);
must(throws(() => E.applyEffect({take: ['rapier', 'rapier']}, s, content), /cannot take.*rapier/) && JSON.stringify(s) === before, 'taking more than the bag holds throws and changes nothing');
must(throws(() => E.applyEffect({take: ['rapier'], gold: 1}, s, content), /not enough gold/) && JSON.stringify(s) === before, 'taking more gold than he has throws and changes nothing');
E.applyEffect({'set-flag': 'x'}, s, content); must(s.flags.includes('x'), 'part 1 kept (set-flag)');
} catch (e) { failed++; console.log(`FAIL step-447: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/effects.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-447: core/effects.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-447' : 'PASS step-447'); process.exit(failed ? 1 : 0);
