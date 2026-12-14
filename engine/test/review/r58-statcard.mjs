// The character sheet's line words (the author, 11 Dec, first as cards, then in the strip: "In the character menu it would be good to know where those +- come from. A deep
// dive per line (INT STR) just like we have on items"): core/statcard.js explain() must add up to what core/hero.js derive() puts on
// the sheet, for every outfit worth telling apart (bare hands, a finesse blade, a bow, a plain weapon; no armour, light, medium past
// its DEX cap, heavy; a shield; a ring of +1), and every piece must have its words in texts.sheet.cards.rows.
// Run from the build folder: node test/review/r58-statcard.mjs
import fs from 'node:fs';
import {harness, load, hero} from './_lib.mjs';
const T = harness('review-r58-statcard');
const S = await load('core/statcard.js'); const Hm = await load('core/hero.js');
const J = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const items = {};
for (const it of J('data/srd/items.json').items) items[it.id] = it;
for (const it of J('data/items.json').list) items[it.id] = it;
items['test-ring'] = {id: 'test-ring', name: 'Test Ring', kind: 'ring', slot: 'ring', effect: {attack_bonus: 1, damage_bonus: 1, ac_bonus: 1}};
items['test-belt'] = {id: 'test-belt', name: 'Test Belt', kind: 'belt', slot: 'belt', effect: {set_ability: {str: 19}}};
const rules = J('data/srd/rules.json');
const texts = J('data/texts.json').sheet.cards;
const find = (f) => Object.keys(items).find((k) => f(items[k]));
const W = {
  finesse: find((i) => i.kind === 'weapon' && i.properties?.includes('finesse')),
  bow: find((i) => i.kind === 'weapon' && i.category?.includes('ranged')),
  plain: find((i) => i.kind === 'weapon' && !i.properties?.includes('finesse') && !i.category?.includes('ranged') && /^\d+d\d+$/.test(i.damage)),
};
const A = {
  light: find((i) => i.kind === 'armor' && i.category === 'light'),
  medium: find((i) => i.kind === 'armor' && i.category === 'medium' && i.ac?.max_dex === 2),
  heavy: find((i) => i.kind === 'armor' && i.category === 'heavy'),
};
const shield = find((i) => i.kind === 'shield');
T.must(Object.values(W).every(Boolean) && Object.values(A).every(Boolean) && shield, `the items to try exist (${JSON.stringify({...W, ...A, shield})})`);
const outfits = [{}, {weapon: W.finesse}, {weapon: W.bow, armor: A.light}, {weapon: W.plain, armor: A.heavy, shield},
  {weapon: W.finesse, armor: A.medium, ring: 'test-ring'}, {belt: 'test-belt', weapon: W.plain},
  // engine audit D5 (14 Dec): items with a base (the SRD's +1 armour and weapons): the card read them unmerged, so chain mail +1
  // threw on AC, a longsword +1 had no dice and a shortbow +1 took STR
  {weapon: 'longsword-plus-1', armor: 'chain-mail-plus-1'}, {weapon: 'shortbow-plus-1', shield}];
for (const worn of outfits) for (const level of [1, 3]) for (const dex of [14, 18]) {
  const h = {...hero(), level, worn, stats: {...hero().stats, dex}};
  const d = Hm.derive(h, items, rules);
  const tag = `${JSON.stringify(worn)} level ${level} dex ${dex}`;
  for (const key of S.LINES) {
    let ex;
    try { ex = S.explain(key, h, items, rules, 30); } catch (e) { T.must(false, `${key} explained (${tag}): ${e.message}`); continue; }
    // the strip says the other lines' pieces (texts.sheet.cards.parts) and an ability's band, what it does, and a worn thing that raises it
    const ability = Object.prototype.hasOwnProperty.call(texts.bands, key);
    for (const p of ex.pieces) if (!ability ? p.k !== 'total' : p.k === 'score_item') T.must(typeof texts.parts[p.k] === 'string', `${key}: piece "${p.k}" has its words`);
    T.must(ability ? typeof texts.does[key] === 'string' && texts.bands[key].length > 0 : typeof texts.short[key] === 'string', `${key} has its words`);
    const total = ex.pieces.find((p) => p.k === 'total');
    if (key === 'attack') {
      T.must(total.v === (d.attack >= 0 ? '+' : '') + d.attack && S.sum(key, ex.pieces) === d.attack, `attack adds up to the sheet's ${d.attack} (${tag})`);
    } else if (key === 'ac') {
      T.must(total.v === String(d.ac) && S.sum(key, ex.pieces) === d.ac, `AC adds up to the sheet's ${d.ac}, got ${S.sum(key, ex.pieces)} (${tag})`);
    } else if (key === 'damage') {
      T.must(total.v === d.damage, `damage is the sheet's ${d.damage} (${tag})`);
    } else if (key === 'hp') {
      T.must(total.v === String(d.maxHp), `HP is the sheet's ${d.maxHp} (${tag})`);
    }
  }
}
{
  const h = {...hero(), stats: {...hero().stats, dex: 18}};
  const ls = S.explain('damage', {...h, worn: {weapon: 'longsword-plus-1'}}, items, rules, 30);
  T.must(ls.pieces.some((p) => p.k === 'dice' && /^1d8$/.test(p.dice)), 'a longsword +1 shows its base\'s dice, 1d8 (' + JSON.stringify(ls.pieces) + ')');
  const bow = S.explain('attack', {...h, worn: {weapon: 'shortbow-plus-1'}}, items, rules, 30);
  T.must(bow.pieces.some((p) => p.k === 'ab_ranged' && p.ab === 'DEX'), 'a shortbow +1 takes DEX, as a bow (' + JSON.stringify(bow.pieces[0]) + ')');
}
const belt = S.explain('str', {...hero(), worn: {belt: 'test-belt'}}, items, rules, 30);
T.must(belt.pieces.some((p) => p.k === 'score_item' && p.n === 19), 'a worn thing that raises a score gets its own line');
T.must(T.throws(() => S.explain('luck', hero(), items, rules, 30), /no such line/), 'a line the sheet has not got is refused');
T.end();
