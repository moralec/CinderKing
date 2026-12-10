// step 1002 (systems/arena.js: the suite after V2DB, ui.defeat.price and story.play.P): a damage number still showing when the
// fight closes went on drawing over the map ("-4" five times: the number and its four edges). close() takes them away too.
//   node plans/v2-arena-dmg-close/tests/step-1002.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const CARDS = process.env.CINDER_CARDS || '/home/moralec/Work/CinderKing/sprints/cards';
const pick = (rel) => fs.existsSync('plans/' + rel) ? path.resolve('plans/' + rel) : path.join(CARDS, rel);
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-1002: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-1002: no answer in 120 s'); process.exit(1); }, 120000);
try {
  const { F, stage, spec, makeRng } = await import(pathToFileURL(path.join(pick('v2-arena-words/tests'), '_stage.mjs')).href);
  const Ar = await import(pathToFileURL(path.resolve('systems/arena.js')).href);
  const flush = async () => { for (let i = 0; i < 6; i++) await F.flush(); };
  const e = await stage(), L = e.content.layouts.arena;
  Object.assign(L.inks, { dmg: '#f8f8e8', dmg_hero: '#f86040', crit: '#f8d048', edge: '#141810', text: '#f8f8e8' });
  L.panels = { hero: { panel: [4, 4, 150, 24], name: [10, 8], hp: [148, 8], dmg: [26, 31] }, foe: { panel: [166, 4, 150, 24], name: [172, 8], hp: [310, 8], dmg: [294, 31] } };
  L.dmg = { scale: 2, life: 5, drop: 4 };          // a long life: the number is surely still up when the fight closes
  e.content.battle.moves.rat = { ...e.content.battle.moves.rat, tell: 0.5, speed: 0 };
  e.content.battle.arena.room = { ...e.content.battle.arena.room, foe: [100, 140] };
  const rat = e.content.srd.monsters.monsters.find((m) => m.id === 'rat');
  const ar = Ar.createArena(e);
  ar.open(spec(e, 'rat', { foe: { ...rat, hp: 60, ac: 1 }, dice: makeRng(5), hero: { hp: 99, maxHp: 99, ac: 1, attack: 20, damage: '1d4' } })); await flush();
  let hurt = null;
  for (let i = 0; i < 1500 && !hurt && !ar.view().over; i++) {
    const v = ar.view();
    const ev = ar.stepN(1, { dx: v.foe.x - v.hero.x > 30 ? 1 : 0, a: v.foe.state === 'tell' }); await flush();
    hurt = ev.find((x) => x.kind === 'hurt') || null;
  }
  must(hurt, 'someone is hurt within 1500 steps');
  if (hurt) {
    const str = '-' + hurt.dmg;
    const up = e.text.live().filter((h) => h.str === str && !h.destroyed);
    must(up.length === 5, `the damage number "${str}" is showing: the number and four edges (got ${up.length})`);
    ar.close(); await flush();
    const left = e.text.live().filter((h) => h.str === str && !h.destroyed);
    must(left.length === 0, `after close() no "${str}" is left on the screen (got ${left.length})`);
    must(!e.text.live().some((h) => /^-\d+$/.test(h.str) && !h.destroyed), 'no damage number of any kind is left after close()');
    // a second fight opens clean, and its own numbers work as before
    ar.open(spec(e, 'rat', { foe: { ...rat, hp: 60, ac: 1 }, dice: makeRng(6), hero: { hp: 99, maxHp: 99, ac: 1, attack: 20, damage: '1d4' } })); await flush();
    let again = null;
    for (let i = 0; i < 1500 && !again && !ar.view().over; i++) {
      const v = ar.view();
      const ev = ar.stepN(1, { dx: v.foe.x - v.hero.x > 30 ? 1 : 0, a: v.foe.state === 'tell' }); await flush();
      again = ev.find((x) => x.kind === 'hurt') || null;
    }
    must(again && e.text.live().filter((h) => h.str === '-' + again.dmg && !h.destroyed).length === 5, 'the next fight shows its damage numbers as before');
    ar.close(); await flush();
  }
} catch (err) { failed++; console.log('FAIL step-1002: ' + (err && err.stack || err)); }
clearTimeout(dog);
if (failed) process.exit(1);
console.log('PASS step-1002');
