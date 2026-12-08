// step 961 (systems/arena.js: frames into steps, the keys, the events drawn): node plans/v2-arena-screen/tests/step-961.mjs   (in the build folder)
// Design action-battle, "Fixed steps, the frame loop and the tests": update(ms) turns a frame's time into steps of 1/60 s, at most 4
// a frame (the time beyond is dropped); arrows are read held (input.down), A as a press kept until the next step that runs. The same
// keys on the same steps end the same fight at 30 and at 60 frames a second. Each step's events are drawn: the die over the target
// (tumbling, then the real d20 and the word from texts.json battle), the damage floating, the HP bars, the foe's "!" during its tell.
// stepN(n, keys) steps the fight for the test hook, and from then on the frames do not step it.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-961: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-961: the test froze (no answer in 120 s)'); process.exit(1); }, 120000);
const here = path.dirname(new URL(import.meta.url).pathname);
const J = JSON.stringify;
try {
  const { F, stage, spec, makeRng } = await import(pathToFileURL(path.join(here, '_stage.mjs')).href);
  const Ar = await import(pathToFileURL(path.resolve(process.cwd(), 'systems/arena.js')).href);
  const { HOLD } = await import(pathToFileURL(path.resolve(process.cwd(), 'core/arena.js')).href);
  must(typeof Ar.createArena === 'function', 'set-up: systems/arena.js exports createArena');
  const opened = async (foeId, more, seed) => { const e = await stage(seed); const ar = Ar.createArena(e); const out = { e, ar, result: null };
    must(typeof ar.update === 'function' && typeof ar.stepN === 'function', 'createArena(engine) has update(ms) and stepN(n, keys)');
    ar.open(spec(e, foeId, more)).then((v) => { out.result = v; }); for (let i = 0; i < 10; i++) await F.flush(); return out; };
  // 1. a scripted fight: Rowan walks right to the rat and presses A every 30 steps; keys change only on even steps
  const play = async (frameMs, dice) => {
    const o = await opened('giant-rat', { dice: makeRng(dice) }); const { e, ar } = o, trace = [];
    for (let f = 0; f < 6000 && !ar.view().over; f++) {
      const v = ar.view();
      if (v.steps % 2 === 0) { e.held.clear(); if (v.foe.x - v.hero.x > 30) e.held.add('right'); if (v.steps % 30 === 0) e.input.press('a'); }
      ar.update(frameMs);
      trace.push(ar.view().steps);
    }
    for (let i = 0; i < 5; i++) await F.flush();
    const v = ar.view(); return { over: v.over, steps: v.steps, log: v.log, hp: [v.hero.hp, v.foe.hp], result: o.result, trace }; };
  let some = 0;
  for (const dice of [1, 2, 3]) {
    const a60 = await play(1000 / 60, dice), a30 = await play(1000 / 30, dice);
    must(a60.over && a60.over === a30.over, `dice ${dice}: the fight ends, the same way at 60 and 30 frames a second (${a60.over}, ${a30.over})`);
    must(a60.steps === a30.steps, `dice ${dice}: it ends on the same step (${a60.steps}, ${a30.steps})`);
    must(J(a60.log) === J(a30.log) && J(a60.hp) === J(a30.hp), `dice ${dice}: the same rolls and HP (${J(a60.log).slice(0, 80)} / ${J(a30.log).slice(0, 80)})`);
    must(a60.result === a60.over && a30.result === a30.over, `dice ${dice}: open() resolves with the result (${a60.result}, ${a30.result})`);
    must(a60.trace.every((s, i) => s === i + 1 || a60.over), `dice ${dice}: at 60 frames a second each frame is one step`);
    must(a30.trace.every((s, i) => s === Math.min(2 * (i + 1), a30.steps)), `dice ${dice}: at 30 frames a second each frame is two steps`);
    if (a60.log.length >= 1) some++;
  }
  must(some === 3, 'set-up: each scripted fight had rolls');
  // 2. frames: at most 4 steps; the time beyond is dropped; 600 frames of 1/60 s are 600 steps; a bad time throws
  let o = await opened('rat');
  o.ar.update(1000); must(o.ar.view().steps === 4, `a 1 s frame runs 4 steps (got ${o.ar.view().steps})`);
  o.ar.update(0); must(o.ar.view().steps === 4, `the time beyond the 4 steps is dropped (got ${o.ar.view().steps} after a 0 ms frame)`);
  o.ar.update(10); o.ar.update(10); must(o.ar.view().steps === 5, `two 10 ms frames make one step (got ${o.ar.view().steps})`);
  for (let i = 0; i < 600; i++) o.ar.update(1000 / 60);
  must(o.ar.view().steps === 605, `600 frames of 1/60 s are 600 steps (got ${o.ar.view().steps - 5})`);
  let bad = null; try { o.ar.update(-1); } catch (x) { bad = x; } must(bad, 'a negative frame time throws');
  o.ar.close();
  // 3. keys: held arrows move him; an A press is kept until the next step that runs, and used once
  o = await opened('rat'); const x0 = o.ar.view().hero.x;
  o.e.held.add('right'); for (let i = 0; i < 10; i++) o.ar.update(1000 / 60); o.e.held.clear();
  must(o.ar.view().hero.x > x0, `right held: he walks right (x ${x0} -> ${o.ar.view().hero.x})`);
  const sw = o.e.draw.all.length; o.e.input.press('a'); o.ar.update(5);
  must(o.ar.view().hero.state === 'free', 'set-up: a 5 ms frame runs no step');
  o.ar.update(12);
  must(o.ar.view().hero.state === 'swing', `the press is kept until the next step that runs: he swings (state ${o.ar.view().hero.state})`);
  must(o.e.draw.all.slice(sw).some((d) => d.kind === 'rect' && d.layer === o.e.content.layouts.arena.layer && !d.destroyed), 'a slash is drawn for the swing');
  for (let i = 0; i < 200; i++) o.ar.update(1000 / 60);
  const swings = o.ar.view();
  must(swings.hero.state !== 'swing', 'one press, one swing: no second swing without a second press');
  o.ar.close();
  // 4. what the events draw: the tell's "!", the die tumbling then the real d20 and the word, the damage, the bars
  o = await opened('giant-rat', { dice: makeRng(4) }); const { e, ar } = o, T = e.content.texts.battle, L = e.content.layouts.arena;
  let ev = [], tellSeen = false, guard = 0;
  while (!ev.some((x) => x.kind === 'roll') && guard++ < 2000) {
    ev = ar.stepN(1, {});
    if (ar.view().foe.state === 'tell') tellSeen = tellSeen || e.text.live().some((t) => t.str === L.tell.text);
  }
  must(tellSeen, `the foe's tell shows "${L.tell.text}" over it`);
  const roll = ev.find((x) => x.kind === 'roll'); must(roll, 'set-up: a roll came');
  if (roll) {
    const on = roll.by === 'hero' ? ar.view().foe : ar.view().hero;
    const at = (xy) => (t) => t.x === Math.round(on.x + xy[0]) && t.y === Math.round(on.y + xy[1]);
    const faces = new Set(); let face = null, word = null;
    for (let i = 0; i < HOLD - 1; i++) {
      ar.stepN(1, {});
      face = e.text.live().find(at(L.die.at)); word = e.text.live().find(at(L.label.at));
      if (face && i < HOLD - 8) faces.add(face.str);
    }
    must(faces.size > 1, `the die tumbles over the target during the hold (faces ${J([...faces])})`);
    must(face && face.str === String(roll.d20), `at the end of the hold the die shows the real d20, ${roll.d20} (got ${face && face.str})`);
    const want = roll.crit ? T.crit : roll.hit ? T.hit : T.miss;
    must(word && word.str === want, `the word is texts.json battle's "${want}" (got ${word && word.str})`);
    const rolled = [...ar.view().log]; must(rolled.length === 1 && rolled[0].startsWith(roll.by + ' d20 ' + roll.d20), `view().log has one entry per roll: "${rolled[0]}"`);
    must(J(ar.view().lastRoll) === J(roll), 'view().lastRoll is the last roll event');
    // the hold's end: the hurt (when it hit), its number floating over the target, the bar set
    const before = e.draw.live().filter((d) => d.kind === 'rect').map((d) => d.w).join(',');
    const end = ar.stepN(1, {}), hurt = end.find((x) => x.kind === 'hurt');
    must(!!hurt === !!roll.hit, `a hit is hurt at the hold's end, a miss is not (${J(end)})`);
    if (hurt) {
      must(e.text.live().some((t) => t.str === String(hurt.dmg)), `the damage ${hurt.dmg} floats over the target`);
      must(e.draw.live().filter((d) => d.kind === 'rect').map((d) => d.w).join(',') !== before, 'an HP bar changed');
    }
    must(!e.text.live().some(at(L.die.at)), 'the die is gone after the hold');
  }
  // 5. stepN: dx and dy hold for all n steps, a only on the first; the frames no longer step the fight
  o = await opened('rat'); const s0 = o.ar.view();
  o.ar.stepN(20, { dx: 1, a: true });
  const s1 = o.ar.view();
  must(s1.steps === 20 && s1.hero.x > s0.hero.x, `stepN(20, {dx: 1}): 20 steps, walking right the whole time (x ${s0.hero.x} -> ${s1.hero.x})`);
  o.ar.update(1000);
  must(o.ar.view().steps === 20, 'after stepN, update(ms) no longer steps the fight');
  let threw = null; try { o.ar.stepN(0, {}); } catch (x) { threw = x; } must(threw, 'stepN(0) throws');
  o.ar.close();
} catch (x) { failed++; console.log(`FAIL step-961: ${x && x.stack || x}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-961' : 'PASS step-961'); process.exit(failed ? 1 : 0);
