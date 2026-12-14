/**
 * Hero numbers by the SRD 5.1 rules (spec D7).
 * Exports: mod, derive (part 1 of 6).
 */

/** Ability modifier: floor((score - 10) / 2). */
export function mod(score) {
  return Math.floor((score - 10) / 2);
}

/** Resolve item data by id, merging base item fields with own fields (core/statcard.js reads it too: engine audit D5). */
export function itemData(id, items) {
  const item = items[id];
  if (!item) {
    throw new Error(`unknown item: "${id}"`);
  }
  if (item.base) {
    return { ...items[item.base], ...item };
  }
  return item;
}

/**
 * Whether a worn item's effect holds now (engine audit C5, 13 Dec; the author: "Follow the rules"): its `only_if`, when it has one,
 * names worn slots that must be empty (false) or filled (true): Bracers of Defense {armor: false, shield: false}, the SRD's "if you
 * are wearing no armor and using no shield". No only_if: it holds. An only_if that is not an object is refused.
 */
export function effectHolds(effect, hero) {
  const w = effect && effect.only_if;
  if (w === undefined || w === null) return true;
  if (typeof w !== 'object' || Array.isArray(w)) throw new Error('bad only_if: ' + JSON.stringify(w));
  for (const [slot, want] of Object.entries(w)) {
    if (typeof want !== 'boolean') throw new Error('bad only_if ' + slot + ': ' + JSON.stringify(want));
    if (!!(hero.worn && hero.worn[slot]) !== want) return false;
  }
  return true;
}

/** Derive the hero's combat numbers from hero data, items, and rules. */
export function derive(hero, items, rules) {
  // maxHp: hit die + CON mod at level 1; each later level adds
  // max(1, die/2 + 1 + CON mod). Uses hero's own stats (not set_ability raised).
  const die = rules.hit_die[hero.cls];
  if (die === undefined) {
    throw new Error(`unknown class: "${hero.cls}"`);
  }
  const conMod = mod(hero.stats.con);
  const perLevel = Math.max(1, Math.floor(die / 2) + 1 + conMod);
  const maxHp = die + conMod + (hero.level - 1) * perLevel;

  // xpNext: XP total needed for the next level, null at level 20.
  const xpNext = rules.level_xp[hero.level] ?? null;

  // proficiency: based on level (1-indexed -> array 0-indexed).
  const proficiency = rules.proficiency_bonus[hero.level - 1];

  // Determine effective DEX modifier for AC by checking worn items for set_ability.
  let effDex = hero.stats.dex;
  for (const slot of Object.keys(hero.worn)) {
    const data = itemData(hero.worn[slot], items);
    const ab = data.effect?.set_ability;
    if (ab?.dex > effDex) {
      effDex = ab.dex;
    }
  }

  // ac: armor_class per rules.json.
  let ac;
  if (hero.worn.armor) {
    const armor = itemData(hero.worn.armor, items);
    const acData = armor.ac;
    // Determine DEX modifier based on armor type.
    let dexMod;
    if (armor.category === 'heavy') {
      dexMod = 0;
    } else if (acData.dex_bonus) {
      dexMod = Math.min(mod(effDex), acData.max_dex ?? Infinity);
    } else {
      dexMod = 0;
    }
    ac = acData.base + dexMod;
  } else {
    ac = 10 + mod(effDex);
  }

  // Shield adds its ac_bonus; a shield with none gives the SRD's +2, as its card says (engine audit C5).
  if (hero.worn.shield) {
    const shield = itemData(hero.worn.shield, items);
    ac += shield.ac_bonus ?? 2;
  }

  // Every worn item's effect.ac_bonus adds to AC, when its only_if holds (Bracers of Defense: no armour, no shield; C5).
  for (const slot of Object.keys(hero.worn)) {
    const data = itemData(hero.worn[slot], items);
    if (effectHolds(data.effect, hero)) ac += data.effect?.ac_bonus ?? 0;
  }

  // attack: ability modifier + proficiency + worn effect.attack_bonus.
  // Finesse uses better of STR/DEX; ranged uses DEX; otherwise STR.
  // Check all worn items for set_ability to determine effective stats.
  let effStr = hero.stats.str;
  let effDexAtk = hero.stats.dex;
  for (const slot of Object.keys(hero.worn)) {
    const data = itemData(hero.worn[slot], items);
    const ab = data.effect?.set_ability;
    if (ab?.str > effStr) effStr = ab.str;
    if (ab?.dex > effDexAtk) effDexAtk = ab.dex;
  }
  const weaponId = hero.worn.weapon;
  let attackAbility;
  if (weaponId) {
    const weapon = itemData(weaponId, items);
    if (weapon.properties?.includes('finesse')) {
      attackAbility = Math.max(mod(effStr), mod(effDexAtk));
    } else if (weapon.category?.includes('ranged')) {
      attackAbility = mod(effDexAtk);
    } else {
      attackAbility = mod(effStr);
    }
  } else {
    attackAbility = mod(effStr);
  }
  let attack = attackAbility + proficiency;
  for (const slot of Object.keys(hero.worn)) {
    const data = itemData(hero.worn[slot], items);
    attack += data.effect?.attack_bonus ?? 0;
  }

  // damage: weapon damage text with k = dice bonus + ability mod + worn damage_bonus.
  let damage;
  if (weaponId) {
    const weapon = itemData(weaponId, items);
    const dmgText = weapon.damage;
    const m = /^\d+d\d+([+-]\d+)?$/.exec(dmgText);
    if (m) {
      // The dice alone: m[0] is the whole text, so slicing to it kept a '+K' and gave '1d8+1+3' (rng.roll throws).
      const dice = m[1] ? dmgText.slice(0, -m[1].length) : dmgText;
      const k = m[1] ? parseInt(m[1], 10) : 0;
      let total = k + attackAbility;
      for (const slot of Object.keys(hero.worn)) {
        const data = itemData(hero.worn[slot], items);
        total += data.effect?.damage_bonus ?? 0;
      }
      if (total > 0) {
        damage = dice + '+' + total;
      } else if (total < 0) {
        damage = dice + total;
      } else {
        damage = dice;
      }
    } else {
      const base = parseInt(dmgText, 10);
      let total = base + attackAbility;
      for (const slot of Object.keys(hero.worn)) {
        const data = itemData(hero.worn[slot], items);
        total += data.effect?.damage_bonus ?? 0;
      }
      damage = String(Math.max(1, total));
    }
  } else {
    // bare hand: damage text '1', no properties, no category
    let total = 1 + attackAbility;
    for (const slot of Object.keys(hero.worn)) {
      const data = itemData(hero.worn[slot], items);
      total += data.effect?.damage_bonus ?? 0;
    }
    damage = String(Math.max(1, total));
  }

  // the weapon's damage type and whether it is magic (engine audit C3: monsters' resistances and weaknesses); bare hands bludgeon
  const wData = weaponId ? itemData(weaponId, items) : null;
  const damageType = (wData && wData.damage_type) || 'bludgeoning';
  const magical = !!(wData && wData.kind === 'magic');
  return { maxHp, ac, attack, damage, damageType, magical, xpNext, proficiency };
}

/** Average of a damage expression: NdM+k → N*(M+1)/2+k; plain number → itself. */
function avgDamage(dmg) {
  const m = /^(\d+)d(\d+)([+-]\d+)?$/.exec(dmg);
  if (m) {
    const n = parseInt(m[1], 10);
    const face = parseInt(m[2], 10);
    const k = m[3] ? parseInt(m[3], 10) : 0;
    return n * (face + 1) / 2 + k;
  }
  return parseFloat(dmg);
}

/** What wearing `itemId` would change: {ac, attack, damage} as after−before differences. */
export function whatIf(hero, itemId, items, rules) {
  const data = itemData(itemId, items);
  // slot: the item's slot if present, else kind when it is 'weapon'/'armor'/'shield'
  const slot = data.slot || (data.kind === 'weapon' || data.kind === 'armor' || data.kind === 'shield' ? data.kind : null);
  if (slot === null) {
    throw new Error(`cannot wear: "${itemId}"`);
  }

  const before = derive(hero, items, rules);
  const worn = { ...hero.worn };
  worn[slot] = itemId;
  const after = derive({ ...hero, worn }, items, rules);

  return {
    ac: after.ac - before.ac,
    attack: after.attack - before.attack,
    damage: avgDamage(after.damage) - avgDamage(before.damage),
  };
}

/** Compute max HP for a hero at a given level from class hit die + CON mod. */
function _maxHp(hero, rules) {
  const die = rules.hit_die[hero.cls];
  if (die === undefined) throw new Error(`unknown class: "${hero.cls}"`);
  const conMod = mod(hero.stats.con);
  const perLevel = Math.max(1, Math.floor(die / 2) + 1 + conMod);
  return die + conMod + (hero.level - 1) * perLevel;
}

/** Grant XP, level up as needed. Returns levels gained. */
export function grantXp(hero, n, rules) {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error(`bad xp: ${n}`);
  }
  hero.xp += n;
  let gained = 0;
  while (rules.level_xp[hero.level] !== undefined && hero.xp >= rules.level_xp[hero.level]) {
    // the SRD (engine audit C5; the author: "Follow the rules"): the maximum rises by the level's gain and current HP by the same,
    // no full heal; HP left null (full, the state's convention) stays full
    const before = _maxHp(hero, rules);
    hero.level++;
    if (hero.hp !== null && hero.hp !== undefined) hero.hp += _maxHp(hero, rules) - before;
    gained++;
  }
  return gained;
}

/** Heal hero by amount or 'full'. Returns HP restored. */
export function healHero(hero, amount, maxHp) {
  if (amount !== 'full' && (!Number.isInteger(amount) || amount <= 0)) {
    throw new Error(`bad heal: "${amount}"`);
  }
  // hp null means full (the state's convention): a heal then changes nothing (play notes 9 Dec #2: the apple took Rowan to 3 HP)
  const oldHp = hero.hp ?? maxHp;
  let newHp;
  if (amount === 'full') {
    newHp = maxHp;
  } else {
    newHp = Math.min(oldHp + amount, maxHp);
  }
  hero.hp = newHp;
  if (amount === 'full') hero.hd_used = 0;   // a full heal (sleep, a holy site) gives the Hit Dice back (the author, 11 Dec)
  return newHp - oldHp;
}

// Hit Dice (the author, 11 Dec, the D&D short rest: "a ration is the same of short rest (hit dice to get back HP) ... the dice rolls
// (hidden) and you get a random hit points back"): the hero has as many as his level; eating (a ration, a free meal) spends one
// and heals its roll plus the CON modifier; sleeping or a holy site gives them all back (healHero 'full'). `hero.hd_used` counts the
// spent ones (left out: none, so older saves start with all of them).
export function hitDiceLeft(hero) {
  return Math.max(0, hero.level - (hero.hd_used || 0));
}

/** Eat: spend one Hit Die and heal its roll (dice.roll) + CON mod, at least 1. Returns HP healed, 0 when already whole (nothing is
 *  spent), or null when no Hit Die is left. */
export function eatHitDie(hero, rules, dice, maxHp) {
  if ((hero.hp ?? maxHp) >= maxHp) return 0;
  if (hitDiceLeft(hero) < 1) return null;
  const die = rules.hit_die[hero.cls];
  if (die === undefined) throw new Error(`unknown class: "${hero.cls}"`);
  hero.hd_used = (hero.hd_used || 0) + 1;
  return healHero(hero, Math.max(1, dice.roll('1d' + die) + mod(hero.stats.con)), maxHp);
}

/** Which of Rowan's sprite sheets to draw for the current outfit. */
export function outfit(hero, items, cast) {
  // Determine armour number: outfits.armor.none when no armour,
  // else outfits.armor[category] (a base item takes its base's category).
  let num = cast.hero.outfits.armor.none;
  if (hero.worn.armor) {
    const data = itemData(hero.worn.armor, items);
    const cat = data.category;
    const v = cast.hero.outfits.armor[cat];
    if (v === undefined) {
      throw new Error(`unknown armour weight: "${cat}"`);
    }
    num = v;
  }
  // Add shield offset when a shield is worn.
  if (hero.worn.shield) {
    num += cast.hero.outfits.shield;
  }
  // Build the sheet key.
  const key = cast.hero.id + '-' + num;
  // If sheets are given, verify the key exists.
  if (cast.hero.sheets && !(key in cast.hero.sheets)) {
    throw new Error(`no sheet: "${key}"`);
  }
  return key;
}
