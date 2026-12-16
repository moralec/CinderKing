// core/arena-input.js — the newArena input for a fight, from the game's data (design action-battle, piece 5). Pure: no screen, no
// engine. Moved out of systems/arena.js (engine audit C1, 13 Dec) so the balance simulator (tools/arena/sim.mjs) runs the same
// input the game builds without importing the screen.
import { HOLD, canPause } from './arena.js';
import { knobs, foeMoves, heroMoves } from './arena-stats.js';
import { turnAttacks } from './battle-rules.js';

/**
 * The newArena input for a fight, from the game's data (design action-battle, piece 5). Pure.
 * spec: {foeId, foe (the SRD monster), hero: {hp, maxHp, ac, attack, damage}, dice, boss, backdrop}.
 * Rowan takes battle.json arena.round; the foe's moves are moves.default with moves[foeId] over it, field by field, without
 * `frames` and `lunge`; the picture is arenas.bosses[foeId], else arenas[backdrop], else arenas.default.
 * Addendum C: the foe's lunge shape {arc, lift} (moves lunge, each 0 when left out) and Rowan's frames (arena.hero.frames, else
 * null) go to the drawing, not to the rules.
 * The foe's pace (addendum B): its own moves round when set; else arena.round x Rowan's feet / the foe's fastest SRD speed, when
 * both are known (Rowan's feet: spec.hero.feet, else arena.hero.feet); else arena.round. arena.space goes to the rules, and
 * arena.hold (addendum D, seconds) as steps, never fewer than HOLD.
 * @returns {{input: object, picture: string, frames: object|null, lunge: {arc: number, lift: number}, heroFrames: object|null}}
 */
export function arenaInput(content, spec, hero) {
  const A = content.battle.arena, M = content.battle.moves || {}, AR = content.backdrops.arenas;
  if (!A || !AR || !AR.default) {
    throw new Error('no arena data: battle.json arena, backdrops.json arenas.default');
  }
  // addendum G: the numbers from the D&D stats (core/arena-stats.js, knobs battle.json arena.from_stats); a number written in
  // battle.json (moves.default, moves.<foe>, arena.hero, arena.dodge) wins over the rule
  const K = knobs(A.from_stats);
  const { frames, lunge, ...set } = { ...(M.default || {}), ...(M[spec.foeId] || {}) };
  const moves = { ...(spec.foe && spec.foe.abilities ? foeMoves(spec.foe, K) : {}), ...set };
  const { frames: heroFrames0, ...heroSet } = A.hero;
  // Rowan's frames by the kind of weapon he wears (the author, 10 Dec: "just broad categories"): arena.hero.frames.weapons names a
  // weapon's kind (a magic one by its base), frames.kinds that kind's sheet (the same frames and size); else the frames' own sheet
  const wid = hero && hero.worn && hero.worn.weapon, HF0 = heroFrames0 || {}, W8 = HF0.weapons || {};
  const kind = wid ? (W8[wid] || (content.items && content.items[wid] && W8[content.items[wid].base])) : null;
  const heroFrames = kind && HF0.kinds && HF0.kinds[kind] ? { ...heroFrames0, sheet: HF0.kinds[kind] } : heroFrames0;
  const feet = (spec.hero && spec.hero.feet) || A.hero.feet || (content.game && content.game.start && content.game.start.hero && content.game.start.hero.speed);
  const mine = hero && hero.stats && feet ? heroMoves(hero, content.items || {}, feet, K) : null;
  const sp = spec.foe && spec.foe.speed ? Math.max(0, ...Object.values(spec.foe.speed).filter((v) => Number.isFinite(v))) : 0;
  const round = moves.round !== undefined ? moves.round : feet && sp > 0 ? A.round * feet / sp : A.round;
  // Rowan's overreach (engine audit C2, 13 Dec): battle.json arena.hero.overreach when written (heroSet), else the lunge the screen
  // draws (layouts.json arena.lunge, room pixels), so his swing lands where it is seen to land
  const LA = content.layouts && content.layouts.arena;
  const overreach = LA && Number.isFinite(LA.lunge) ? LA.lunge : undefined;
  const own = (k) => k && k !== 'bosses' && k !== 'note' && AR[k] ? AR[k] : null;
  const picture = (AR.bosses && AR.bosses[spec.foeId]) || own(spec.backdrop) || AR.default;
  const input = {
    room: { ...A.room },
    hero: { ...spec.hero, moves: { ...(mine ? { speed: mine.speed, reach: mine.reach } : {}), ...(overreach !== undefined ? { overreach } : {}), ...heroSet, round: A.round } },
    foe: { hp: spec.foe.hp, ac: spec.foe.ac, attacks: spec.foe.attacks, immune: spec.foe.immune, resist: spec.foe.resist, vulnerable: spec.foe.vulnerable, turn: turnAttacks(spec.foe, rangedIn(content)), moves: { ...moves, round } },
    dice: spec.dice,
    boss: !!spec.boss,
  };
  if (A.flee !== undefined) input.flee = A.flee;
  if (A.space !== undefined) input.space = A.space;
  // the roll's hold (addendum D): battle.json arena.hold, seconds, as steps; never shorter than the rules' own HOLD
  if (A.hold !== undefined) input.hold = Math.max(HOLD, Math.round(A.hold * 60));
  // the settle after a hit (battle.json arena.settle, seconds; the dice tray's damage dice roll in it): as steps
  if (A.settle !== undefined) input.settle = Math.round(A.settle * 60);
  // close (16 Dec): battle.json arena.close, pixels centre to centre within which a strike has advantage (core/arena.js edge)
  if (A.close !== undefined) input.close = A.close;
  // fight redesign step 1 (15 Dec): a hit's longer hold for its damage dice (battle.json arena.dice_hold {first, next}, seconds) and
  // the hit-stop (arena.hitstop {base, per (a point of damage), most, crit}, seconds), as steps
  const st = (s) => Math.max(1, Math.round(s * 60));
  if (A.dice_hold !== undefined) input.diceHold = { first: st(A.dice_hold.first), next: st(A.dice_hold.next) };
  if (A.hitstop !== undefined) input.hitstop = { base: st(A.hitstop.base), per: A.hitstop.per * 60, most: st(A.hitstop.most), crit: st(A.hitstop.crit) };
  // the dodge roll (addendum F): battle.json arena.dodge {px, time, wait}; left out, Y does nothing
  if (A.dodge !== undefined) input.dodge = { ...A.dodge };
  else if (mine) input.dodge = { ...mine.dodge };
  const shape = { arc: (lunge && lunge.arc) || 0, lift: (lunge && lunge.lift) || 0 };
  if (frames) checkFrames(spec.foeId, frames);
  // heroKind (fight redesign step 1): the kind of weapon he swings, for its trail (layouts.json arena.trails.kinds); 'blade' when
  // the weapon names no kind (the default sheet's sword, dagger, spear ...)
  return { input, picture: picture.picture, frames: frames || null, lunge: shape, heroFrames: heroFrames || null, heroKind: (kind && HF0.kinds && HF0.kinds[kind]) ? kind : 'blade' };
}

/** Whether an attack's name is a ranged weapon of the game's items (a bow): its SRD category says ranged (engine audit C4). */
export function rangedIn(content) {
  const items = (content && content.items) || {};
  return (name) => {
    const it = items[String(name || '').toLowerCase().replace(/\s+/g, '-')];
    return !!(it && /ranged/.test(it.category || ''));
  };
}

/** Steps a press of A or Y is kept while a step could use it (engine audit C7): about 0.3 s. */
export const LATCH = 18;

/**
 * Presses kept, not thrown away (engine audit C7, 13 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"). Pure; the fight
 * (systems/arena.js) and the balance simulator (tools/arena/sim.mjs) step through it. A and Y are kept until a step uses them (a
 * swing, a dodge); the steps of a roll's hold and of the settle after a hit, which take neither, do not count, and any other step
 * counts towards LATCH, after which the press is gone. B pressed when no pause is allowed is kept until one is (menu()).
 */
export function makeLatch(life = LATCH) {
  const S = { a: 0, y: 0, b: false };
  return {
    /** A press: 'a', 'y' or 'b'. */
    press(k) {
      if (k === 'a' || k === 'y') S[k] = life;
      else if (k === 'b') S.b = true;
      else throw new Error('bad press: ' + JSON.stringify(k));
    },
    /** Everything dropped (the B menu opening, a fight starting). */
    clear() { S.a = 0; S.y = 0; S.b = false; },
    /** One step: base keys (arrows, a drink, a run) with the kept A and Y; returns the step's events. */
    step(a, stepFn, base) {
      const frozen = a.hold > 0 || a.settle > 0 || a.stop > 0;   // the hit-stop too (fight redesign step 1)
      const k = { ...(base || {}) };
      if (S.a > 0) k.a = true;
      if (S.y > 0) k.y = true;
      const ev = stepFn(a, k);
      if (ev.some((e) => e.kind === 'swing' || e.kind === 'short')) S.a = 0; else if (!frozen && S.a > 0) S.a--;
      if (ev.some((e) => e.kind === 'dodge')) S.y = 0; else if (!frozen && S.y > 0) S.y--;
      if (a.over) this.clear();
      return ev;
    },
    /** Whether a kept B opens the menu now (the rules allow a pause); true once. */
    menu(a) {
      if (!S.b || a.over || !canPause(a)) return false;
      S.b = false;
      return true;
    },
  };
}

/**
 * A foe's frames (battle.json moves.<foe>.frames), checked once when the fight is built (engine audit C8), so a bad one fails at
 * open(), inside its safety net, and not in the middle of the fight: sheet, size [w, h], and the lists the fight draws from: walk,
 * tell and hurt (strike and recoil when given), each a non-empty list of frame numbers; faces 'left' or 'right' when given.
 */
export function checkFrames(foeId, F) {
  const bad = (what) => { throw new Error('foe "' + foeId + '" frames: ' + what); };
  if (typeof F !== 'object' || Array.isArray(F)) bad('not an object');
  if (typeof F.sheet !== 'string' || !F.sheet) bad('no sheet');
  if (!Array.isArray(F.size) || F.size.length !== 2 || !F.size.every((n) => Number.isInteger(n) && n > 0)) bad('bad size ' + JSON.stringify(F.size));
  const list = (k, need) => {
    const v = F[k];
    if (v === undefined && !need) return;
    if (!Array.isArray(v) || v.length === 0 || !v.every((n) => Number.isInteger(n) && n >= 0)) bad(k + ' must be a non-empty list of frame numbers (' + JSON.stringify(v) + ')');
  };
  for (const k of ['walk', 'tell', 'hurt']) list(k, true);
  for (const k of ['strike', 'recoil', 'guard', 'spent']) list(k, false);   // guard, spent: fight step 2's poses
  if (F.faces !== undefined && F.faces !== 'left' && F.faces !== 'right') bad('faces ' + JSON.stringify(F.faces));
  // fight step 2's sequences: seq.<moment> a non-empty list of [frame, ms]; stance among them; loop names; contact a strike's index;
  // trail its arc (pivot [x, y], from, contact, to, over, r, width, taper, base)
  if (F.seq !== undefined) {
    if (typeof F.seq !== 'object' || !F.seq.stance) bad('seq needs a stance');
    for (const [k, v] of Object.entries(F.seq)) {
      if (!Array.isArray(v) || !v.length || !v.every((st) => Array.isArray(st) && Number.isInteger(st[0]) && st[0] >= 0 && st[1] > 0)) bad('seq.' + k + ' must be a list of [frame, ms]');
    }
    for (const [k, c] of Object.entries(F.contact || {})) if (!F.seq[k] || !Number.isInteger(c) || c < 1 || c >= F.seq[k].length) bad('contact.' + k + ' ' + c);
    if (F.trail && !['from', 'contact', 'to', 'over', 'r', 'width', 'taper', 'base'].every((k) => typeof F.trail[k] === 'number')) bad('trail');
  }
}
