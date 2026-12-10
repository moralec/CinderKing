// step 1002 (core/battle-rules.js, core/arena.js, core/content.js, systems/arena.js: the dice tray, 10/12 review note 6, approved
// 10 Dec "This is perfect"; and note 5, the damage number that froze): node plans/v2-dice-tray/tests/step-1002.mjs   (build folder)
// 1. strike notes the damage dice: faces [{sides, value}] and plus (the fixed part), the same draws as before (several dice of one
//    string rolled one by one). 2. layouts.arena.tray: the plaque, "needs N+", the d20 at rest with its number, the word, the damage
//    dice and the total, in the roller's colour (Rowan's tray.colours.hero; a beast's tray.colours.types.beast). 3. after the fight
//    is won, the "-N" still fades (update() with the fight over). 4. the content check names a bad tray.
//    1b. arena.hero.strike (10/12 review, "freezing AFTER the hit"): Rowan's roll mid-swing, so the freeze comes before the blow;
//    settle: after a hit the fight moves on but no attack starts while the damage dice roll; the "-N" waits for their total.
import path from 'node:path'; import fs from 'node:fs'; import os from 'node:os'; import { pathToFileURL } from 'node:url';
const CARDS = process.env.CINDER_CARDS || '/home/moralec/Work/CinderKing/sprints/cards';
const GAME = process.env.CINDER_GAME || '/home/moralec/Work/CinderKing/cinderking';
const pick = (rel) => fs.existsSync('plans/' + rel) ? path.resolve('plans/' + rel) : path.join(CARDS, rel);
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-1002: ${msg}`); } };
const J = JSON.stringify;
const dog = setTimeout(() => { console.log('FAIL step-1002: no answer in 120 s'); process.exit(1); }, 120000);
let tmp = null;
try {
  const imp = (rel) => import(pathToFileURL(path.resolve(rel)).href);
  const B = await imp('core/battle-rules.js'), { makeRng } = await imp('core/rng.js');
  // 1. strike
  {
    const fake = (ints, rolls) => { const r = { calls: [] }; r.int = (k) => { r.calls.push('int(' + k + ')'); return ints.shift(); }; r.roll = (d) => { r.calls.push(d); return rolls.shift(); }; return r; };
    let r = fake([9], [4]), s = B.strike({ bonus: 5, damage: '1d8+3' }, { ac: 15 }, r);
    must(s.d20 === 10 && s.hit && s.dmg === 4 && J(r.calls) === J(['int(20)', '1d8+3']), `one die: the same calls as before (got ${J(r.calls)}, ${J(s)})`);
    must(J(s.faces) === J([{ sides: 8, value: 1 }]) && s.plus === 3, `one die: its face is the roll less the +3 (got ${J(s.faces)}, plus ${s.plus})`);
    r = fake([19], [9, 6]); s = B.strike({ bonus: 5, damage: '1d8+3' }, { ac: 40 }, r);
    must(s.crit && s.dmg === 15 && J(s.faces) === J([{ sides: 8, value: 6 }, { sides: 8, value: 6 }]) && J(r.calls) === J(['int(20)', '1d8+3', '1d8']), `a critical: two d8 faces (got ${J(s.faces)}, ${J(r.calls)})`);
    r = fake([14], [2, 5]); s = B.strike({ bonus: 5, damage: '2d6+1' }, { ac: 10 }, r);
    must(s.dmg === 8 && J(s.faces) === J([{ sides: 6, value: 2 }, { sides: 6, value: 5 }]) && J(r.calls) === J(['int(20)', '1d6', '1d6']), `2d6+1: each die rolled on its own (got ${J(s.faces)}, ${J(r.calls)})`);
    r = fake([14], []); s = B.strike({ bonus: 5, damage: '3' }, { ac: 10 }, r);
    must(s.dmg === 3 && J(s.faces) === '[]' && s.plus === 3, `a plain number: no dice, all fixed (got ${J(s)})`);
    r = fake([3], []); s = B.strike({ bonus: 0, damage: '1d6' }, { ac: 10 }, r);
    must(!s.hit && J(s.faces) === '[]', 'a miss rolls no damage dice');
    // the same draws as the whole string on the game's dice
    const a = makeRng(11), b = makeRng(11); let same = true;
    for (let i = 0; i < 300; i++) { const x = B.strike({ bonus: 4, damage: '2d6+2' }, { ac: 12 }, a); const d20 = b.int(20) + 1; const hit = d20 === 20 || (d20 !== 1 && d20 + 4 >= 12); let dmg = 0; if (hit) { dmg = b.roll('2d6+2'); if (d20 === 20) dmg += b.roll('2d6'); } if (x.d20 !== d20 || x.dmg !== Math.max(hit ? 1 : 0, dmg)) same = false; if (x.hit && x.faces.reduce((t, f) => t + f.value, 0) + x.plus !== x.dmg) same = false; }
    must(same, '300 strikes on the game\'s dice: the same d20s and damage as rolling the whole string, and the faces plus the fixed part make the damage');
  }
  // 1b. (10/12 review: "it's freezing AFTER the hit, not before") arena.hero.strike: Rowan's roll falls that part of the way into his
  // swing, so the hold catches him mid-swing and the rest of the swing plays after it; left out, the end of the swing (as before)
  {
    const AR = await imp('core/arena.js');
    const make = (strike) => AR.newArena({ room: { w: 200, h: 100, wall: 4, hero: [80, 50], foe: [100, 50] }, hold: 30,
      hero: { hp: 10, maxHp: 10, ac: 12, attack: 4, damage: '1d6', moves: { speed: 60, reach: 30, swing: 0.25, round: 1, ...(strike === undefined ? {} : { strike }) } },
      foe: { hp: 50, ac: 10, attacks: [{ bonus: 1, damage: '1d4' }], moves: { speed: 0, reach: 30, enter: 5, tell: 1, recover: 1, round: 5, bold: 100 } },
      dice: makeRng(3) });
    const when = (a) => { AR.step(a, { a: true }); let n = 0; for (; n < 40; n++) { const ev = AR.step(a, {}); if (ev.some((e) => e.kind === 'roll' && e.by === 'hero')) return n + 1; } return -1; };
    let a = make(0.4), at = when(a);
    must(at === 6 && a.hero.state === 'swing' && a.hold === 30, `strike 0.4 of a 15-step swing: the roll at step 6, mid-swing, the hold on (got ${at}, ${a.hero.state}, hold ${a.hold})`);
    for (let i = 0; i < 30; i++) AR.step(a, {});
    must(a.hold === 0 && a.hero.state === 'swing' && a.hero.left === 9, `after the hold the swing goes on where it stopped (got ${a.hero.state}, left ${a.hero.left})`);
    a = make(undefined); at = when(a);
    must(at === 15 && a.hero.state === 'free', `strike left out: the roll as the swing ends (got ${at}, ${a.hero.state})`);
    let bad = null; try { make(1.5); } catch (x) { bad = x; }
    must(bad && /strike/.test(bad.message), 'a strike above 1 is refused');
    // settle (10 Dec, later: "then it's hit or miss and the animation continues; while it says hit or miss, the other dice roll and
    // then is the result"): after a hit lands the fight moves for settle steps but nobody starts an attack; a miss has none
    const mk2 = (attack, settle) => AR.newArena({ room: { w: 200, h: 100, wall: 4, hero: [80, 50], foe: [100, 50] }, hold: 30, settle,
      hero: { hp: 10, maxHp: 10, ac: 30, attack, damage: '1d6', moves: { speed: 60, reach: 30, swing: 0.25, round: 0.1, strike: 0.4 } },
      foe: { hp: 50, ac: 10, attacks: [{ bonus: 1, damage: '1d4' }], moves: { speed: 0, reach: 30, enter: 0.05, tell: 0.1, recover: 0.1, round: 0.2, bold: 100 } },
      dice: makeRng(3) });
    let b = mk2(40, 90); when(b); for (let i = 0; i < 30; i++) AR.step(b, {});
    must(b.settle === 90 && b.foe.hp < 50, `a hit lands and the settle starts (got settle ${b.settle}, foe hp ${b.foe.hp})`);
    let started = []; for (let i = 0; i < 89; i++) started.push(...AR.step(b, { a: true }).filter((e) => ['swing', 'short', 'roll', 'tell'].includes(e.kind)).map((e) => e.kind));
    must(started.length === 0 && b.settle === 1 && !AR.canPause(b), `while it settles nobody starts an attack, and no pause (got ${J(started)}, settle ${b.settle})`);
    AR.step(b, {}); const ev2 = AR.step(b, { a: true });
    must(b.settle === 0 && ev2.some((e) => e.kind === 'swing'), `once settled Rowan swings again (got ${J(ev2.map((e) => e.kind))})`);
    b = mk2(-40, 90); when(b); for (let i = 0; i < 30; i++) AR.step(b, {});
    must(b.settle === 0, `a miss has no settle (got ${b.settle})`);
    bad = null; try { mk2(0, -1); } catch (x) { bad = x; }
    must(bad && /settle/.test(bad.message), 'a settle below 0 is refused');
  }
  // 2. the tray on the arena cards' stage
  const { F, stage, spec } = await import(pathToFileURL(path.join(pick('v2-arena-words/tests'), '_stage.mjs')).href);
  const Ar = await imp('systems/arena.js');
  const flush = async () => { for (let i = 0; i < 6; i++) await F.flush(); };
  const GL = JSON.parse(fs.readFileSync(path.join(GAME, 'data/layouts.json'), 'utf8')).arena.tray;
  const T = { needs: 'needs {n}+', tray: { hit: 'HIT', miss: 'MISS', crit: 'CRIT!' } };
  async function fight(hero, foe, keys) {
    const e = await stage(), L = e.content.layouts.arena;
    L.tray = JSON.parse(J(GL));
    Object.assign(e.content.texts.battle, T);
    e.content.battle.moves.rat = { ...e.content.battle.moves.rat, tell: 0.5, speed: 0 };
    e.content.battle.arena.hold = 2.3;
    e.content.battle.arena.room = { ...e.content.battle.arena.room, foe: [100, 140] };
    const rat = e.content.srd.monsters.monsters.find((m) => m.id === 'rat');
    const ar = Ar.createArena(e);
    ar.open(spec(e, 'rat', { foe: { ...rat, type: 'beast', ...foe }, dice: makeRng(5), hero })); await flush();
    return { e, ar };
  }
  const live = (e) => e.text.live().filter((h) => h.visible);
  const sprites = (e, key) => e.draw.live().filter((d) => d.kind === 'sprite' && d.key === key);
  {
    const { e, ar } = await fight({ hp: 99, maxHp: 99, ac: 1, attack: 20, damage: '2d6' }, { hp: 200, ac: 1 });
    const loads = e.screen.calls.filter((c) => c.kind === 'sheet').map((c) => c.key);
    must(['d4', 'd6', 'd8', 'd10', 'd12', 'd20'].every((d) => loads.includes(`assets/arenas/dice/${d}-blue.png`) && loads.includes(`assets/arenas/dice/${d}-teal.png`)), 'open() loads every die in Rowan\'s blue and the beast\'s teal');
    must(!loads.some((k) => k.includes('oxblood')), 'and not the red the rat does not use');
    must(e.draw.live().filter((d) => d.kind === 'rect' && d.y >= 194).length >= GL.boxes.length, 'the tray\'s wood and felt are drawn');
    let roll = null;
    for (let i = 0; i < 8000 && !roll && !ar.view().over; i++) { const v = ar.view(); const ev = ar.stepN(1, { dx: v.foe.x - v.hero.x > 30 ? 1 : 0, a: true }); await flush(); roll = ev.find((x) => x.kind === 'roll' && x.by === 'hero' && x.hit); }
    must(roll, 'set-up: Rowan hits the rat');
    if (roll) {
      must(live(e).some((t) => t.str === 'ROWAN'), 'the plaque names Rowan');
      // the freeze: past the lunge, the bodies' frames stay put and the dim shows; after the hold it goes
      const dim = () => e.draw.live().find((d) => d.kind === 'rect' && J([d.x, d.y, d.w, d.h]) === J(GL.freeze.dim));
      for (let i = 0; i < 25; i++) { ar.stepN(1, {}); await flush(); }
      const body = () => e.draw.live().filter((d) => d.kind === 'sprite' && !String(d.key).includes('/dice/')).map((d) => d.fr).join();
      const f0 = body(); let still = true; for (let i = 0; i < 20; i++) { ar.stepN(1, {}); await flush(); if (body() !== f0) still = false; }
      must(still, 'frozen: the bodies hold their frames while the roll holds the fight');
      must(dim() && dim().visible, 'frozen: the scene is dimmed (tray.freeze)');
      must(live(e).some((t) => t.str === 'needs 2+' && t.x === GL.needs[0] && t.y === GL.needs[1]), 'needs 2+ (AC 1 less +20, never below 2) at tray.needs');
      const at = (sec) => Math.max(1, Math.round(sec * 60));
      const all = at(GL.beats.drop + (roll.faces.length - 1) * GL.beats.next + GL.beats.rest) + 2;
      const words = [];
      for (let i = 0; i < all; i++) { ar.stepN(1, {}); await flush(); for (const t of live(e)) if (!words.includes(t.str)) words.push(t.str); }
      const d20 = sprites(e, 'assets/arenas/dice/d20-blue.png');
      must(d20.length === 1 && d20[0].fr === GL.dice.rest && d20[0].x === GL.d20[0] && d20[0].y === GL.d20[1], `the d20 at rest at tray.d20 in blue (got ${J(d20.map((d) => [d.fr, d.x, d.y]))})`);
      const num = live(e).filter((t) => t.str === String(roll.d20));
      must(num.length === 5 && num.some((t) => t.opts.ink === GL.inks[roll.d20 === 20 ? 'nat20' : 'num']), `the d20's number, with its four edge copies (got ${num.length})`);
      must(words.includes(roll.crit ? 'CRIT!' : 'HIT'), 'the word');
      const d6 = sprites(e, 'assets/arenas/dice/d6-blue.png');
      must(d6.length === 2 && d6.every((d) => d.fr === GL.dice.rest && d.y === GL.dmg[1]) && d6.map((d) => d.x).sort((p, q) => p - q).join() === [GL.dmg[0], GL.dmg[0] + GL.step].join(), `two d6 at rest at tray.dmg, tray.step apart (got ${J(d6.map((d) => [d.fr, d.x, d.y]))})`);
      must(roll.faces.every((f) => live(e).some((t) => t.str === String(f.value))), 'each damage die shows its own face');
      must(live(e).some((t) => t.str === '= ' + roll.dmg), `then "= ${roll.dmg}" (2d6, nothing fixed)`);
    }
    for (let i = 0; i < 200 && ar.view().hold > 0; i++) { ar.stepN(1, {}); await flush(); }
    must(!e.draw.live().some((d) => d.kind === 'rect' && J([d.x, d.y, d.w, d.h]) === J(GL.freeze.dim) && d.visible), 'the hold over, the dim goes');
    // the rat's roll: teal, its plaque
    let fr = null;
    for (let i = 0; i < 3000 && !fr && !ar.view().over; i++) { const ev = ar.stepN(1, {}); await flush(); fr = ev.find((x) => x.kind === 'roll' && x.by === 'foe'); }
    if (fr) {
      for (let i = 0; i < 40; i++) { ar.stepN(1, {}); await flush(); }
      must(sprites(e, 'assets/arenas/dice/d20-teal.png').length === 1 && sprites(e, 'assets/arenas/dice/d20-blue.png').length === 0, 'the rat (a beast) rolls teal; the last roll\'s dice are gone');
      const fname = (e.content.srd.monsters.monsters.find((m) => m.id === 'rat').name || 'rat').toUpperCase();
      must(live(e).some((t) => t.str === fname) && !live(e).some((t) => t.str === 'ROWAN'), `the plaque changes to the foe (${fname})`);
    } else must(false, 'set-up: the rat rolls');
    ar.close();
    must(!e.draw.live().some((d) => d.kind === 'rect' && d.y >= 194) && !e.draw.live().some((d) => d.kind === 'sprite' && String(d.key).includes('/dice/')), 'close() takes the tray and its dice away');
  }
  // 3. note 5: the "-N" fades after the win, with the fight over (frames, not stepN)
  {
    const { e, ar } = await fight({ hp: 99, maxHp: 99, ac: 1, attack: 20, damage: '9' }, { hp: 5, ac: 1 });
    const L = e.content.layouts.arena;
    L.panels = { hero: { panel: [4, 4, 150, 24], name: [10, 8], hp: [148, 8], dmg: [26, 31] }, foe: { panel: [166, 4, 150, 24], name: [172, 8], hp: [310, 8], dmg: [294, 31] } };
    L.dmg = { scale: 2, life: 0.8, drop: 0 };
    L.word = L.word || { at: [160, 44], scale: 5, life: 0.7, grow: 0.1 }; L.inks.edge = L.inks.edge || '#120c24';
    L.tray.beats.after = 1;   // 10 Dec: the tray and the big word clear together, 1 s after the total
    const mode = e.input.top();
    for (let i = 0; i < 6000 && !ar.view().over; i++) {
      const v = ar.view(); if (v.foe.x - v.hero.x > 30) e.held.add('right'); else { e.held.delete('right'); mode.press('a'); }
      ar.update(1000 / 60); await flush();
    }
    must(ar.view() && ar.view().over === 'won', 'set-up: Rowan wins on the frames');
    const minus = () => live(e).filter((t) => /^-\d+$/.test(t.str)).length;
    // (10 Dec, later: the fight goes on at the word, the damage dice roll after it, "and then is the result") the "-9" waits for
    // the tray's total, which the frames go on drawing with the fight over; the fight's end waits for it too
    must(minus() === 0 && ar.view().tray && ar.view().tray.held, `at the blow the "-9" waits for the damage dice (got ${minus()} on screen, tray ${J(ar.view().tray)})`);
    let k = 0; for (; k < 400 && minus() === 0; k++) { ar.update(1000 / 60); await flush(); }
    must(minus() > 0 && ar.view().tray.total, `the "-9" comes with the tray's total (after ${k} frames)`);
    // beats.after (10 Dec: the dice "should stay visible all the way until the hit indicator disappears; those two aligned")
    const bigHit = () => live(e).some((t) => t.str === e.content.texts.battle.hit || t.str === e.content.texts.battle.crit);
    for (let i = 0; i < 50; i++) { ar.update(1000 / 60); await flush(); }
    must(ar.view().tray && bigHit(), `0.8 s after the total the tray and the big word are both still up (tray ${J(ar.view().tray)}, word ${bigHit()})`);
    for (let i = 0; i < 20; i++) { ar.update(1000 / 60); await flush(); }
    must(!ar.view().tray && !bigHit(), `1.2 s after it both are gone together (tray ${J(ar.view().tray)}, word ${bigHit()})`);
    for (let i = 0; i < 90; i++) { ar.update(1000 / 60); await flush(); }
    must(minus() === 0, `1.5 s later it has faded though the fight no longer steps (got ${minus()} left)`);
    ar.close();
  }
  // 4. the content check
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ck1002-'));
  for (const x of fs.readdirSync(GAME)) if (x !== 'data') fs.symlinkSync(path.join(GAME, x), path.join(tmp, x));
  fs.cpSync(path.join(GAME, 'data'), path.join(tmp, 'data'), { recursive: true });
  const lp = path.join(tmp, 'data/layouts.json'), L0 = JSON.parse(fs.readFileSync(lp, 'utf8'));
  const { loadContent } = await imp('core/content.js');
  const rd = async (p) => JSON.parse(fs.readFileSync(path.join(tmp, p), 'utf8'));
  const tryL = async (fix) => { const L = JSON.parse(J(L0)); fix(L.arena); fs.writeFileSync(lp, J(L)); try { await loadContent(rd); return null; } catch (x) { return x; } };
  must(await tryL(() => {}) === null, 'the game\'s own layouts load');
  for (const [fix, want] of [[(A) => { A.tray.dice.sheet = 'assets/x.png'; }, 'arena.tray.dice.sheet'], [(A) => { delete A.tray.dice.faces.d12; }, 'arena.tray.dice.faces.d12'],
    [(A) => { A.tray.inks.num = 'gold'; }, 'arena.tray.inks.num'], [(A) => { A.tray.boxes[0][4] = 'nope'; }, 'arena.tray.boxes[0]'], [(A) => { delete A.tray.colours.foe; }, 'arena.tray.colours.foe'],
    [(A) => { A.picture_at = [0, -300]; }, 'arena.picture_at']]) {
    const x = await tryL(fix);
    must(x && String(x.message).includes(want), `a bad ${want} is refused, naming it (got ${x && x.message})`);
  }
} catch (x) { failed++; console.log('FAIL step-1002: threw ' + (x && x.stack || x)); }
if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
clearTimeout(dog);
if (failed) { console.log(`FAIL step-1002 (${failed})`); process.exit(1); }
console.log('ok step-1002'); process.exit(0);
