// Review 130 (fight redesign step 1; the author, 15 Dec: "go with your recommendations and go ahead and generate all visuals"; mock-up
// https://claude.ai/artifact/1Ho6v1vtpeCuQgmeKrDvFJ): the d20 shapes the move, the damage dice show before the blow, and the blow
// lands with a hit-stop. Rules side, no screen:
//  (a) core/blow.js blowOf(roll, need, bands) names the blow: a natural 1 'nat1', a natural 20 'crit', a miss by 4 or more 'wild', by
//      1 to 3 'near', a hit on the need or one over 'graze', else 'solid'; heavy when the damage is in the top third of what its dice
//      can make (the d20 shapes the trail, the damage the impact: answer 5, "a graze = the thin trail plus the heavy impact").
//  (b) a hit's hold is longer than a miss's by battle.json arena.dice_hold (first die, then each more), so the tray's damage dice and
//      total show before the blow lands (answer 4); the tray's beats fit inside it for one die and two.
//  (c) a hit is followed by a hit-stop (battle.json arena.hitstop): steps in which nothing moves and no timer runs, base + per point
//      of damage up to most, a critical's own (longer); a miss has none; no pause during it; the latch keeps A through it.
// Every D&D number is untouched: the same dice give the same d20s, hits and damage as before. Node, in the laid copy.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root = process.cwd();
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const imp = (p) => import(pathToFileURL(path.join(root, p)).href);
const has = fs.existsSync(path.join(root, 'core/blow.js'));
must(has, 'core/blow.js exists');
const battle = JSON.parse(fs.readFileSync(path.join(root, 'data/battle.json'), 'utf8'));
const layouts = JSON.parse(fs.readFileSync(path.join(root, 'data/layouts.json'), 'utf8'));
const BANDS = layouts.arena.blows;
must(BANDS && BANDS.near === 3 && BANDS.graze === 1, 'layouts.json arena.blows: near 3, graze 1 (' + JSON.stringify(BANDS) + ')');
if (has && BANDS) {
  const { blowOf } = await imp('core/blow.js');
  const d6 = (v) => [{ sides: 6, value: v }];
  const r = (d20, hit, crit, faces, plus) => ({ d20, hit, crit, dmg: faces.reduce((s, f) => s + f.value, 0) + plus, faces, plus });
  // needs 9+ (a wolf, AC 13, against +4)
  const cases = [
    [r(1, false, false, [], 0), 'nat1'], [r(20, true, true, [{ sides: 6, value: 5 }, { sides: 6, value: 4 }], 2), 'crit'],
    [r(5, false, false, [], 0), 'wild'], [r(6, false, false, [], 0), 'near'], [r(8, false, false, [], 0), 'near'],
    [r(9, true, false, d6(2), 2), 'graze'], [r(10, true, false, d6(2), 2), 'graze'], [r(11, true, false, d6(3), 2), 'solid'],
  ];
  for (const [e, want] of cases) { const b = blowOf(e, 9, BANDS); must(b && b.kind === want, `d20 ${e.d20} against 9+: ${want} (${JSON.stringify(b)})`); }
  must(blowOf(r(14, true, false, d6(6), 2), 9, BANDS).heavy === true, 'a 6 on 1d6+2 is heavy');
  must(blowOf(r(14, true, false, d6(5), 2), 9, BANDS).heavy === true, 'a 5 on 1d6+2 is heavy (top third: 7 of 3..8)');
  must(blowOf(r(14, true, false, d6(3), 2), 9, BANDS).heavy === false, 'a 3 on 1d6+2 is not heavy');
  const gh = blowOf(r(9, true, false, d6(6), 2), 9, BANDS);
  must(gh.kind === 'graze' && gh.heavy, 'a graze with a 6: still a graze (thin trail), and heavy (heavy impact)');
  must(blowOf({ d20: 15, hit: true, crit: false, dmg: 4, faces: [], plus: 0 }, 9, BANDS).heavy === false, 'a fixed damage (no dice) is never heavy');
}

// (b) and (c): the rules on CinderKing's data, with dice that give the d20s asked for
const A = battle.arena;
must(A.dice_hold && A.dice_hold.first > 0 && A.dice_hold.next > 0, 'battle.json arena.dice_hold {first, next} (' + JSON.stringify(A.dice_hold) + ')');
must(A.hitstop && A.hitstop.crit > A.hitstop.most && A.hitstop.base > 0, 'battle.json arena.hitstop {base, per, most, crit}, the crit longest (' + JSON.stringify(A.hitstop) + ')');
const TB = layouts.arena.tray.beats, ticks = (s) => Math.max(1, Math.round(s * 60));
if (A.dice_hold) for (const n of [1, 2]) {
  const holdHit = ticks(A.hold) + ticks(A.dice_hold.first) + (n - 1) * ticks(A.dice_hold.next);
  const total = ticks(TB.drop + (n - 1) * TB.next + TB.rest);
  must(total < holdHit, `${n} damage ${n === 1 ? 'die' : 'dice'}: the tray's total (step ${total}) shows before the blow lands (step ${holdHit})`);
}
const AR = await imp('core/arena.js'), { arenaInput, makeLatch } = await imp('core/arena-input.js'), { loadContent } = await imp('core/content.js');
const { makeRng } = await imp('core/rng.js'), { newState } = await imp('core/state.js'), { derive } = await imp('core/hero.js');
const content = await loadContent(async (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8')));
const foe = content.srd.monsters.monsters.find((m) => m.id === 'wolf');
// Rowan with a shortsword (1d6 + his Dexterity), so a hit has a damage die
const hero = newState(content.game, content.srd.rules).hero;
hero.worn = { ...(hero.worn || {}), weapon: 'shortsword' };
const d = derive(hero, content.items, content.srd.rules);
// dice: the d20s from the list (as int(20) gives 0-19), everything else from a seeded rng
const scripted = (d20s) => { const base = makeRng(3), q = [...d20s]; return { ...base, int: (n) => (n === 20 && q.length ? q.shift() - 1 : base.int(n)), roll: base.roll, next: base.next }; };
function arena(d20s) {
  const { input } = arenaInput(content, { foeId: 'wolf', foe, hero: { hp: 99, maxHp: 99, ac: d.ac, attack: d.attack, damage: d.damage }, dice: scripted(d20s) }, hero);
  const a = AR.newArena(input), h = a.hero, f = a.foe;
  f.state = 'approach'; f.left = 0; f.round = 99999; f.x = h.x + h.moves.reach - 2; f.y = h.y;
  // one d20 a swing: within arena.close a strike has advantage (two d20s, 16 Dec) and the second d20 would not be the scripted one;
  // this test pins the blow, the hold and the stop, r132 pins advantage by distance
  a.close = 0;
  return a;
}
// one swing with the given d20: the steps from its roll to the end of the hold and of the stop
function swing(d20, keys) {
  const a = arena([d20]), ev = [...AR.step(a, { a: true })];
  let n = 0;
  while (!ev.some((e) => e.kind === 'roll') && n++ < 60) ev.push(...AR.step(a, {}));
  const roll = ev.find((e) => e.kind === 'roll');
  let hold = a.hold, stop = 0, held = 0;
  const before = { x: a.foe.x, round: a.hero.round, foeRound: a.foe.round };
  const evs = [];
  for (let i = 0; i < 400 && a.hold > 0; i++) evs.push(...AR.step(a, {}));
  const after = { x: a.foe.x };
  stop = a.stop || 0;
  const frozen = { x: a.foe.x, hx: a.hero.x, round: a.hero.round, foeRound: a.foe.round, left: a.hero.left, blink: a.foe.blink };
  let still = true, pause = false;
  for (let i = 0; i < 400 && (a.stop || 0) > 0; i++) {
    const e2 = AR.step(a, keys || { dx: 1 });
    held++;
    if (e2.length) still = false;
    if (AR.canPause(a)) pause = true;
    if (a.stop > 0 && (a.foe.x !== frozen.x || a.hero.x !== frozen.hx || a.hero.round !== frozen.round || a.foe.round !== frozen.foeRound || a.foe.blink !== frozen.blink)) still = false;
  }
  return { roll, hold, stop, held, still, pause, hurt: evs.find((e) => e.kind === 'hurt'), before, after, a };
}
const miss = swing(2), hit = swing(15), crit = swing(20);
must(miss.roll && !miss.roll.hit && hit.roll && hit.roll.hit && !hit.roll.crit && crit.roll && crit.roll.crit, 'the scripted d20s give a miss, a hit and a critical');
const H0 = ticks(A.hold);
must(miss.hold === H0, `a miss holds the plain hold (${miss.hold} steps, want ${H0})`);
if (A.dice_hold && hit.roll) {
  const want1 = H0 + ticks(A.dice_hold.first) + (hit.roll.faces.length - 1) * ticks(A.dice_hold.next);
  must(hit.hold === want1, `a hit with ${hit.roll.faces.length} damage die holds ${want1} steps (${hit.hold})`);
  const want2 = H0 + ticks(A.dice_hold.first) + (crit.roll.faces.length - 1) * ticks(A.dice_hold.next);
  must(crit.roll.faces.length === 2 * hit.roll.faces.length && crit.hold === want2, `a critical's doubled dice (${crit.roll.faces.length}) hold ${want2} steps (${crit.hold})`);
}
if (A.hitstop && hit.roll) {
  const HS = A.hitstop, want = Math.min(ticks(HS.most), ticks(HS.base) + Math.round(HS.per * 60 * hit.roll.dmg));
  must(hit.stop === want, `a hit of ${hit.roll.dmg} stops ${want} steps (${hit.stop})`);
  must(crit.stop === ticks(HS.crit) && crit.stop > hit.stop, `a critical stops ${ticks(HS.crit)} steps, longer (${crit.stop})`);
}
must(miss.stop === 0, 'a miss has no hit-stop (' + miss.stop + ')');
must(hit.held === hit.stop && hit.still, 'during the hit-stop nothing moves, no timer runs and no event comes, though the arrows are held');
must(!hit.pause && !crit.pause, 'no pause (B menu) during a hit-stop');
must(hit.hurt && hit.hurt.dmg === hit.roll.dmg, 'the blow lands at the hold\'s end with the rolled damage');
// the latch keeps A through a hit-stop, as through a hold (pressing through it must not lose or gain anything)
{
  // no recovery and no round between his strikes here (both since 15 Dec, fight step 2): with them his next swing waits longer than a
  // kept press lives once the stop is over (0.3 s, the author's 13 Dec rule), so the press would rightly expire; this pins that the
  // stop itself does not use it up
  const a = arena([15, 15]), L = makeLatch();
  a.hero.moves.recover = 0; a.hero.moves.round = 0.05;
  L.step(a, AR.step, {}); L.press('a');
  let ev = [];
  for (let i = 0; i < 40 && !ev.some((e) => e.kind === 'roll'); i++) ev = L.step(a, AR.step, {});
  for (let i = 0; i < 600 && a.hold > 0; i++) L.step(a, AR.step, {});
  L.press('a');
  const left = [];
  for (let i = 0; i < 600 && (a.stop || 0) > 0; i++) left.push(L.step(a, AR.step, {}));
  must(left.length > 0 && left.every((e) => e.length === 0), 'A pressed in the hit-stop starts nothing during it');
  let swung = false;
  for (let i = 0; i < 300 && !swung; i++) swung = L.step(a, AR.step, {}).some((e) => e.kind === 'swing' || e.kind === 'short');
  must(swung, 'A pressed in the hit-stop is kept and swings when he can again');
}
console.log(ok ? 'PASS r130-blow-and-stop' : 'FAIL r130-blow-and-stop');
process.exit(ok ? 0 : 1);
