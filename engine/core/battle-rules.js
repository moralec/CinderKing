/** Battle rules: a fight as data, d20 against AC, events only. */

import {makeRng} from './rng.js';

/**
 * Check if a string is a plain number (no 'd' in it).
 * @param {string} s
 * @returns {boolean}
 */
function isPlainNumber(s) {
  return typeof s === 'string' && !s.includes('d');
}

/**
 * Roll a dice string like '1d8+3' using the given rng.
 * @param {string} dice
 * @param {{roll: (d: string) => number}} rng
 * @returns {number}
 */
function rollDice(dice, rng) {
  return rng.roll(dice);
}

/**
 * Parse a dice string and return the dice portion for crit doubling.
 * E.g. '1d8+3' -> '1d8', '2d4-1' -> '2d4'.
 * @param {string} dice
 * @returns {string | null}
 */
function dicePart(dice) {
  var m = dice.match(/^(\d+)d(\d+)/);
  return m ? m[0] : null;
}

/**
 * Compute damage for a single attack (no crit doubling).
 * @param {string} damage
 * @param {{roll: (d: string) => number}} rng
 * @returns {number}
 */
function damageOnce(damage, rng) {
  if (isPlainNumber(damage)) {
    return Number(damage);
  }
  return rollDice(damage, rng);
}

/**
 * Compute damage including crit doubling.
 * @param {string} damage
 * @param {{roll: (d: string) => number}} rng
 * @returns {number}
 */
function damageWithCrit(damage, rng) {
  if (isPlainNumber(damage)) {
    return Number(damage);
  }
  // Roll full damage once, then roll just the dice portion again.
  var total = rollDice(damage, rng);
  var dp = dicePart(damage);
  if (dp) {
    total += rollDice(dp, rng);
  }
  return total;
}

/**
 * Check if an attack hits.
 * @param {number} d20
 * @param {number} bonus
 * @param {number} ac
 * @returns {{hit: boolean, crit: boolean}}
 */
function checkHit(d20, bonus, ac) {
  if (d20 === 20) return { hit: true, crit: true };
  if (d20 === 1) return { hit: false, crit: false };
  return { hit: d20 + bonus >= ac, crit: false };
}

/**
 * One attack, d20 against AC (step 949, design action-battle): the one rule every attack goes through, the menu battle's and the
 * arena's. Pure: it reads the attacker and the defender, and draws from the dice it is given (int(20), then the damage on a hit).
 * @param {{bonus: number, damage: string}} attacker
 * @param {{ac: number}} defender
 * @param {{int: (n: number) => number, roll: (d: string) => number}} dice
 * @returns {{d20: number, hit: boolean, crit: boolean, dmg: number}}
 */
export function strike(attacker, defender, dice) {
  if (!Number.isFinite(attacker.bonus)) throw new Error('bad attack bonus: ' + JSON.stringify(attacker.bonus));
  if (typeof attacker.damage !== 'string') throw new Error('bad attack damage: ' + JSON.stringify(attacker.damage));
  if (!Number.isFinite(defender.ac)) throw new Error('bad ac: ' + JSON.stringify(defender.ac));
  var d20 = dice.int(20) + 1;
  var r = checkHit(d20, attacker.bonus, defender.ac);
  var dmg = 0;
  if (r.crit) {
    dmg = Math.max(1, damageWithCrit(attacker.damage, dice));
  } else if (r.hit) {
    dmg = Math.max(1, damageOnce(attacker.damage, dice));
  }
  return { d20: d20, hit: r.hit, crit: r.crit, dmg: dmg };
}

/**
 * A fight's own dice (step 950, design action-battle): seeded by exactly one draw from the world's dice, so a fight of any
 * length moves the world's dice by one and what follows it repeats. After core/wander.js, whose wanderers keep their own seeds.
 * @param {{int: (n: number) => number}} world
 * @returns {{next:()=>number, int:(n:number)=>number, roll:(dice:string)=>number, chance:(p:number)=>boolean, seed:()=>number}}
 */
export function fightDice(world) {
  if (!world || typeof world.int !== 'function') throw new Error('no world dice for the fight');
  return makeRng(world.int(2147483647));
}

/**
 * Start a new fight.
 * @param {{hp: number, maxHp: number, ac: number, attack: number, damage: string}} heroNow
 * @param {{hp: number, ac: number, attacks: Array<{bonus: number, damage: string}>}} foe
 * @param {{int: (n: number) => number, roll: (d: string) => number, next: () => number}} rng
 * @param {{boss?: boolean, as?: string, flee?: number}} [opts]
 * @returns {{heroHp: number, foeHp: number, round: number, over: string|null, boss: boolean, log: Array, _hero: object, _foe: object, _rng: object, as: string, flee: number}}
 */
export function newFight(heroNow, foe, rng, opts) {
  opts = opts || {};
  // A hero or foe with a missing number would fight on NaN or null (a null hp loses at the first hit), so say which.
  for (const k of ['hp', 'maxHp', 'ac', 'attack']) {
    if (!Number.isFinite(heroNow[k])) throw new Error('bad hero ' + k + ': ' + JSON.stringify(heroNow[k]));
  }
  if (heroNow.hp < 1) throw new Error('bad hero hp: ' + heroNow.hp);
  if (typeof heroNow.damage !== 'string') throw new Error('bad hero damage: ' + JSON.stringify(heroNow.damage));
  const atk = foe.attacks && foe.attacks[0];
  if (!Number.isFinite(foe.hp) || !Number.isFinite(foe.ac) || !atk || !Number.isFinite(atk.bonus) || typeof atk.damage !== 'string') {
    throw new Error('bad foe: "' + foe.id + '"');
  }
  var boss = !!opts.boss;
  var as = opts.as || foe.name;
  var flee = opts.flee !== undefined ? opts.flee : 0.6;

  var fight = {
    heroHp: heroNow.hp,
    foeHp: foe.hp,
    round: 0,
    over: null,
    boss: boss,
    log: [{ kind: 'start', roll: null, dmg: 0, hp: foe.hp }],
    _maxHp: heroNow.maxHp
  };

  fight._hero = {
    ac: heroNow.ac,
    attack: heroNow.attack,
    damage: heroNow.damage
  };
  fight._foe = foe;
  fight._rng = rng;
  // `as` (the name the screen words the foe by) and `flee` are public, as the card names them.
  fight.as = as;
  fight.flee = flee;

  return fight;
}

/**
 * Process one action in a fight.
 * @param {{heroHp: number, foeHp: number, round: number, over: string|null, log: Array, _hero: object, _foe: object, _rng: object}} fight
 * @param {{type: string}} action
 * @returns {Array} events
 */
export function act(fight, action) {
  if (fight.over !== null) {
    throw new Error('fight is over: "' + fight.over + '"');
  }

  if (action.type === 'attack') {
    return doAttack(fight);
  }

  if (action.type === 'item') {
    return doItem(fight, action);
  }

  if (action.type === 'run') {
    return doRun(fight);
  }

  throw new Error('unknown action: "' + action.type + '"');
}

/**
 * Execute one round of attack: hero attacks, then foe answers.
 * @param {{heroHp: number, foeHp: number, round: number, over: string|null, log: Array, _hero: object, _foe: object, _rng: object}} fight
 * @returns {Array} events
 */
function doAttack(fight) {
  fight.round += 1;
  var events = [];
  var hero = fight._hero;
  var foe = fight._foe;
  var rng = fight._rng;

  // Hero attacks
  var h = strike({ bonus: hero.attack, damage: hero.damage }, foe, rng);
  var d20h = h.d20;
  var hKind = h.crit ? 'hero_crit' : h.hit ? 'hero_hit' : 'hero_miss';
  var hDmg = h.dmg;

  fight.foeHp = Math.max(0, fight.foeHp - hDmg);
  var hEvent = { kind: hKind, roll: d20h, dmg: hDmg, hp: fight.foeHp };
  events.push(hEvent);
  fight.log.push(hEvent);

  // Check if foe is down
  if (fight.foeHp <= 0) {
    fight.over = 'won';
    return events;
  }

  // Foe attacks back
  var f = strike(foe.attacks[0], hero, rng);
  var d20f = f.d20;
  var fKind = f.crit ? 'foe_crit' : f.hit ? 'foe_hit' : 'foe_miss';
  var fDmg = f.dmg;

  fight.heroHp = Math.max(0, fight.heroHp - fDmg);
  var fEvent = { kind: fKind, roll: d20f, dmg: fDmg, hp: fight.heroHp };
  events.push(fEvent);
  fight.log.push(fEvent);

  if (fight.heroHp <= 0) {
    fight.over = 'lost';
  }

  return events;
}

/**
 * Drink a healing item, then the foe answers.
 * @param {{heroHp: number, _maxHp: number, _foe: object, _rng: object, _hero: object}} fight
 * @param {{heal: number}} action
 * @returns {Array} events
 */
function doItem(fight, action) {
  var maxHp = fight._maxHp;
  var heal = action.heal;
  if (!Number.isInteger(heal) || heal < 0) throw new Error('bad heal: ' + JSON.stringify(heal));
  // Never negative: a hero above maxHp (a later buff) must not lose HP by drinking.
  var restored = Math.max(0, Math.min(heal, maxHp - fight.heroHp));
  fight.heroHp += restored;

  var event = { kind: 'drink', roll: null, dmg: restored, hp: fight.heroHp };
  fight.log.push(event);

  var events = [event];
  return foeAnswer(fight, events);
}

/**
 * Try to run away; foe answers on fail or boss.
 * @param {{heroHp: number, _foe: object, _rng: object, _hero: object, flee: number, boss: boolean}} fight
 * @returns {Array} events
 */
function doRun(fight) {
  var rng = fight._rng;
  var events = [];

  if (fight.boss) {
    var event = { kind: 'boss_flee', roll: null, dmg: 0, hp: fight.heroHp };
    events.push(event);
    fight.log.push(event);
    return foeAnswer(fight, events);
  }

  var roll = rng.next();
  if (roll < fight.flee) {
    fight.over = 'fled';
    fight.round += 1;
    return [];
  }

  var event = { kind: 'flee_fail', roll: null, dmg: 0, hp: fight.heroHp };
  events.push(event);
  fight.log.push(event);
  return foeAnswer(fight, events);
}

/**
 * Foe attacks back and increments round.
 * @param {{heroHp: number, foeHp: number, round: number, over: string|null, log: Array, _hero: object, _foe: object, _rng: object}} fight
 * @param {Array} events
 * @returns {Array}
 */
function foeAnswer(fight, events) {
  var foe = fight._foe;
  var hero = fight._hero;
  var rng = fight._rng;
  var f = strike(foe.attacks[0], hero, rng);
  var d20f = f.d20;
  var fKind = f.crit ? 'foe_crit' : f.hit ? 'foe_hit' : 'foe_miss';
  var fDmg = f.dmg;

  fight.heroHp = Math.max(0, fight.heroHp - fDmg);
  var fEvent = { kind: fKind, roll: d20f, dmg: fDmg, hp: fight.heroHp };
  events.push(fEvent);
  fight.log.push(fEvent);

  if (fight.heroHp <= 0) {
    fight.over = 'lost';
  }

  fight.round += 1;
  return events;
}

/**
 * What a won fight gives.
 * @param {{xp: number, items?: string[]}} foe
 * @param {{int:()=>number, roll:()=>number, next:()=>number}} rng
 * @param {number} [rate] default 0.1
 * @returns {{xp: number, gold: number, items: string[]}}
 */
export function spoils(foe, rng, rate) {
  rate = rate ?? 0.1;
  return {
    xp: foe.xp,
    gold: Math.max(1, Math.round(foe.xp * rate)),
    items: foe.items ? [...foe.items] : []
  };
}

/**
 * Run n simulated fights, attack only, for balance checking.
 * @param {{hp: number, maxHp: number, ac: number, attack: number, damage: string}} heroNow
 * @param {{hp: number, ac: number, attacks: Array}} foe
 * @param {number} n number of fights
 * @param {number} seed for the rng
 * @returns {{won: number, lost: number, rounds: number}}
 */
export function simulate(heroNow, foe, n, seed) {
  // n = 0 would give an average of NaN rounds.
  if (!Number.isInteger(n) || n < 1) throw new Error('bad fight count: ' + JSON.stringify(n));
  const rng = makeRng(seed);
  let won = 0;
  let lost = 0;
  let totalRounds = 0;
  for (let i = 0; i < n; i++) {
    const fight = newFight(heroNow, foe, rng);
    while (fight.over === null) {
      act(fight, {type: 'attack'});
    }
    totalRounds += fight.round;
    if (fight.over === 'won') won++;
    if (fight.over === 'lost') lost++;
  }
  return {won, lost, rounds: totalRounds / n};
}
