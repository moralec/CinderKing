// core/statcard.js: where each number on the character sheet comes from (the author, 11 Dec: "In the character menu it would be
// good to know where those +- come from. A deep dive per line (INT STR) just like we have on items"). Pure: no drawing, no words.
// explain(key, ...) gives the line's value and its pieces in order, each {k, ...values}; pages/sheet.js turns each piece into a row
// with texts.sheet.cards.rows[k]. The sums follow core/hero.js derive() rule for rule, and the review test r58 checks that every
// total here equals derive()'s for several outfits, so a card can never disagree with the sheet.
import { derive, mod, effectHolds, itemData as mergedItem } from './hero.js';

const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
export const LINES = ['hp', ...ABILITIES, 'attack', 'damage', 'ac', 'speed'];

const signed = (n) => (n >= 0 ? '+' : '') + n;

// an item merged with its base, as derive() reads it (engine audit D5: the card's own unmerged copy threw on chain mail +1, gave a
// longsword +1 no dice and a shortbow +1 STR)
const itemData = mergedItem;

/** The worn things, in slot order: [{slot, id, data}]. */
function worn(hero, items) {
  return Object.keys(hero.worn).filter((s) => hero.worn[s]).map((s) => ({ slot: s, id: hero.worn[s], data: itemData(hero.worn[s], items) }));
}

/** An ability as the fights use it: the hero's own score, or a worn thing's set_ability when higher. */
function effective(hero, items, ab) {
  let n = hero.stats[ab];
  let by = null;
  for (const w of worn(hero, items)) {
    const v = w.data.effect?.set_ability?.[ab];
    if (v > n) { n = v; by = w; }
  }
  return { n, by };
}

/**
 * explain(key, hero, items, rules, speed) -> {value: string, pieces: [{k, ...}]}
 * key: one of LINES. speed: the game's start.hero.speed (the sheet's Speed).
 */
export function explain(key, hero, items, rules, speed) {
  const d = derive(hero, items, rules);
  const P = [];

  if (ABILITIES.includes(key)) {
    const n = hero.stats[key];
    const m = mod(n);
    P.push({ k: 'score', n, cls: hero.cls });
    const e = effective(hero, items, key);
    if (e.by) P.push({ k: 'score_item', item: e.by.data.name, n: e.n });
    else P.push({ k: 'no_item' });
    P.push({ k: 'modifier', m: signed(m), n });
    // what it is used for is in the card's words now (pages/sheet.js about(), texts.sheet.cards.does; 11 Dec)
    return { value: `${String(n)} (${signed(m)})`, pieces: P };
  }

  if (key === 'hp') {
    const die = rules.hit_die[hero.cls];
    const conMod = mod(hero.stats.con);
    const perLevel = Math.max(1, Math.floor(die / 2) + 1 + conMod);
    P.push({ k: 'hp_die', cls: hero.cls, die });
    P.push({ k: 'hp_con', m: signed(conMod) });
    if (hero.level > 1) P.push({ k: 'hp_levels', level: hero.level, n: perLevel, half: Math.floor(die / 2) + 1, m: signed(conMod) });
    P.push({ k: 'total', v: String(d.maxHp) });
    if (hero.level < rules.level_xp.length) P.push({ k: 'hp_next', n: perLevel, half: Math.floor(die / 2) + 1, m: signed(conMod) });
    return { value: `${hero.hp ?? d.maxHp}/${d.maxHp}`, pieces: P };
  }

  if (key === 'speed') {
    P.push({ k: 'speed', n: speed });
    return { value: `${speed}`, pieces: P };
  }

  // the attack's ability, as derive() picks it
  const str = effective(hero, items, 'str');
  const dex = effective(hero, items, 'dex');
  const weaponId = hero.worn.weapon;
  const weapon = weaponId ? itemData(weaponId, items) : null;
  let ab;
  let why;
  if (!weapon) { ab = 'str'; why = 'ab_bare'; }
  else if (weapon.properties?.includes('finesse')) { ab = mod(dex.n) > mod(str.n) ? 'dex' : 'str'; why = 'ab_finesse'; }
  else if (weapon.category?.includes('ranged')) { ab = 'dex'; why = 'ab_ranged'; }
  else { ab = 'str'; why = 'ab_melee'; }
  const abMod = mod(ab === 'dex' ? dex.n : str.n);
  const abPiece = { k: why, ab: ab.toUpperCase(), m: signed(abMod), item: weapon ? weapon.name : '', s: signed(mod(str.n)), d: signed(mod(dex.n)) };

  if (key === 'attack') {
    P.push(abPiece);
    P.push({ k: 'prof', m: signed(d.proficiency), level: hero.level });
    for (const w of worn(hero, items)) {
      if (w.data.effect?.attack_bonus) P.push({ k: 'item_bonus', item: w.data.name, m: signed(w.data.effect.attack_bonus) });
    }
    P.push({ k: 'total', v: signed(d.attack) });
    return { value: signed(d.attack), pieces: P };
  }

  if (key === 'damage') {
    if (weapon) {
      const m = /^(\d+d\d+)([+-]\d+)?$/.exec(weapon.damage);
      if (m) {
        P.push({ k: 'dice', item: weapon.name, dice: m[1] });
        if (m[2]) P.push({ k: 'item_bonus', item: weapon.name, m: m[2] });
      } else {
        P.push({ k: 'dice', item: weapon.name, dice: weapon.damage });
      }
    } else {
      P.push({ k: 'bare' });
    }
    P.push({ ...abPiece, k: 'ab_same' });
    for (const w of worn(hero, items)) {
      if (w.data.effect?.damage_bonus) P.push({ k: 'item_bonus', item: w.data.name, m: signed(w.data.effect.damage_bonus) });
    }
    P.push({ k: 'total', v: String(d.damage) });
    return { value: String(d.damage), pieces: P };
  }

  if (key === 'ac') {
    const dexMod = mod(dex.n);
    if (hero.worn.armor) {
      const armor = itemData(hero.worn.armor, items);
      P.push({ k: 'ac_armor', item: armor.name, n: armor.ac.base });
      if (armor.category === 'heavy' || !armor.ac.dex_bonus) P.push({ k: 'ac_dex_heavy', item: armor.name });
      else if (armor.ac.max_dex != null && dexMod > armor.ac.max_dex) P.push({ k: 'ac_dex_max', m: signed(Math.min(dexMod, armor.ac.max_dex)), d: signed(dexMod), max: armor.ac.max_dex });
      else P.push({ k: 'ac_dex', m: signed(dexMod) });
    } else {
      P.push({ k: 'ac_none' });
      P.push({ k: 'ac_dex', m: signed(dexMod) });
    }
    if (hero.worn.shield) {
      const sh = itemData(hero.worn.shield, items);
      const b = sh.ac_bonus ?? 2;   // as derive and the shield's card (engine audit C5)
      if (b) P.push({ k: 'item_bonus', item: sh.name, m: signed(b) });
    }
    for (const w of worn(hero, items)) {
      if (w.data.effect?.ac_bonus && effectHolds(w.data.effect, hero)) P.push({ k: 'item_bonus', item: w.data.name, m: signed(w.data.effect.ac_bonus) });
    }
    P.push({ k: 'total', v: String(d.ac) });
    return { value: String(d.ac), pieces: P };
  }

  throw new Error(`no such line on the sheet: "${key}"`);
}

/** Every piece's number added up: the check that explain() agrees with derive() (review test r58). */
export function sum(key, pieces) {
  if (key === 'attack' || key === 'ac') {
    return pieces.filter((p) => p.k !== 'total' && p.k !== 'ac_dex_heavy').reduce((t, p) => t + (p.k === 'ac_armor' ? p.n : p.k === 'ac_none' ? 10 : parseInt(p.m, 10)), 0);
  }
  return null;
}
