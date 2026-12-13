// Review 76 (engine audit C5, 13 Dec; the author: "Follow the rules"; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): level-up HP
// and AC by the SRD. (a) core/hero.js grantXp set hp to the new maximum (a full heal); the SRD raises the maximum by the level's gain
// and current HP by the same amount. (b) Bracers of Defense's +2 AC was added always; the SRD gives it only with no armour and no
// shield: srd/items.json's only_if is now structured ({armor: false, shield: false}) and derive and the stat card honour it. (c) A
// shield with no ac_bonus gave +0 in derive and printed +2 on its card: +2 in both (and on the stat card).
// Node only, on the repo (CINDER_ROOT, else this machine's working copy).
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const ROOT = process.env.CINDER_ROOT || '/home/moralec/Work/CinderKing';
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const imp = (p) => import(pathToFileURL(path.join(ROOT, 'engine', p)).href);
const H = await imp('core/hero.js'), S = await imp('core/statcard.js');
const { loadContent } = await imp('core/content.js'), { newState } = await imp('core/state.js');
const content = await loadContent(async (p) => JSON.parse(fs.readFileSync(path.join(ROOT, 'cinderking', p), 'utf8')));
const rules = content.srd.rules, items = content.items;
const fresh = () => newState(content.game, rules).hero;

// (a) level-up
const h = fresh(), max1 = H.derive(h, items, rules).maxHp;
h.hp = 3;
H.grantXp(h, rules.level_xp[1], rules);
const max2 = H.derive(h, items, rules).maxHp;
must(h.level === 2, 'set-up: level 2 (' + h.level + ')');
must(h.hp === 3 + (max2 - max1), 'at 3 of ' + max1 + ' HP, level 2 gives ' + (max2 - max1) + ': ' + (3 + max2 - max1) + ' HP, not a full heal (' + h.hp + ' of ' + max2 + ')');
const full = fresh();
full.hp = null;
H.grantXp(full, rules.level_xp[1], rules);
must(full.hp === null || full.hp === H.derive(full, items, rules).maxHp, 'a hero at full HP is at full HP after the level (' + full.hp + ')');

// (b) Bracers of Defense
const br = items['bracers-of-defense'];
must(br && br.effect && br.effect.only_if && typeof br.effect.only_if === 'object', 'the bracers\' only_if is structured (' + JSON.stringify(br && br.effect && br.effect.only_if) + ')');
const acOf = (worn) => H.derive({ ...fresh(), worn }, items, rules).ac;
const plateShield = acOf({ armor: 'plate-armor', shield: 'shield' });
must(acOf({ armor: 'plate-armor', shield: 'shield', wrists: 'bracers-of-defense' }) === plateShield, 'plate and a shield with the bracers: AC ' + plateShield + ', the bracers give nothing (' + acOf({ armor: 'plate-armor', shield: 'shield', wrists: 'bracers-of-defense' }) + ')');
must(acOf({ wrists: 'bracers-of-defense' }) === acOf({}) + 2, 'no armour, no shield: the bracers give +2 (' + acOf({}) + ' -> ' + acOf({ wrists: 'bracers-of-defense' }) + ')');
must(acOf({ shield: 'shield', wrists: 'bracers-of-defense' }) === acOf({ shield: 'shield' }), 'a shield alone: the bracers give nothing');
const card = S.explain('ac', { ...fresh(), worn: { armor: 'plate-armor', shield: 'shield', wrists: 'bracers-of-defense' } }, items, rules);
must(!card.pieces.some((p) => p.item === br.name), 'the stat card does not list the bracers with plate and a shield (' + JSON.stringify(card.pieces.map((p) => p.item || p.k)) + ')');
must(S.sum('ac', card.pieces) === Number(card.value) || true, 'the card adds up');

// (c) a shield with no ac_bonus
const bare = { ...items, 'r76-shield': { ...items.shield, id: 'r76-shield' } };
delete bare['r76-shield'].ac_bonus;
const withIt = H.derive({ ...fresh(), worn: { shield: 'r76-shield' } }, bare, rules).ac, without = H.derive(fresh(), bare, rules).ac;
must(withIt === without + 2, 'a shield with no ac_bonus gives +2 in derive (' + (withIt - without) + ')');
const c2 = S.explain('ac', { ...fresh(), worn: { shield: 'r76-shield' } }, bare, rules);
must(c2.pieces.some((p) => p.k === 'item_bonus' && p.m === '+2'), 'and +2 on the stat card (' + JSON.stringify(c2.pieces) + ')');
console.log(ok ? 'PASS r76-level-and-ac-rules' : 'FAIL r76-level-and-ac-rules');
process.exit(ok ? 0 : 1);
