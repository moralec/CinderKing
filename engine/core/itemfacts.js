// core/itemfacts.js — the item card as plain data: what a thing is (facts), what it changes for Rowan (table), the money row and
// the keys (foot), all of it at once (card)
import { rows } from './textfit.js';
import { derive } from './hero.js';
import { sellPrice } from './shop-rules.js';

/** Replace {k} placeholders in s with String(v). */
function fill(s, v) {
  return s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
}

/**
 * Build plain data about an item for the card.
 * @param {string} id
 * @param {{hero: {worn: Record<string,string>}, bag: Record<string,number>, gold: number}} state
 * @param {{items: Record<string,any>, texts: {card: Record<string,any>}, layouts: {card: {cols: number}, items: {icons: Record<string,string>}}, srd: {rules: any}}} content
 * @returns {{id: string, name: string, line: string, icon: string|null, act: string|null, facts: string[]}}
 */
export function facts(id, state, content) {
  const item = content.items[id];
  if (!item) throw new Error('unknown item: "' + id + '"');

  const T = content.texts.card;
  const L = content.layouts.card;
  const icons = content.layouts.items.icons;

  // --- name ---
  const name = item.name;

  // --- icon ---
  const icon = item.icon ?? (icons[item.kind] ?? null);

  // --- act ---
  const wornIds = Object.values(state.hero.worn);
  const isWorn = wornIds.includes(id);
  const slot = item.slot || (item.kind === 'weapon' || item.kind === 'armor' || item.kind === 'shield' ? item.kind : null);

  let act = null;
  if (isWorn) {
    act = 'off';
  } else if (slot === 'weapon') {
    act = 'wield';
  } else if (slot) {
    act = 'wear';
  } else if (item.kind === 'potion' && item.effect?.heal) {
    act = 'drink';
  } else if (item.effect?.heal === 'hit-die') {
    act = 'eat';   // a ration: a short rest, one Hit Die (the author, 11 Dec)
  } else if (typeof item.read === 'string') {
    act = 'read';
  }

  // --- line ---
  let line;
  const costGp = item.cost_gp;
  if (costGp == null) {
    if (item.quest) {
      line = T.quest;
    } else {
      line = kindWord(item, T);
    }
  } else {
    const kw = kindWord(item, T);
    const price = Math.round(costGp * 100) / 100;
    line = fill(T.line, { kind: kw, price });
  }

  // --- facts ---
  const factRows = factRowsByKind(item, state, T, L).slice(0, 3);

  return { id, name, line, icon, act, facts: factRows };
}

/** The kind word for the line under the name. */
function kindWord(item, T) {
  const kind = item.kind;
  if (kind === 'weapon') {
    const cat = item.category.split(/\s+/)[0];
    return fill(T.kind.weapon, { cat: cat[0].toUpperCase() + cat.slice(1) });
  }
  if (kind === 'armor') {
    const cat = item.category[0].toUpperCase() + item.category.slice(1);
    return fill(T.kind.armor, { cat });
  }
  if (kind === 'shield') return T.kind.shield;
  if (kind === 'potion') return T.kind.potion;
  return T.kind.other;
}

/** Build up to 3 fact rows for the item. */
function factRowsByKind(item, state, T, L) {
  const kind = item.kind;

  if (kind === 'weapon') return weaponFacts(item, state, T, L);
  if (kind === 'armor') return armorFacts(item, state, T, L);
  if (kind === 'shield') return shieldFacts(item, state, T, L);
  if (kind === 'potion' && item.effect?.heal) return drinkableFacts(item, state, T, L);

  // anything else: desc rows or empty
  if (item.desc) {
    return rows(item.desc, L.cols, L.cols, 0).map((r) => r.text).slice(0, 3);
  }
  return [];
}

/** Weapon facts: damage, properties (+ range), weight rows. */
function weaponFacts(item, state, T, L) {
  const result = [];

  // (1) damage
  result.push(fill(T.damage, { dice: item.damage, type: item.damage_type }));

  // (2) properties
  const props = (item.properties || []).filter((p) => p !== 'monk' && p !== 'ammunition');
  let propText = null;
  const hasThrown = props.includes('thrown');
  if (hasThrown && item.range) {
    // Replace 'thrown' with the thrown range text
    const idx = props.indexOf('thrown');
    props[idx] = fill(T.thrown, { near: item.range[0], far: item.range[1] });
  } else if (!hasThrown && item.range) {
    props.push(fill(T.range, { near: item.range[0], far: item.range[1] }));
  }
  if (props.length > 0) {
    propText = props.join(', ');
    propText = propText[0].toUpperCase() + propText.slice(1) + '.';
  }
  // a long list ("Heavy, loading, two-handed, range 100/400.") is wrapped to the box's width; the weight row then gives way
  if (propText) result.push(...rows(propText, L.cols, L.cols, 0).map((r) => r.text));

  // (3) weight rows
  return result.concat(weightRows(item, state, T, L));
}

/** Armor facts: AC, stealth, weight. */
function armorFacts(item, state, T, L) {
  const result = [];

  // (1) AC
  const ac = item.ac;
  if (ac.dex_bonus === false) {
    result.push(fill(T.ac_flat, { base: ac.base }));
  } else if (ac.max_dex != null) {
    result.push(fill(T.ac_dex_max, { base: ac.base, max: ac.max_dex }));
  } else {
    result.push(fill(T.ac_dex, { base: ac.base }));
  }

  // (2) stealth
  result.push(item.stealth_disadvantage ? T.noisy : T.quiet);

  // (3) weight + str
  const w = fill(T.weighs, { lb: item.weight });
  let weightStr;
  if (item.str_minimum) {
    weightStr = w + ' ' + fill(T.str, { n: item.str_minimum });
  } else {
    weightStr = w + ' ' + T.no_str;
  }
  result.push(weightStr);

  return result;
}

/** Shield facts: AC bonus, hand, weight rows. */
function shieldFacts(item, state, T, L) {
  const result = [];
  result.push(fill(T.shield, { n: item.ac_bonus ?? 2 }));
  result.push(T.hand);
  return result.concat(weightRows(item, state, T, L));
}

/** Drinkable (potion with heal) facts: heals, used_up, count. */
function drinkableFacts(item, state, T, L) {
  const result = [];

  // Parse heal dice text like "2d4+2" or "1d4-1"
  const healText = item.effect.heal;
  // "NdD+K", "NdD-K" or plain "NdD" (the spec allows all three; a plain one threw 'bad dice')
  const m = /^(\d+)d(\d+)(?:([+-])(\d+))?$/.exec(healText);
  if (!m) throw new Error('bad dice: "' + healText + '"');

  const n = parseInt(m[1], 10);
  const d = parseInt(m[2], 10);
  const sign = m[3] || '';
  const k = m[4] ? parseInt(m[4], 10) : 0;
  const signedK = sign === '-' ? -k : k;

  // dice display: "NdD + K", "NdD - K" or "NdD"
  const diceDisp = sign === '' ? `${n}d${d}` : sign === '+' ? `${n}d${d} + ${k}` : `${n}d${d} - ${k}`;
  const lo = n + signedK;
  const hi = n * d + signedK;

  result.push(fill(T.heals, { dice: diceDisp, lo, hi }));
  result.push(T.used_up);

  // count row when n > 0
  const bagN = state.bag[item.id] || 0;
  if (bagN > 0) {
    result.push(countRow(bagN, T, L));
  }

  return result;
}

/** Weight rows for weapon/shield. */
function weightRows(item, state, T, L) {
  const w = fill(T.weighs, { lb: item.weight });
  const n = state.bag[item.id] || 0;

  if (n === 0) {
    return [w];
  }

  const c = countRow(n, T, L);
  if (w.length + 1 + c.length <= L.cols) {
    return [w + ' ' + c];
  }
  return [w, c];
}

/** Count row text. */
function countRow(n, T, L) {
  const nStr = n < 10 ? T.numbers[n] : String(n);
  return fill(T.count, { n: nStr });
}

/** Average of a damage expression: NdM+k → N*(M+1)/2+k; plain number → itself. */
function avg(dmg) {
  const m = /^\d+d\d+([+-]\d+)?$/.exec(dmg);
  if (m) {
    const parts = /^\d+d\d+/.exec(dmg)[0];
    const n = parseInt(parts.slice(0, parts.indexOf('d')), 10);
    const face = parseInt(parts.slice(parts.indexOf('d') + 1), 10);
    const rest = dmg.slice(parts.length);
    const k = rest ? parseInt(rest, 10) : 0;
    return n * (face + 1) / 2 + k;
  }
  return parseFloat(dmg);
}

/** The slot key `id` is worn in (one of the values of hero.worn), or null: the rule "worn" is by value, not by the item's own slot. */
function wornSlot(id, hero) {
  return Object.keys(hero.worn).find((k) => hero.worn[k] === id) ?? null;
}

/** cmp(a, b) = 'up' if b>a, 'down' if b<a, else '' */
function cmp(a, b) {
  if (b > a) return 'up';
  if (b < a) return 'down';
  return '';
}

/** signed(v) = '+'+v when v>=0, else String(v) */
function signed(v) {
  return v >= 0 ? '+' + v : String(v);
}

/**
 * Box 3 of the card: what it would change for Rowan.
 * @param {string} id
 * @param {{hero: any, bag: Record<string,number>, gold: number}} state
 * @param {{items: Record<string,any>, texts: {card: Record<string,any>}, layouts: {card: {cols: number}}, srd: {rules: any}}} content
 * @returns {{head: string[], rows: any[], marks: string[], sentence: string}}
 */
export function table(id, state, content) {
  const item = content.items[id];
  if (!item) throw new Error('unknown item: "' + id + '"');

  const T = content.texts.card;
  const L = content.layouts.card;
  const hero = state.hero;
  const d = derive(hero, content.items, content.srd.rules);
  const max = d.maxHp;
  const hp = state.hero.hp ?? max;
  const H = hero.name.toUpperCase();

  // --- drinkable (potion with heal effect) ---
  if (item.kind === 'potion' && item.effect?.heal) {
    const m = /^(\d+)d(\d+)([+-]\d+)?$/.exec(item.effect.heal);
    if (!m) throw new Error('bad dice: "' + item.effect.heal + '"');
    const n = parseInt(m[1], 10);
    const face = parseInt(m[2], 10);
    const sign = m[3] ? m[3][0] : '+';
    const k = parseInt(m[3] ? m[3].slice(1) : '0', 10) * (sign === '-' ? -1 : 1);
    const lo = n + k;
    const hi = n * face + k;
    const lo2 = Math.min(hp + lo, max);
    const hi2 = Math.min(hp + hi, max);
    return {
      head: [H, T.now, T.after],
      rows: [
        [T.hp, hp + '/' + max, lo2 === hi2 ? lo2 + '/' + max : lo2 + '-' + hi2 + '/' + max],
        '',
        hp >= max ? T.full : T.kept
      ],
      marks: [cmp(hp, lo2), '', ''],
      sentence: T.fight
    };
  }

  // --- item with a slot ---
  const slot = item.slot || (item.kind === 'weapon' || item.kind === 'armor' || item.kind === 'shield' ? item.kind : null);
  if (slot) {
    // Find which slot key this item occupies
    const wornIn = wornSlot(id, hero);
    const isWorn = wornIn !== null;
    const slotKey = isWorn ? wornIn : slot;
    const wornCopy = { ...hero.worn };
    if (isWorn) {
      delete wornCopy[slotKey];
    } else {
      wornCopy[slotKey] = id;
    }
    const w = derive({ ...hero, worn: wornCopy }, content.items, content.srd.rules);

    // Build the swap row
    let from, to, head;
    if (isWorn) {
      from = fill(T.worn, { name: item.name });
      to = slotKey === 'weapon' ? T.bare : T.empty;
      head = [H, T.now, T.without];
    } else {
      from = hero.worn[slotKey] ? fill(T.worn, { name: content.items[hero.worn[slotKey]].name }) : T.empty;
      to = item.name;
      head = [H, T.now, T.with];
    }

    const swapRow = fitSwap(T, from, to, L.cols);

    if (slotKey === 'weapon') {
      return {
        head,
        rows: [swapRow, [T.attack, signed(d.attack), signed(w.attack)], [T.dmg, d.damage, w.damage]],
        marks: ['', cmp(d.attack, w.attack), cmp(avg(d.damage), avg(w.damage))],
        sentence: weaponSentence(damageDiff(w, d), isWorn, T)
      };
    }

    // armor or shield: AC rows
    const n = w.ac - d.ac;
    return {
      head,
      rows: [swapRow, [T.ac, String(d.ac), String(w.ac)], ''],
      marks: ['', cmp(d.ac, w.ac), ''],
      sentence: acSentence(n, isWorn, w.ac, T)
    };
  }

  // --- no slot (quest thing, gear, note) ---
  const words = typeof item.use_note === 'string' ? item.use_note
    : item.quest ? T.keep
    : T.no_use;
  const rowTexts = rows(words, L.cols, L.cols, 0).map((r) => r.text);
  while (rowTexts.length < 3) rowTexts.push('');
  const isQuestOrNote = typeof item.use_note === 'string' || item.quest;
  return {
    head: [H, '', ''],
    rows: rowTexts.slice(0, 3),
    marks: ['', '', ''],
    sentence: isQuestOrNote ? '' : T.nothing
  };
}

/** The swap row on one line of the box: two long names ("E Studded Leather Armor → Red Dragon Scale Mail") ran past the box's
 *  right edge, so the longer name is cut a letter at a time, ending in '.', until the row fits `cols` letters. */
function fitSwap(T, from, to, cols) {
  let row = fill(T.swap, { from, to });
  while (row.length > cols) {
    if (from.length >= to.length && from.length > 4) from = from.replace(/\.$/, '').slice(0, -1).trimEnd() + '.';
    else if (to.length > 4) to = to.replace(/\.$/, '').slice(0, -1).trimEnd() + '.';
    else break;
    row = fill(T.swap, { from, to });
  }
  return row;
}

/** Difference in average damage (after - before). */
function damageDiff(w, d) {
  return Math.round((avg(w.damage) - avg(d.damage)) * 10) / 10;
}

/** Build the sentence for a weapon swap. */
function weaponSentence(diff, isWorn, T) {
  if (isWorn) {
    if (diff === 0) return T.w_same;
    if (diff < 0) return fill(T.w_less, { n: -diff });
    return fill(T.more, { n: diff });
  }
  if (diff === 0) return T.same_hit;
  if (diff > 0) return fill(T.more, { n: diff });
  return fill(T.less, { n: -diff });
}

/** Build the sentence for an AC swap. */
function acSentence(n, isWorn, acAfter, T) {
  if (isWorn) {
    return n === 0 ? T.ac_same : fill(T.w_ac, { ac: String(acAfter) });
  }
  if (n === 0) return T.ac_same;
  if (n > 0) return fill(T.ac_more, { n });
  return fill(T.ac_less, { n: -n });
}

/**
 * Box 4 of the card: money, keys, whether A does something.
 * @param {string} id
 * @param {{hero: any, bag: Record<string,number>, gold: number}} state
 * @param {{items: Record<string,any>, texts: {card: Record<string,any>}}} content
 * @param {'bag'|'buy'|'sell'} ctx
 * @param {number} [price]
 * @returns {{sentence: string, money: string, keys: string, can: boolean, red: boolean}}
 */
export function foot(id, state, content, ctx = 'bag', price) {
  const item = content.items[id];
  if (!item) throw new Error('unknown item: "' + id + '"');

  const T = content.texts.card;
  const f = facts(id, state, content);
  const act = f.act;
  const gold = Math.floor(state.gold);

  let money, keys, can, red = false;

  if (ctx === 'bag') {
    // money
    if (item.cost_gp == null) {
      money = item.quest ? T.not_sale : T.no_price;
    } else {
      const priceStr = Math.round(item.cost_gp * 100) / 100;
      const sell = sellPrice(item);
      money = fill(T.worth, { price: priceStr, sell });
    }
    // keys
    if (act !== null) {
      keys = fill(T.keys_do, { act: T.acts[act] });
    } else {
      keys = T.keys_back;
    }
    // can: act !== null, except drink when HP is full
    can = act !== null;
    if (act === 'drink' || act === 'eat') {
      const d = derive(state.hero, content.items, content.srd.rules);
      const max = d.maxHp;
      const hp = state.hero.hp ?? max;
      if (hp >= max) can = false;
    }
  } else if (ctx === 'buy') {
    if (price == null || typeof price !== 'number') {
      throw new Error('bad price: ' + JSON.stringify(price));
    }
    if (state.gold < price) {
      money = fill(T.short, { gold, n: price - gold });
      keys = T.keys_poor;
      can = false;
      red = true;
    } else {
      money = fill(T.gold_to, { gold, after: Math.floor(state.gold - price) });
      keys = fill(T.keys_buy, { price });
      can = true;
    }
  } else if (ctx === 'sell') {
    const isWorn = wornSlot(id, state.hero) !== null;
    if (isWorn) {
      money = T.worn_sell;
      keys = T.keys_back;
      can = false;
    } else if (item.cost_gp == null) {
      money = item.quest ? T.not_sale : T.no_price;
      keys = T.keys_back;
      can = false;
    } else {
      if (price == null || typeof price !== 'number') {
        throw new Error('bad price: ' + JSON.stringify(price));
      }
      money = fill(T.gold_to, { gold, after: Math.floor(state.gold + price) });
      keys = fill(T.keys_sell, { price });
      can = true;
    }
  } else {
    throw new Error('unknown card context: "' + ctx + '"');
  }

  const sentence = table(id, state, content).sentence;

  return { sentence, money, keys, can, red };
}

/**
 * Everything the card page draws: facts + table + foot.
 * @param {string} id
 * @param {{hero: any, bag: Record<string,number>, gold: number}} state
 * @param {{items: Record<string,any>, texts: {card: Record<string,any>}, layouts: {card: {cols: number}, items: {icons: Record<string,string>}}, srd: {rules: any}}} content
 * @param {'bag'|'buy'|'sell'} [ctx]
 * @param {number} [price]
 * @returns {{id: string, name: string, line: string, icon: string|null, act: string|null, facts: string[], head: string[], rows: any[], marks: string[], sentence: string, money: string, keys: string, can: boolean, red: boolean}}
 */
export function card(id, state, content, ctx = 'bag', price, pack = 1) {
  const f = facts(id, state, content);
  const t = table(id, state, content);
  const ft = foot(id, state, content, ctx, price);
  const c = { ...f, ...t, ...ft };
  // From a shop's Buy list the card names what is bought and what it costs THERE: a pack ("Torch (x10)") and the shop's whole-gp
  // price (a club is 1 gp in a shop, 0.1 gp in the SRD), so the line under the name agrees with "A buy 1 gp" (card V2SP).
  if (ctx === 'buy') {
    const T = content.texts.card;
    if (pack > 1) c.name = c.name + ' (' + fill(content.texts.items.count_mark, { n: pack }) + ')';
    c.line = fill(T.line, { kind: kindWord(content.items[id], T), price });
  }
  return c;
}
