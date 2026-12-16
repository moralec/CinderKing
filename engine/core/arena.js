/** core/arena.js – the one-against-one arena as data: positions, timers and dice, no drawing (design action-battle, steps 952-954). */

// After Solarus (behaviour only: Solarus is GPLv3, this engine MIT): the hero's states (free, sword swinging), an enemy that walks to
// the hero, attacks and recovers, and the knockback and blink after a hit. After Tuxemon: a monster's moves are data (`moves`).
// Every attack that reaches is settled by strike() (core/battle-rules.js): the d20 against AC. Addendum F (approved 9 Dec): an attack
// is decided when it lands, not when it starts: Rowan's at the end of his swing, the foe's at the end of its tell; in reach then, it
// rolls; out of reach, it misses with no die (a `miss` event). Landed or missed, it has cost that side its round. So that walking
// back during a tell does not beat every foe (addendum F, 9 Dec): a foe with moves.chase keeps coming during its tell, and its
// strike reaches moves.overreach pixels beyond the reach (the lunge). The dodge roll (addendum F): Y moves Rowan fast, away from the
// foe or the way held; it leaves his round alone but waits dodge.wait before the next roll; no shelter: only where he is when a
// strike lands counts.
// Fight step 2, fencing (the author, 15 Dec; mock-up https://claude.ai/artifact/RuDnfD1SBCSLb3wAFMy8Yo): no free strikes ("I prefer
// to remove the free strike. We can keep it simple"); a strike rolls with advantage or disadvantage by what the target is doing and
// where it stands (edge()): on guard, disadvantage; recovering or with its back to the wall, advantage; Rowan hopping back or only
// just in reach (the tip of a lunge), the foe's disadvantage. A hit throws the one hit back by how big the roll was ("big rolls
// should push the enemy further away so it's a game of not get pinned against the wall"). Y is a quick hop back, straight away
// from the foe, from standing or from his recovery; his next strike then waits a round. After his swing he recovers a moment
// (moves.recover). A foe's style (moves.style): 'press' walks him down (the default); 'bait' hovers on guard at moves.stance,
// darts in, bites, recovers and backs off, sometimes only feinting (moves.feint). The room may be wider than the screen: room.view
// (one screen, room pixels) keeps the two never further apart than a screen, less 28.
// Pure: step() advances the arena by one fixed step of 1/60 s; the same arena, keys and dice give the same events.

import { strike } from './battle-rules.js';

/** One step of the arena, in seconds. */
export const STEP = 1 / 60;
/** Steps the arena holds still while a die tumbles (0.32 s), unless the input's hold says otherwise (addendum D). */
export const HOLD = 19;
/** Two bodies never come closer than this, in pixels (the least `space` a game can set). */
export const BODY = 12;
/** Pixels beyond its reach that a foe walks back to after its strike (addendum B). */
export const BACK = 8;
const BLINK = 30;       // steps a body blinks after a hit (0.5 s): a look only
const PUSH = 15;        // steps of knockback (0.25 s)
/** A hit's push (fight step 2): base pixels, per pixels for each point the roll beat the AC, the damage, crit more on a critical, most
 *  at most; the foe's moves.weight divides it. Left out of the input, these. */
export const SHOVE = Object.freeze({ base: 4, per: 2, crit: 20, most: 60 });
/** Pixels from the wall behind a body within which it has its back to the wall (fight step 2). */
export const CORNER = 20;

const ticks = (s) => Math.max(1, Math.round(s * 60));
// Math.sqrt is exactly rounded in every browser (hypot is not), so the desktop and the handheld agree to the last bit
const len = (x, y) => Math.sqrt(x * x + y * y);
const dist = (a, b) => len(a.x - b.x, a.y - b.y);

function num(v, what, min) {
  if (!Number.isFinite(v) || v < min) throw new Error('bad ' + what + ': ' + JSON.stringify(v));
  return v;
}

function spot(p, room, what) {
  if (!Array.isArray(p) || p.length !== 2) throw new Error('bad ' + what + ': ' + JSON.stringify(p));
  const [x, y] = p;
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < room.wall || x > room.w - room.wall || y < room.wall || y > room.h - room.wall) {
    throw new Error('bad ' + what + ': ' + JSON.stringify(p));
  }
  return { x, y };
}

function clamp(b, room, o) {
  b.x = Math.min(room.w - room.wall, Math.max(room.wall, b.x));
  b.y = Math.min(room.h - room.wall, Math.max(room.wall, b.y));
  // never further from the other than a screen (room.view), so the camera keeps both in sight (fight step 2)
  if (o && room.view) { const far = room.view - 28; b.x = Math.max(o.x - far, Math.min(o.x + far, b.x)); }
}

function faceOf(dx, dy) {
  if (dx !== 0) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
}

/**
 * A new arena.
 * @param {{room: {w: number, h: number, wall: number, hero: number[], foe: number[]},
 *   hero: {hp: number, maxHp: number, ac: number, attack: number, damage: string, moves: {speed: number, reach: number, swing: number, round: number, strike?: number, overreach?: number}},
 *   foe: {hp: number, ac: number, attacks: Array<{bonus: number, damage: string}>, moves: {speed: number, reach: number, enter: number, tell: number, recover: number, round: number, bold: number, chase?: boolean, overreach?: number}},
 *   dice: {int: Function, roll: Function, next: Function}, boss?: boolean, flee?: number, space?: number, hold?: number, settle?: number,
 *   dodge?: {px: number, time: number, wait?: number}}} o
 *   dodge: the roll (addendum F): pixels moved over seconds, then seconds before the next roll (left out, 0); left out, Y does nothing.
 *   space: the least distance between the two bodies' centres, in pixels (addendum B); left out, BODY.
 *   hold: the steps a roll holds the fight still, a whole number, at least HOLD (addendum D); left out, HOLD.
 *   settle: the steps after a hit in which the fight moves but nobody starts an attack; left out, 0.
 *   diceHold: {first, next} steps a hit's hold is longer than a miss's, for its first damage die and each more (fight redesign step 1,
 *     answer 4 of 15 Dec: the damage dice show before the blow lands); left out, none.
 *   hitstop: {base, per, most, crit} the hit-stop after a hit lands (fight redesign step 1, after Capcom's D&D arcade games): base
 *     steps plus per steps a point of damage, at most most; a critical's crit; nothing moves and no timer runs; left out, none.
 */
export function newArena(o) {
  const room = o && o.room;
  if (!room) throw new Error('bad arena room: ' + JSON.stringify(room));
  for (const k of ['w', 'h', 'wall']) num(room[k], 'arena room ' + k, 1);
  const H = o.hero, F = o.foe;
  if (!H || !H.moves) throw new Error('bad hero: ' + JSON.stringify(H));
  if (!F || !F.moves) throw new Error('bad foe: ' + JSON.stringify(F));
  num(H.hp, 'hero hp', 1); num(H.maxHp, 'hero maxHp', 1); num(H.ac, 'hero ac', 0); num(H.attack, 'hero attack', -99);
  if (typeof H.damage !== 'string') throw new Error('bad hero damage: ' + JSON.stringify(H.damage));
  for (const k of ['speed', 'reach', 'swing', 'round']) num(H.moves[k], 'hero moves ' + k, Number.MIN_VALUE);
  if (H.moves.strike !== undefined && !(H.moves.strike > 0 && H.moves.strike <= 1)) throw new Error('bad hero moves strike: ' + JSON.stringify(H.moves.strike));
  // overreach: pixels his swing reaches beyond the reach (the lunge the screen draws; engine audit C2, 13 Dec); left out, 0
  if (H.moves.overreach !== undefined) num(H.moves.overreach, 'hero moves overreach', 0);
  // recover (fight step 2): seconds he recovers after his swing, open to the foe (it strikes him with advantage); left out, 0
  if (H.moves.recover !== undefined) num(H.moves.recover, 'hero moves recover', 0);
  if (room.view !== undefined) num(room.view, 'arena room view', 40);
  num(F.hp, 'foe hp', 1); num(F.ac, 'foe ac', 0);
  const atk = F.attacks && F.attacks[0];
  if (!atk || !Number.isFinite(atk.bonus) || typeof atk.damage !== 'string') throw new Error('bad foe attack: ' + JSON.stringify(atk));
  num(F.moves.speed, 'foe moves speed', 0);
  for (const k of ['reach', 'enter', 'tell', 'recover', 'round', 'bold']) num(F.moves[k], 'foe moves ' + k, Number.MIN_VALUE);
  // addendum F: chase, whether it keeps coming during its tell (left out, false); overreach, pixels its strike reaches beyond the reach
  if (F.moves.chase !== undefined && typeof F.moves.chase !== 'boolean') throw new Error('bad foe moves chase: ' + JSON.stringify(F.moves.chase));
  if (F.moves.overreach !== undefined) num(F.moves.overreach, 'foe moves overreach', 0);
  // fight step 2: style 'press' (left out) or 'bait'; a bait foe's stance (pixels it hovers at, left out its reach x 1.5) and feint
  // (the chance a dart in is only a feint, 0 to 1, left out 0); weight (left out 1) divides the push of a hit on it
  const style = F.moves.style === undefined ? 'press' : F.moves.style;
  if (style !== 'press' && style !== 'bait') throw new Error('bad foe moves style: ' + JSON.stringify(F.moves.style));
  if (F.moves.stance !== undefined) num(F.moves.stance, 'foe moves stance', 1);
  if (F.moves.feint !== undefined && !(F.moves.feint >= 0 && F.moves.feint <= 1)) throw new Error('bad foe moves feint: ' + JSON.stringify(F.moves.feint));
  if (F.moves.weight !== undefined) num(F.moves.weight, 'foe moves weight', Number.MIN_VALUE);
  const dice = o.dice;
  if (!dice || typeof dice.int !== 'function' || typeof dice.roll !== 'function' || typeof dice.next !== 'function') {
    throw new Error('no dice for the arena');
  }
  const flee = o.flee === undefined ? 0.6 : o.flee;
  if (!Number.isFinite(flee) || flee < 0 || flee > 1) throw new Error('bad flee: ' + JSON.stringify(flee));
  const space = o.space === undefined ? BODY : o.space;
  if (!Number.isFinite(space) || space < BODY) throw new Error('bad space: ' + JSON.stringify(o.space));
  // settle (10 Dec, the dice tray: "while it says hit or miss, the other dice roll and then is the result"): steps after a hit
  // lands in which the fight moves (the swing ends, the knockback, Rowan walks) but nobody starts an attack; left out, 0
  // close (16 Dec): pixels, centre to centre, within which a strike has advantage (edge()); left out, 0: none by distance
  const close = o.close === undefined ? 0 : o.close;
  if (!Number.isFinite(close) || close < 0) throw new Error('bad close: ' + JSON.stringify(o.close));
  const settle = o.settle === undefined ? 0 : o.settle;
  if (!Number.isInteger(settle) || settle < 0) throw new Error('bad settle: ' + JSON.stringify(o.settle));
  // the hold (addendum D): a whole number of steps, at least HOLD; left out, HOLD
  const hold = o.hold === undefined ? HOLD : o.hold;
  if (!Number.isInteger(hold) || hold < HOLD) throw new Error('bad hold: ' + JSON.stringify(o.hold));
  // the damage dice's hold and the hit-stop (fight redesign step 1): whole steps, 0 or more; a look of time only, both sides frozen
  const whole = (v, what) => { if (!Number.isFinite(v) || v < 0) throw new Error('bad ' + what + ': ' + JSON.stringify(v)); return v; };
  let diceHold = null, hitstop = null;
  if (o.diceHold !== undefined) diceHold = { first: Math.round(whole(o.diceHold && o.diceHold.first, 'diceHold first')), next: Math.round(whole(o.diceHold.next, 'diceHold next')) };
  if (o.hitstop !== undefined) {
    const S = o.hitstop || {};
    hitstop = { base: Math.round(whole(S.base, 'hitstop base')), per: whole(S.per, 'hitstop per'), most: Math.round(whole(S.most, 'hitstop most')), crit: Math.round(whole(S.crit, 'hitstop crit')) };
  }
  // the push (fight step 2): {base, per, crit, most}, each 0 or more; left out, SHOVE
  let push = SHOVE;
  if (o.push !== undefined) { push = {}; for (const k of ['base', 'per', 'crit', 'most']) push[k] = num(o.push && o.push[k], 'push ' + k, 0); }
  // the hop back (fight step 2; addendum F's dodge roll before): {px, time} more than 0, wait 0 or more; kept as pixels and steps
  let dodge = null;
  if (o.dodge !== undefined) {
    if (!o.dodge || typeof o.dodge !== 'object') throw new Error('bad dodge: ' + JSON.stringify(o.dodge));
    const wait = o.dodge.wait === undefined ? 0 : num(o.dodge.wait, 'dodge wait', 0);
    dodge = { px: num(o.dodge.px, 'dodge px', Number.MIN_VALUE), n: ticks(num(o.dodge.time, 'dodge time', Number.MIN_VALUE)), wait: Math.round(wait * 60) };
  }
  const hp = spot(room.hero, room, 'arena room hero'), fp = spot(room.foe, room, 'arena room foe');
  // shared reach: both sides use the longer reach, so whenever Rowan can hit the foe, the foe can hit him (no hit-and-step-back)
  const reach = Math.max(H.moves.reach, F.moves.reach);
  const hero = {
    x: hp.x, y: hp.y, face: 'down', state: 'free', hp: H.hp, maxHp: H.maxHp, ac: H.ac, attack: H.attack, damage: H.damage,
    damageType: H.damageType || null, magical: !!H.magical,   // his weapon's damage type, magic or not (engine audit C3)
    moves: { ...H.moves, reach, strike: H.moves.strike === undefined ? 1 : H.moves.strike, overreach: H.moves.overreach || 0, recover: H.moves.recover || 0 }, strikeAt: 0, round: 0, left: 0, aim: false, blink: 0, push: null, roll: null, rollWait: 0
  };
  hero.face = faceOf(Math.abs(fp.x - hp.x) >= Math.abs(fp.y - hp.y) ? Math.sign(fp.x - hp.x) : 0, Math.sign(fp.y - hp.y));
  const foe = {
    x: fp.x, y: fp.y, state: 'enter', hp: F.hp, maxHp: F.hp, ac: F.ac, attack: { bonus: atk.bonus, damage: atk.damage },
    immune: F.immune || [], resist: F.resist || [], vulnerable: F.vulnerable || [],   // its SRD damage traits (engine audit C3)
    // the attacks of one turn (engine audit C4: core/battle-rules.js turnAttacks, from arenaInput); left out, its first attack once
    turn: Array.isArray(F.turn) && F.turn.length > 0 ? F.turn.map((x) => ({ name: x.name, bonus: x.bonus, damage: x.damage, type: x.type })) : [{ bonus: atk.bonus, damage: atk.damage }],
    moves: { ...F.moves, reach, chase: !!F.moves.chase, overreach: F.moves.overreach || 0, style, stance: F.moves.stance || Math.round(reach * 1.5), feint: F.moves.feint || 0, weight: F.moves.weight || 1 },
    round: 0, left: ticks(F.moves.enter), bold: false, blink: 0, push: null, wait: 0, feinting: false
  };
  return { room: { ...room }, hero, foe, dice, boss: !!o.boss, flee, space, holdLen: hold, settleLen: settle, close, settle: 0, diceHold, hitstop, stop: 0, holdNow: 0, dodge, shove: push, steps: 0, hold: 0, quiet: 0, pending: null, next: [], over: null };
}

/** Whether the B menu may open now: not during a foe's tell, a hold, Rowan's swing or drink, or after the end. */
export function canPause(a) {
  return a.over === null && a.hold === 0 && a.stop === 0 && a.settle === 0 && a.foe.state !== 'tell' && a.hero.state === 'free';
}

/** Whether a body has its back to the wall: the wall behind it, away from the other, within CORNER pixels (fight step 2). */
export function cornered(a, b) {
  const o = b === a.hero ? a.foe : a.hero, R = a.room;
  return b.x < o.x ? b.x < R.wall + CORNER : b.x > o.x ? b.x > R.w - R.wall - CORNER : false;
}

/**
 * What gives a strike landing now advantage or disadvantage (fight step 2, the author's 15 Dec rules): {adv, dis}, each a reason
 * word or absent; both, they cancel (the SRD). Rowan striking: the foe recovering, winding up (its "!") or cornered, advantage; on guard (a bait foe
 * hovering or backing off), disadvantage. The foe striking: Rowan recovering or cornered, advantage; hopping back, or only within
 * the lunge beyond the reach, disadvantage.
 */
/** A chasing foe's step-in, folded into its blow (frame review, 15 Dec): the walk its tell would have taken, in px. */
const stepIn = (f) => (f.moves.chase ? f.moves.speed * STEP * ticks(f.moves.tell) : 0);

export function edge(a, by) {
  const h = a.hero, f = a.foe, out = {}, d = dist(f, h);
  // by distance (the author, 16 Dec: "standing closer is a more likely chance of hitting (advantage) than away (disadvantage)"; the
  // wind-up and the recovery no longer give it: advantage came too easily): closer than arena.close, advantage, for either side;
  // farther, one d20 (the foe's strike from the tip of its lunge still has disadvantage; Rowan's not: it halved the bosses' wins)
  const close = a.close > 0 && d <= a.close;
  if (by === 'hero') {
    if (close) out.adv = 'close'; else if (cornered(a, f)) out.adv = 'cornered';
    // moves.advance 'guard' (fight step 2, the Gate Warden): it comes on behind its weapon, so its approach is guarded too
    if (f.state === 'hover' || f.state === 'out' || f.state === 'guard' || (f.state === 'approach' && f.moves.advance === 'guard')) out.dis = 'guard';
  } else {
    if (close) out.adv = 'close'; else if (cornered(a, h)) out.adv = 'cornered';
    // moves.tracks (fight step 2, the Gate Warden): its long blade follows a hop that stays in its reach, so no disadvantage
    if (h.state === 'roll' && !f.moves.tracks) out.dis = 'hopping'; else if (d > f.moves.reach + stepIn(f)) out.dis = 'tip';
  }
  return out;
}

function roll(a, by, ev, attack) {
  const h = a.hero, f = a.foe;
  const atk = attack || f.attack;
  const E = edge(a, by), mode = E.adv && !E.dis ? 'adv' : E.dis && !E.adv ? 'dis' : null;
  const r = by === 'hero' ? strike({ bonus: h.attack, damage: h.damage, type: h.damageType, magical: h.magical }, f, a.dice, mode) : strike(atk, h, a.dice, mode);
  a.pending = { by, hit: r.hit, crit: r.crit, dmg: r.dmg, over: r.d20 + (by === 'hero' ? h.attack : atk.bonus) - (by === 'hero' ? f.ac : h.ac) };
  // a hit holds on while its damage dice drop into the tray (answer 4, 15 Dec: the dice show before the blow lands)
  const D = a.diceHold, n = Math.max(1, (r.faces || []).length);
  a.hold = a.holdLen + (r.hit && D ? D.first + (n - 1) * D.next : 0);
  a.holdNow = a.hold;
  a.quiet = 0;
  const e = { kind: 'roll', by, d20: r.d20, hit: r.hit, crit: r.crit, dmg: r.dmg, faces: r.faces, plus: r.plus };
  if (mode) { e.edge = mode; e.d20s = r.d20s; e.why = mode === 'adv' ? E.adv : E.dis; }
  if (by === 'foe' && atk.name) e.attack = atk.name;
  ev.push(e);
}

function land(a, ev) {
  const p = a.pending;
  a.pending = null;
  const from = p.by === 'hero' ? a.hero : a.foe, to = p.by === 'hero' ? a.foe : a.hero;
  if (p.hit) {
    to.hp = Math.max(0, to.hp - p.dmg);
    to.blink = BLINK;
    // the push (fight step 2): straight back along the room, by the roll's size, divided by the foe's weight
    const S = a.shove, px = Math.min(S.most, S.base + S.per * Math.max(0, p.over) + p.dmg + (p.crit ? S.crit : 0)) / (to === a.foe ? a.foe.moves.weight : 1);
    to.push = { dx: Math.sign(to.x - from.x) || (to === a.foe ? 1 : -1), dy: 0, px: px / PUSH, left: PUSH };
    ev.push({ kind: 'hurt', who: p.by === 'hero' ? 'foe' : 'hero', dmg: p.dmg, crit: p.crit, hp: to.hp, push: Math.round(px) });
  }
  if (a.foe.hp === 0) { a.foe.state = 'dead'; a.over = 'won'; }
  else if (a.hero.hp === 0) a.over = 'lost';
  if (a.over) ev.push({ kind: 'over', result: a.over });
}

/** The hop back (fight step 2): straight away from the foe along the room; his next strike waits a whole round. */
function hop(a, ev) {
  const h = a.hero, f = a.foe;
  h.state = 'roll'; h.left = a.dodge.n; h.roll = { dx: Math.sign(h.x - f.x) || (h.face === 'right' ? -1 : 1), dy: 0 };
  h.round = Math.max(h.round, ticks(h.moves.round));
  ev.push({ kind: 'dodge' });
}

function heroStep(a, keys, ev) {
  const h = a.hero, f = a.foe;
  if (h.round > 0) h.round--;
  if (h.rollWait > 0) h.rollWait--;
  if (h.state === 'swing') {
    --h.left;
    if (h.left === 0) { if (h.moves.recover > 0) { h.state = 'recover'; h.left = ticks(h.moves.recover); } else h.state = 'free'; }
    // addendum F: decided as the swing lands: the foe within reach now, it rolls; else a miss with no die. moves.strike (10/12
    // review, "freeze before it's clear if the hit will land"): the part of the swing where it lands, left out 1 (its end); before
    // the end, the roll's hold falls mid-swing and the rest of the swing plays after it
    // engine audit C2 (the author, 13 Dec: "We don't want to reward people hitting A all the time"): his swing reaches his overreach
    // too, the lunge the screen draws, as the foe's strike reaches its own; a swing started as the foe strikes can land
    if (h.left === h.strikeAt) {
      if (f.state !== 'dead' && dist(h, f) <= h.moves.reach + h.moves.overreach) roll(a, 'hero', ev);
      else ev.push({ kind: 'miss', by: 'hero' });
    }
    return;
  }
  if (h.state === 'still') {
    if (--h.left === 0) h.state = 'free';
    return;
  }
  // his recovery after a swing (fight step 2): he stands open; Y hops him out of it
  if (h.state === 'recover') {
    if (keys.y && a.dodge) { hop(a, ev); return; }
    if (--h.left === 0) h.state = 'free';
    return;
  }
  if (h.state === 'roll') {
    // the dodge roll (addendum F): an even slide over its steps; walls and the foe's body stop it, as they stop a step
    const v = a.dodge.px / a.dodge.n, ox = h.x, oy = h.y;
    h.x += h.roll.dx * v; h.y += h.roll.dy * v;
    clamp(h, a.room, a.foe);
    if (dist(h, f) < a.space && dist(h, f) < len(ox - f.x, oy - f.y)) { h.x = ox; h.y = oy; }
    if (--h.left === 0) { h.state = 'free'; h.roll = null; h.rollWait = a.dodge.wait; }
    return;
  }
  if (keys.run && f.state !== 'tell') {
    if (a.boss) { ev.push({ kind: 'no_run' }); return; }
    if (a.dice.next() < a.flee) { a.over = 'fled'; ev.push({ kind: 'over', result: 'fled' }); return; }
    ev.push({ kind: 'run_fail' });
    h.state = 'still'; h.left = ticks(h.moves.round);
    return;
  }
  // a drink (and a run, above) before Y (engine audit C7): a draught chosen with Y pressed is drunk, not used up with its heal lost
  if (keys.drink !== undefined && keys.drink !== null && f.state !== 'tell') {
    if (!Number.isInteger(keys.drink) || keys.drink < 0) throw new Error('bad drink: ' + JSON.stringify(keys.drink));
    const healed = Math.max(0, Math.min(keys.drink, h.maxHp - h.hp));
    h.hp += healed;
    h.state = 'still'; h.left = ticks(h.moves.round);
    ev.push({ kind: 'drink', heal: healed, hp: h.hp });
    return;
  }
  if (keys.y && a.dodge && h.rollWait === 0) { hop(a, ev); return; }
  if (keys.a && h.round === 0) {
    h.aim = f.state !== 'dead' && dist(h, f) <= h.moves.reach + h.moves.overreach;
    h.state = 'swing'; h.left = ticks(h.moves.swing); h.round = ticks(h.moves.round);
    h.strikeAt = Math.min(h.left - 1, h.left - Math.round(h.left * h.moves.strike));
    ev.push({ kind: h.aim ? 'swing' : 'short' });
    return;
  }
  const dx = keys.dx || 0, dy = keys.dy || 0;
  if (dx === 0 && dy === 0) return;
  const n = len(dx, dy), v = h.moves.speed * STEP;
  const ox = h.x, oy = h.y;
  h.x += dx / n * v; h.y += dy / n * v;
  clamp(h, a.room, a.foe);
  if (dist(h, f) < a.space && dist(h, f) < len(ox - f.x, oy - f.y)) { h.x = ox; h.y = oy; }
  h.face = faceOf(dx, dy);
}

function foeStep(a, ev) {
  const h = a.hero, f = a.foe, M = f.moves, d = dist(f, h);
  const walk = (dir, v) => { if (v <= 0) return; const ox = f.x, oy = f.y; f.x += (h.x - f.x) / (d || 1) * v * dir; f.y += (h.y - f.y) / (d || 1) * v * dir; clamp(f, a.room, h);
    if (dir > 0 && dist(f, h) < a.space) { f.x = ox; f.y = oy; } };
  if (f.round > 0) f.round--;
  if (f.state === 'enter') { if (--f.left === 0) { f.state = M.style === 'bait' ? 'hover' : 'approach'; f.wait = ticks(0.6 + a.dice.next()); } return; }
  const tellNow = () => { f.state = 'tell'; f.left = ticks(M.tell); f.round = ticks(M.round); ev.push({ kind: 'tell', bold: f.bold }); };
  if (f.state === 'hover') {
    // a bait foe on guard (fight step 2): it keeps its stance, swaying, and darts in when Rowan is open, not ready, or it is time
    const want = M.stance + Math.sin(a.steps * 0.035) * 6, v = M.speed * 0.6 * STEP;
    if (d < want - 3) walk(-1, v); else if (d > want + 3) walk(1, Math.min(v, d - a.space));
    if (f.wait > 0) f.wait--;
    const open = h.state === 'recover' || h.state === 'roll' || h.state === 'still' || h.round > ticks(0.35);
    if (f.round === 0 && (open || f.wait === 0 || f.bold)) { f.state = 'in'; f.left = ticks(1.2); f.feinting = !open && !f.bold && a.dice.next() < M.feint; }
    return;
  }
  if (f.state === 'in') {
    walk(1, Math.min(M.speed * STEP, d - a.space));
    const stop = f.feinting ? h.moves.reach + 6 : M.reach - 4;
    if (d <= stop || --f.left === 0) {
      if (f.feinting) { f.state = 'out'; f.feinting = false; ev.push({ kind: 'feint' }); } else tellNow();
    }
    return;
  }
  if (f.state === 'out') {
    const ox = f.x; walk(-1, M.speed * 0.9 * STEP);
    if (d >= M.stance || f.x === ox) { f.state = 'hover'; f.wait = ticks(0.7 + a.dice.next() * 1.2); }
    return;
  }
  if (f.state === 'approach') {
    // fight step 2: a bold foe no longer starts from twice its reach (it struck at the air from afar); boldness now sends a bait foe in
    if (d <= M.reach && f.round === 0) { tellNow(); return; }
    if (d > M.reach * 0.75) walk(1, Math.min(M.speed * STEP, d - a.space));
    return;
  }
  if (f.state === 'tell') {
    // addendum F: a foe that chases keeps coming at its own speed during its tell, never inside `space`
    // frame review (15 Dec): its feet planted while it winds up (it glided in its raised pose); a chasing foe's step-in is in its blow
    // instead: it reaches as far as the walk over its tell would have taken it (addendum F's reason kept: a hop back is no sure escape)
    if (--f.left === 0) {
      // the strike: the body stays where it is; the screen draws the lunge (addendum B). Addendum F: decided now, as it lands:
      // Rowan within reach and its overreach, it rolls; else a miss with no die. Either way the foe recovers, where it stands
      // (fight step 2: it no longer walks back while it recovers; a bait foe backs off after)
      f.state = 'recover'; f.left = ticks(M.recover); f.bold = false;
      // engine audit C4: its whole turn (a multiattack): the first rolls now, each other right after the hold before it (step)
      if (dist(f, h) <= M.reach + M.overreach + stepIn(f)) { a.next = f.turn.slice(1); roll(a, 'foe', ev, f.turn[0]); }
      else ev.push({ kind: 'miss', by: 'foe' });
    }
    return;
  }
  if (f.state === 'recover') {
    // fight step 2 (the author, 15 Dec: poses as the signs, for every foe): a pressing foe then stands on guard for moves.guard s,
    // where it is, before it comes again: spent (open), guard (closed), its wind-up (open), its strike
    if (--f.left === 0) {
      if (M.style === 'bait') f.state = 'out';
      else if (M.guard > 0) { f.state = 'guard'; f.left = ticks(M.guard); } else f.state = 'approach';
    }
    return;
  }
  if (f.state === 'guard') { if (--f.left === 0) f.state = 'approach'; }
}

/** The foe's next attack of the same turn (engine audit C4): its own roll and hold, the dice tray showing each; else none left. */
function nextOfTurn(a, ev) {
  if (a.over === null && a.next.length > 0) roll(a, 'foe', ev, a.next.shift());
  else a.next = [];
}

function drift(b, room, o) {
  if (b.blink > 0) b.blink--;
  if (b.push) {
    b.x += b.push.dx * b.push.px; b.y += b.push.dy * b.push.px;
    clamp(b, room, o);
    if (--b.push.left === 0) b.push = null;
  }
}

/**
 * Advance the arena by one step (1/60 s).
 * @param {object} a an arena from newArena
 * @param {{dx?: number, dy?: number, a?: boolean, y?: boolean, drink?: number, run?: boolean}} [keys] dx, dy: -1, 0 or 1; a: A pressed
 *   this step; y: Y pressed this step (the dodge roll, addendum F);
 *   drink: the heal of a draught taken from the B menu; run: Run picked in the B menu
 * @returns {Array<object>} what happened in this step
 */
export function step(a, keys) {
  keys = keys || {};
  for (const k of ['dx', 'dy']) {
    if (keys[k] !== undefined && keys[k] !== -1 && keys[k] !== 0 && keys[k] !== 1) throw new Error('bad keys ' + k + ': ' + JSON.stringify(keys[k]));
  }
  if (a.over !== null) return [];
  const ev = [];
  a.steps++;
  // the hit-stop (fight redesign step 1, after Capcom's D&D arcade games: both fighters freeze for a moment on contact): nothing moves
  // and no timer runs; a multiattack's next roll waits for its end
  if (a.stop > 0) {
    if (--a.stop === 0) nextOfTurn(a, ev);
    return ev;
  }
  if (a.hold > 0) {
    if (--a.hold === 0) {
      const p = a.pending;
      if (p.hit) a.settle = a.settleLen;
      land(a, ev);
      const S = a.hitstop;
      if (p.hit && S && a.over === null) a.stop = p.crit ? S.crit : Math.min(S.most, S.base + Math.round(S.per * p.dmg));
      if (a.stop === 0) nextOfTurn(a, ev);
    }
    return ev;
  }
  // settling after a hit: Rowan may walk and his swing ends, but he starts nothing (no A, Y, drink or run); the foe waits
  const settling = a.settle > 0;
  if (settling) a.settle--;
  // the foe waits while a hit settles, and so does Rowan's round (fight step 2, 15 Dec: his round ran on while the foe's wind-up was
  // paused, so he struck the same wind-up again and again and the Gate Warden never swung)
  const heldRound = a.hero.round;
  heroStep(a, settling ? { dx: keys.dx, dy: keys.dy } : keys, ev);
  if (settling) a.hero.round = Math.max(a.hero.round, heldRound);
  if (a.hold === 0 && a.over === null && !settling) foeStep(a, ev);
  drift(a.hero, a.room, a.foe);
  drift(a.foe, a.room, a.hero);
  a.quiet++;
  if (!a.foe.bold && a.foe.state !== 'dead' && a.quiet >= ticks(a.foe.moves.bold)) { a.foe.bold = true; ev.push({ kind: 'bold' }); }
  return ev;
}
