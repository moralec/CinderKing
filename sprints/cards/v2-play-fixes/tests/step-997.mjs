// step 997 (core/hero.js, systems/arena.js: play notes 9 Dec #2 and #5): node plans/v2-play-fixes/tests/step-997.mjs
// #2 "Eating the Apple removes hit points": healHero read a full hero (hp null) as 0 HP. #5 "The ham thief disappears for a second
// after you hit him one time": a body frozen on a hidden blink beat stayed hidden through a roll's hold; and a foe pushed to the
// wall hung half off the screen. Part 1: core/hero.js. Parts 2 and 3: systems/arena.js on the arena cards' stage (fakes).
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const CARDS = process.env.CINDER_CARDS || '/home/moralec/Work/CinderKing/sprints/cards';
const pick = (rel) => fs.existsSync('plans/' + rel) ? path.resolve('plans/' + rel) : path.join(CARDS, rel);
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-997: ${msg}`); } };
const J = JSON.stringify;
const dog = setTimeout(() => { console.log('FAIL step-997: no answer in 120 s'); process.exit(1); }, 120000);
try {
  // 1. healHero: hp null is full
  const { healHero } = await import(pathToFileURL(path.resolve('core/hero.js')).href);
  let h = { hp: null }; let got = healHero(h, 3, 20);
  must(h.hp === 20 && got === 0, `a full hero (hp null) healed 3: stays at 20, healed 0 (got hp ${h.hp}, ${got})`);
  h = { hp: 5 }; got = healHero(h, 3, 20); must(h.hp === 8 && got === 3, `hp 5 healed 3: 8 (got ${h.hp}, ${got})`);
  h = { hp: 19 }; got = healHero(h, 3, 20); must(h.hp === 20 && got === 1, `hp 19 healed 3: 20, healed 1 (got ${h.hp}, ${got})`);
  h = { hp: null }; got = healHero(h, 'full', 20); must(h.hp === 20 && got === 0, `full on a full hero: 20, healed 0 (got ${h.hp}, ${got})`);
  // the stage
  const { F, stage, spec, makeRng } = await import(pathToFileURL(path.join(pick('v2-arena-words/tests'), '_stage.mjs')).href);
  const Ar = await import(pathToFileURL(path.resolve('systems/arena.js')).href);
  const flush = async () => { for (let i = 0; i < 6; i++) await F.flush(); };
  // 2. no body hidden while a roll holds the fight: a rat whose 0.5 s tell is hit, then rolls while it blinks
  {
    const e = await stage(); e.content.battle.moves.rat = { ...e.content.battle.moves.rat, tell: 0.5, speed: 0 };
    e.content.battle.arena.room = { ...e.content.battle.arena.room, foe: [100, 140] };
    const rat = e.content.srd.monsters.monsters.find((m) => m.id === 'rat');
    const ar = Ar.createArena(e); ar.open(spec(e, 'rat', { foe: { ...rat, hp: 50 }, dice: makeRng(5), hero: { hp: 99, maxHp: 99, ac: 1, attack: 20, damage: '1' } })); await flush();
    let hidden = 0, holds = 0, blinked = 0;
    for (let i = 0; i < 600 && !ar.view().over; i++) {
      const v = ar.view(); ar.stepN(1, { dx: v.foe.x - v.hero.x > 30 ? 1 : 0, a: v.foe.state === 'tell' }); await flush();
      const f = e.draw.live().filter((x) => /rat-sheet/.test(x.key || '')), r = e.draw.live().filter((x) => /rowan/.test(x.key || ''));
      if (ar.view().hold > 0) { holds++; if (f.some((x) => !x.visible) || r.some((x) => !x.visible)) hidden++; } else if (f.some((x) => !x.visible)) blinked++;
    }
    must(holds > 100, `set-up: rolls hold the fight (${holds} steps)`);
    must(hidden === 0, `no body is hidden during a hold (hidden on ${hidden} of ${holds} hold steps)`);
    must(blinked > 0, `outside a hold a hit body still blinks (hidden on ${blinked} steps)`);
  }
  // 3. pictures stay inside the room as drawn: CinderKing's geometry (a 160 x 32 room at 2x, the foe's spot 150, the hero's 10)
  {
    const e = await stage(), L = e.content.layouts.arena;
    L.zoom = 2; L.at = [0, 164];
    e.content.battle.arena.room = { w: 160, h: 32, wall: 4, hero: [10, 20], foe: [150, 20] };
    const ar = Ar.createArena(e); ar.open(spec(e, 'rat')); await flush();
    const right = 160 * 2;
    const check = (what) => {
      const f = e.draw.live().find((x) => /rat-sheet/.test(x.key || '')), r = e.draw.live().find((x) => /rowan/.test(x.key || ''));
      const fw = 32 * 2;   // the rat sheet's cell, drawn at the zoom (frames: scale 1 x zoom)
      must(f && f.x >= 0 && f.x + fw <= right, `${what}: the foe's picture inside the room (x ${f && f.x}, width ${fw}, room ${right})`);
      must(r && r.x >= 0, `${what}: the hero's picture inside the room (x ${r && r.x})`);
    };
    check('at the start');
    ar.stepN(30, {}); await flush(); check('after 0.5 s');
  }
} catch (e) { failed++; console.log('FAIL step-997: ' + (e && e.stack || e)); }
clearTimeout(dog);
if (failed) process.exit(1);
console.log('PASS step-997');
