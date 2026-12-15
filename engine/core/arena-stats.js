/** core/arena-stats.js – the arena's numbers from the D&D stats (design action-battle, addendum G, approved 9 Dec). Pure. */

// After Tuxemon (behaviour only): a monster's battle numbers are worked out from its stat block by fixed formulas, so a new monster
// needs no numbers invented for it. The formulas' knobs are data (battle.json arena.from_stats); left out, these defaults (CinderKing's).
// mod(score) is the SRD's ability modifier. Distances are room pixels (px_ft a foot); speeds pixels a second (speed_px a foot of speed).

/** The knobs and their defaults: px_ft, pixels a foot (5 ft = 34 px); speed_px, pixels a second a foot of speed (30 ft = 90 px/s);
 *  tell, tell_dex, tell_cr, tell_min: the warning in seconds, less per DEX point and per CR, never under tell_min; lunge, the
 *  seconds of a lunge (overreach = speed x lunge); bold, bold_wis, bold_min: the seconds before a foe turns bold, more per WIS point;
 *  recover, enter: seconds; guard: the seconds a pressing foe stands on guard after it recovers (fight step 2); roll_ft, roll_dex_ft: the roll's feet, plus feet per DEX point; roll_time; roll_wait, roll_wait_dex: the
 *  seconds before the next roll, less per DEX point. */
export const KNOBS = Object.freeze({
  px_ft: 6.8, speed_px: 3,
  tell: 0.6, tell_dex: 0.05, tell_cr: 0.05, tell_min: 0.3,
  lunge: 0.1,
  bold: 4, bold_wis: 0.5, bold_min: 2,
  recover: 0.6, enter: 0.6, guard: 0.5,
  roll_ft: 5, roll_dex_ft: 0.5, roll_time: 0.3, roll_wait: 0.8, roll_wait_dex: 0.1,
});

/** The SRD's ability modifier. */
export const mod = (score) => Math.floor((score - 10) / 2);

const r3 = (x) => Math.round(x * 1000) / 1000;

/** The knobs with a game's own over the defaults; an unknown knob or one not a number 0 or more throws. */
export function knobs(own) {
  if (own === undefined || own === null) return { ...KNOBS };
  if (typeof own !== 'object' || Array.isArray(own)) throw new Error('bad from_stats: ' + JSON.stringify(own));
  for (const [k, v] of Object.entries(own)) {
    if (k === 'note') continue;
    if (!(k in KNOBS)) throw new Error('unknown from_stats knob: ' + k);
    if (!Number.isFinite(v) || v < 0) throw new Error('bad from_stats ' + k + ': ' + JSON.stringify(v));
  }
  const { note, ...rest } = own;
  return { ...KNOBS, ...rest };
}

/** The fastest of a stat block's speeds in feet (walk, fly, climb, swim, burrow), 0 when it has none. */
export function fastest(speed) {
  const v = Object.values(speed || {}).filter((x) => Number.isFinite(x));
  return v.length ? Math.max(0, ...v) : 0;
}

/**
 * A foe's arena moves from its SRD stat block.
 * @param {{speed: object, abilities: {dex: number, wis: number}, cr?: number, attacks?: Array<{reach?: number}>}} m
 * @param {object} [K] knobs (from knobs())
 * @returns {{speed: number, reach: number, tell: number, recover: number, enter: number, bold: number, chase: boolean, overreach: number}}
 */
export function foeMoves(m, K = KNOBS) {
  if (!m || !m.abilities) throw new Error('no stat block for the arena: ' + JSON.stringify(m && m.id));
  const ft = fastest(m.speed);
  const reachFt = Math.max(5, ...(m.attacks || []).map((a) => {
    if (a.reach === undefined) return 5;
    if (!Number.isFinite(a.reach) || a.reach < 5) throw new Error('bad attack reach: ' + JSON.stringify(a.reach));
    return a.reach;
  }));
  const dex = mod(m.abilities.dex), wis = mod(m.abilities.wis), cr = m.cr || 0;
  const speed = ft * K.speed_px;
  return {
    speed,
    reach: Math.round(reachFt * K.px_ft),
    tell: r3(Math.max(K.tell_min, K.tell - K.tell_dex * dex - K.tell_cr * cr)),
    recover: K.recover,
    guard: K.guard,
    enter: K.enter,
    bold: r3(Math.max(K.bold_min, K.bold + K.bold_wis * wis)),
    chase: ft > 0,
    overreach: Math.round(speed * K.lunge),
  };
}

/** The DEX modifier the hero's armour lets him use, as for AC (core/hero.js derive): heavy armour none, max_dex its cap. */
export function dexFor(hero, items) {
  const dex = mod(hero.stats.dex);
  const id = hero.worn && hero.worn.armor;
  if (!id) return dex;
  const a = items[id] && items[id].base ? { ...items[items[id].base], ...items[id] } : items[id];
  if (!a) return dex;
  if (a.category === 'heavy' || (a.ac && a.ac.dex_bonus === false)) return 0;
  return a.ac && a.ac.max_dex !== undefined ? Math.min(dex, a.ac.max_dex) : dex;
}

/**
 * The hero's arena moves from his stats and gear.
 * @param {{stats: {dex: number}, worn?: {weapon?: string, armor?: string}}} hero
 * @param {object} items the game's items by id
 * @param {number} feet his speed in feet (game.json start.hero.speed)
 * @param {object} [K] knobs
 * @returns {{speed: number, reach: number, dodge: {px: number, time: number, wait: number}}}
 */
export function heroMoves(hero, items, feet, K = KNOBS) {
  if (!hero || !hero.stats) throw new Error('no hero stats for the arena');
  if (!Number.isFinite(feet) || feet <= 0) throw new Error('bad hero speed: ' + JSON.stringify(feet));
  const wid = hero.worn && hero.worn.weapon;
  const w = wid && items[wid] ? (items[wid].base ? { ...items[items[wid].base], ...items[wid] } : items[wid]) : null;
  const reachFt = w && (w.properties || []).includes('reach') ? 10 : 5;
  const dex = dexFor(hero, items);
  return {
    speed: feet * K.speed_px,
    reach: Math.round(reachFt * K.px_ft),
    dodge: { px: Math.round((K.roll_ft + K.roll_dex_ft * dex) * K.px_ft), time: K.roll_time, wait: r3(Math.max(0, K.roll_wait - K.roll_wait_dex * dex)) },
  };
}
