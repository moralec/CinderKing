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
 * The damage dice's faces, for the dice tray: [{sides, value}] from the rolls strike noted ({dice: 'NdS+M', value}). One die's face
 * is its roll less the modifier; several dice of one roll share what is left as evenly as the sides allow (the total is the real one).
 * @param {{dice: string, value: number}[]} rolls
 * @returns {{sides: number, value: number}[]}
 */
function faces(rolls) {
  var out = [];
  rolls.forEach(function (r) {
    var m = r.dice.match(/^(\d+)d(\d+)([+-]\d+)?$/);
    if (!m) return;
    var n = +m[1], sides = +m[2], left = r.value - (m[3] ? +m[3] : 0);
    for (var i = 0; i < n; i++) {
      var v = Math.max(1, Math.min(sides, Math.round(left / (n - i))));
      out.push({ sides: sides, value: v });
      left -= v;
    }
  });
  return out;
}

/** The damage's fixed part ('1d8+3' -> 3, '2d4-1' -> -1, '1d6' -> 0; a plain number is all fixed). */
function plusOf(damage) {
  if (isPlainNumber(damage)) return Number(damage);
  var m = damage.match(/^\d+d\d+([+-]\d+)?$/);
  return m && m[1] ? +m[1] : 0;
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

/** The three weapon types the SRD's "from nonmagical weapons" covers. */
var WEAPON_TYPES = ['bludgeoning', 'piercing', 'slashing'];

/** Whether one SRD trait entry ("fire", or "bludgeoning, piercing, and slashing from nonmagical weapons[ that aren't silvered]")
 * covers damage of `type` from a weapon that is `magical` or not. The game has no silvered or adamantine weapon, so the "that
 * aren't ..." tail always holds. */
function covers(entry, type, magical) {
  if (typeof entry !== 'string') return false;
  if (/from nonmagical/.test(entry)) return !magical && WEAPON_TYPES.indexOf(type) >= 0 && entry.indexOf(type) >= 0;
  return entry === type;
}

/**
 * The SRD's damage traits (engine audit C3, 13 Dec; the author: "Follow them"): how much of a hit of `type` the defender takes:
 * 0 when immune, else 0.5 when it resists, 2 when it is vulnerable (both: 1, the SRD halves then doubles). `magical`: the weapon is
 * a magic one (it beats "from nonmagical weapons"). No type: 1. Pure.
 * @param {{immune?: string[], resist?: string[], vulnerable?: string[]}} defender
 * @param {string|null|undefined} type
 * @param {boolean} magical
 * @returns {number}
 */
export function damageFactor(defender, type, magical) {
  if (!type || !defender) return 1;
  var has = function (list) { return Array.isArray(list) && list.some(function (e) { return covers(e, type, !!magical); }); };
  if (has(defender.immune)) return 0;
  var f = 1;
  if (has(defender.resist)) f *= 0.5;
  if (has(defender.vulnerable)) f *= 2;
  return f;
}

var COUNT = { one: 1, two: 2, three: 3, four: 4 };

/**
 * The attacks a foe makes in one turn of a melee fight (engine audit C4, 13 Dec; the D&D rules: "Follow them"), from its SRD
 * `multiattack` line: "makes two melee attacks" (its first melee attack, twice); "makes two longsword attacks or two longbow
 * attacks" (the first choice with a melee attack of that name); "can use its Life Drain in place of one longsword attack" (one
 * swapped for it, made first); "makes three attacks: one with its bite and two with its claws" (each named, the first choice
 * whose attacks it has); "makes one attack with its rotting fist". No multiattack, or a line this cannot read: its first melee attack, once. A ranged attack (isRanged
 * by its name: a bow) is never chosen while a melee one is there. Pure.
 * @param {{attacks: Array<{name?: string, bonus: number, damage: string}>, multiattack?: string}} monster
 * @param {(name: string) => boolean} [isRanged]
 * @returns {Array<{name?: string, bonus: number, damage: string, type?: string}>}
 */
export function turnAttacks(monster, isRanged) {
  var all = (monster && monster.attacks) || [];
  if (all.length === 0) return [];
  var far = typeof isRanged === 'function' ? isRanged : function () { return false; };
  var melee = all.filter(function (x) { return !far(x.name || ''); });
  var first = melee[0] || all[0];
  // a name as the line says it ("claws", "tail spikes") against the attack's own ("Claw", "Tail Spike"): case and a plural s aside
  var same = function (a, b) { var f = function (t) { return String(t).toLowerCase().trim().replace(/s$/, ''); }; return f(a) === f(b); };
  var named = function (word) {
    word = word.toLowerCase().trim();
    if (word === 'melee') return first;
    return melee.find(function (x) { return same(x.name || '', word); }) || null;
  };
  var text = String((monster && monster.multiattack) || '').toLowerCase();
  var m = text.match(/makes (one|two|three|four) (.+?)\.(?:\s|$)/);
  if (!m) return [first];
  var n = COUNT[m[1]], rest = m[2];
  // "two attacks: one with its bite and one with its claws" (or a choice of such lists: the first whose attacks it has)
  var colon = rest.search(/:|--/);
  if (colon >= 0) {
    var alts = rest.slice(colon + (rest[colon] === ':' ? 1 : 2)).split(/ or /);
    for (var j = 0; j < alts.length; j++) {
      var parts = [], ok = true, re = /(one|two|three|four) with its ([a-z' -]+?)(?=,| and |\(|$)/g, p;
      while ((p = re.exec(alts[j].trim())) !== null) {
        var x = named(p[2]);
        if (!x) { ok = false; break; }
        for (var q = 0; q < COUNT[p[1]]; q++) parts.push(x);
      }
      if (ok && parts.length > 0) return parts;
    }
    return Array(n).fill(first);
  }
  // "one attack with its rotting fist"
  var w = rest.match(/attacks? with its ([a-z' -]+)/);
  var pick = w ? named(w[1]) : null;
  var choices = rest.split(/ or /);
  for (var i = 0; i < choices.length && !pick; i++) {
    var c = choices[i].replace(/^(one|two|three|four) /, '').replace(/ attacks?.*$/, '').trim();
    pick = named(c);
  }
  if (!pick) pick = first;
  var turn = [];
  for (var k = 0; k < n; k++) turn.push(pick);
  var swap = text.match(/use its (.+?) in place of one (.+?) attack/);
  if (swap) {
    var instead = melee.find(function (x) { return same(x.name || '', swap[1]); });
    if (instead && named(swap[2]) === pick) turn[0] = instead;
  }
  return turn;
}

/**
 * One attack, d20 against AC (step 949, design action-battle): the one rule every attack goes through, the menu battle's and the
 * arena's. Pure: it reads the attacker and the defender, and draws from the dice it is given (int(20), then the damage on a hit).
 * @param {{bonus: number, damage: string, type?: string, magical?: boolean}} attacker type: the damage type (engine audit C3); magical:
 *   the weapon is a magic one
 * @param {{ac: number, immune?: string[], resist?: string[], vulnerable?: string[]}} defender
 * @param {{int: (n: number) => number, roll: (d: string) => number}} dice
 * @returns {{d20: number, hit: boolean, crit: boolean, dmg: number, faces: {sides: number, value: number}[], plus: number}}
 */
export function strike(attacker, defender, dice, edge) {
  if (!Number.isFinite(attacker.bonus)) throw new Error('bad attack bonus: ' + JSON.stringify(attacker.bonus));
  if (typeof attacker.damage !== 'string') throw new Error('bad attack damage: ' + JSON.stringify(attacker.damage));
  if (!Number.isFinite(defender.ac)) throw new Error('bad ac: ' + JSON.stringify(defender.ac));
  var d20 = dice.int(20) + 1, d20s;
  // advantage ('adv') or disadvantage ('dis') (fight step 2, the SRD): a second d20, the higher or the lower kept; left out, one
  if (edge === 'adv' || edge === 'dis') { var b = dice.int(20) + 1; d20s = [d20, b]; d20 = edge === 'adv' ? Math.max(d20, b) : Math.min(d20, b); }
  else if (edge) throw new Error('bad edge: ' + JSON.stringify(edge));
  var r = checkHit(d20, attacker.bonus, defender.ac);
  var dmg = 0;
  // the damage rolls as they are made, for the dice tray (10/12 review note 6): each dice string asked for and what it gave. The
  // same calls in the same order as before; only noted
  var rolls = [];
  // several dice of one string ('2d6+1') are rolled one by one ('1d6' twice, then the +1): the same draws from the game's dice, and
  // each die's own face for the tray
  var seen = { int: dice.int, roll: function (d) {
    var m = d.match(/^(\d+)d(\d+)([+-]\d+)?$/);
    if (!m || +m[1] < 2) { var v = dice.roll(d); rolls.push({ dice: d, value: v }); return v; }
    var sum = m[3] ? +m[3] : 0;
    for (var i = 0; i < +m[1]; i++) { var f = dice.roll('1d' + m[2]); rolls.push({ dice: '1d' + m[2], value: f }); sum += f; }
    return sum;
  } };
  if (r.crit) {
    dmg = Math.max(1, damageWithCrit(attacker.damage, seen));
  } else if (r.hit) {
    dmg = Math.max(1, damageOnce(attacker.damage, seen));
  }
  // the defender's traits (engine audit C3): x2, x0.5 (rounded down) or x0 by the attack's type; the tray's total shows the result
  var mult = damageFactor(defender, attacker.type, attacker.magical);
  if (dmg > 0 && mult !== 1) dmg = Math.floor(dmg * mult);
  var out = { d20: d20, hit: r.hit, crit: r.crit, dmg: dmg, faces: faces(rolls), plus: plusOf(attacker.damage), mult: mult };
  if (d20s) out.d20s = d20s;
  return out;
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
 * @param {{boss?: boolean, as?: string, flee?: number, turn?: Array<object>}} [opts] turn: the foe's attacks in one turn (turnAttacks)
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
    damage: heroNow.damage,
    damageType: heroNow.damageType,   // engine audit C3: his weapon's type reaches the menu battle's strike too
    magical: heroNow.magical
  };
  // the foe's attacks in one turn (engine audit C4: opts.turn from turnAttacks; left out, its first attack once)
  fight._turn = Array.isArray(opts.turn) && opts.turn.length > 0 ? opts.turn : [atk];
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
  var h = strike({ bonus: hero.attack, damage: hero.damage, type: hero.damageType, magical: hero.magical }, foe, rng);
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

  // Foe attacks back: each attack of its turn (engine audit C4)
  foeTurn(fight, events);
  return events;
}

/** The foe's turn (engine audit C4): each attack of fight._turn, its own roll and event, until Rowan falls. */
function foeTurn(fight, events) {
  var turn = fight._turn || [fight._foe.attacks[0]];
  for (var i = 0; i < turn.length && fight.heroHp > 0; i++) {
    var f = strike(turn[i], fight._hero, fight._rng);
    var fKind = f.crit ? 'foe_crit' : f.hit ? 'foe_hit' : 'foe_miss';
    fight.heroHp = Math.max(0, fight.heroHp - f.dmg);
    var fEvent = { kind: fKind, roll: f.d20, dmg: f.dmg, hp: fight.heroHp };
    if (turn[i].name) fEvent.attack = turn[i].name;
    events.push(fEvent);
    fight.log.push(fEvent);
  }
  if (fight.heroHp <= 0) fight.over = 'lost';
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
  foeTurn(fight, events);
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
