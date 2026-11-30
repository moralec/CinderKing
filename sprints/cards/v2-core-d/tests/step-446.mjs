// step 446 (core/effects.js): node plans/v2-core-d/tests/step-446.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-446: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-446: ${msg}`); } };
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
must(JSON.stringify(E.EFFECTS) === JSON.stringify(['set-flag', 'quest', 'note', 'give', 'take', 'heal']), 'EFFECTS lists the six commands in order');
const s = fresh();
let r = E.applyEffect({'set-flag': 'chest-opened'}, s, content); must(empty(r) && s.flags.includes('chest-opened'), 'set-flag sets the flag; returns no lines, questAdded null, levels 0');
E.applyEffect({'set-flag': 'chest-opened'}, s, content); must(s.flags.length === 1, 'set-flag twice keeps one');
r = E.applyEffect({quest: 'lost-things', to: 'on'}, s, content);
must(r.questAdded === null && r.levels === 0 && r.lines.length === 0 && s.quests['lost-things'] && !s.quests['lost-things'].done, "quest 'on' switches it on quietly (DESIGN 5.2: 'Quest added' shows on the first advance; review 1 fix F3)");
r = E.applyEffect({quest: 'lost-things', to: 'on'}, s, content); must(r.questAdded === null, 'a quest already on is not added again');
r = E.applyEffect({quest: 'lost-things', to: 'advance'}, s, content); must(r.questAdded === 'Lost Things', "the first advance (stage 0 to 1) adds it: questAdded is its name");
r = E.applyEffect({quest: 'lost-things', to: 'done'}, s, content); must(r.questAdded === null && s.quests['lost-things'].done === true, 'done marks it done');
r = E.applyEffect({quest: 'the-crypt', to: 'done'}, s, content); must(r.questAdded === null && s.quests['the-crypt'].done, "'done' on an off quest is not 'added'");
const before = JSON.stringify(s);
must(throws(() => E.applyEffect({quest: 'no-such', to: 'on'}, s, content), /unknown quest.*no-such/) && JSON.stringify(s) === before, 'an unknown quest throws and changes nothing');
r = E.applyEffect({note: 'I found the shield.', quest: 'lost-things'}, s, content);
E.applyEffect({note: 'I found the key.', quest: 'lost-things'}, s, content);
must(empty(r) && JSON.stringify(s.notes['lost-things']) === JSON.stringify(['I found the shield.', 'I found the key.']), 'note appends to the quest notes in order');
must(throws(() => E.applyEffect({say: ['Hello.']}, s, content), /not an effect.*say/), 'a command that is not an effect throws "not an effect"');
} catch (e) { failed++; console.log(`FAIL step-446: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'core/effects.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-446: core/effects.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-446' : 'PASS step-446'); process.exit(failed ? 1 : 0);
