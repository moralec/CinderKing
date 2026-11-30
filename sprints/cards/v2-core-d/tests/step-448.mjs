// step 448 (core/effects.js): node plans/v2-core-d/tests/step-448.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-448: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-448: ${msg}`); } };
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
// Scene 4 (story/sheets/P.json, "The chest"): with the brass key, the chest gives the gear, the draught and the note, takes the key, sets the flag
let s = fresh(); s.bag['brass-key'] = 1; const lines = [];
for (const step of [{take: ['brass-key']}, {give: ['rapier', 'leather-armor', 'shield', 'healing-draught', 'fathers-note']}, {'set-flag': 'chest-opened'}])
  lines.push(...E.applyEffect(step, s, content).lines);
for (const id of ['rapier', 'leather-armor', 'shield', 'healing-draught', 'fathers-note']) must(s.bag[id] === 1, `the chest leaves one ${id} in the bag (got ${JSON.stringify(s.bag)})`);
must(!s.bag['brass-key'] && s.flags.includes('chest-opened'), 'the key is gone and chest-opened is set');
must(JSON.stringify(lines) === JSON.stringify(["Rowan received Rapier, Leather Armor, Shield, Healing Draught and Father's Note."]), `one received line for the chest (got ${JSON.stringify(lines)})`);
s = fresh();
let r = E.applyEffect({give: [], gold: 0, xp: 100}, s, content); must(r.levels === 0 && r.lines.length === 0 && s.hero.xp === 100, 'xp below the next level: levels 0, no line');
r = E.applyEffect({give: ['rapier'], xp: 800}, s, content);
must(r.levels === 2 && s.hero.level === 3, `xp 900 in all: two levels (got ${r.levels}, level ${s.hero.level})`);
must(JSON.stringify(r.lines) === JSON.stringify(['Rowan received Rapier.', 'Rowan is now level 2.', 'Rowan is now level 3.']), `received line, then one line per level (got ${JSON.stringify(r.lines)})`);
must(s.hero.hp === 28, `levelling up fills hp to the new maximum (Ranger, CON 15, level 3: 28; got ${s.hero.hp})`);
s.hero.hp = 3; r = E.applyEffect({heal: 4}, s, content); must(r.lines.length === 0 && r.levels === 0 && s.hero.hp === 7, 'heal a number');
r = E.applyEffect({heal: 'full'}, s, content); must(s.hero.hp === 28, `heal full to derive's maxHp (got ${s.hero.hp})`);
const src2 = fs.readFileSync(path.resolve(process.cwd(), 'core/effects.js'), 'utf8');
must(/from\s+['"]\.\/hero\.js['"]/.test(src2) && /from\s+['"]\.\/state\.js['"]/.test(src2) && /from\s+['"]\.\/bag\.js['"]/.test(src2), "effects.js imports from './state.js', './bag.js' and './hero.js'");
} catch (e) { failed++; console.log(`FAIL step-448: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/effects.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-448: core/effects.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-448' : 'PASS step-448'); process.exit(failed ? 1 : 0);
