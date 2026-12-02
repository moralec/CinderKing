// Shared bits for the review tests. Run from the build folder: node review-tests/<name>.mjs
import path from 'node:path'; import {pathToFileURL} from 'node:url';
export const load = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
export function harness(name) {
  let failed = 0;
  return {
    must(ok, msg) { if (!ok) { failed++; console.log(`FAIL ${name}: ${msg}`); } },
    throws(f, re) { try { f(); } catch (e) { return re.test(e && e.message); } return false; },
    end() { console.log(failed ? `FAIL ${name}` : `PASS ${name}`); process.exit(failed ? 1 : 0); },
  };
}
// Real records from game/data/srd/items.json: plain gear has `kind` but no `slot`.
export const SRD = {
  rapier: {id: 'rapier', name: 'Rapier', kind: 'weapon', category: 'martial melee', damage: '1d8', properties: ['finesse']},
  'leather-armor': {id: 'leather-armor', name: 'Leather Armor', kind: 'armor', category: 'light', ac: {base: 11, dex_bonus: true}},
  shield: {id: 'shield', name: 'Shield', kind: 'shield', ac_bonus: 2},
  'healing-draught': {id: 'healing-draught', name: 'Healing Draught', kind: 'potion'},
  'ring-of-protection': {id: 'ring-of-protection', name: 'Ring of Protection', kind: 'magic', slot: 'ring', effect: {ac_bonus: 1}},
};
export const RULES = {level_xp: [0, 300, 900, 2700], proficiency_bonus: [2, 2, 2, 2], hit_die: {Ranger: 10}};
export const hero = () => ({level: 1, xp: 0, hp: 5, cls: 'Ranger', stats: {str: 16, dex: 14, con: 15, int: 9, wis: 13, cha: 11}, worn: {}});
export const fresh = () => ({flags: [], quests: {}, notes: {}, used: [], bag: {}, gold: 0, hero: hero()});
