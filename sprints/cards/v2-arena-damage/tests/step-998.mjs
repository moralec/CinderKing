// step 998 (systems/arena.js, core/content.js: play notes 9 Dec #8, the author's pick "big just under"):
//   node plans/v2-arena-damage/tests/step-998.mjs   (in the build folder; exit 0 = pass)
// The foe's HP numbers on its panel (panels.foe.hp); the damage as a big edged "-N" under the panel of whoever lost it
// (layouts.arena.dmg {scale, life, drop}, panels.<side>.dmg [x, y]; inks dmg, dmg_hero, crit). Without arena.dmg, as before.
import path from 'node:path'; import fs from 'node:fs'; import os from 'node:os'; import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url';
const CARDS = process.env.CINDER_CARDS || '/home/moralec/Work/CinderKing/sprints/cards';
const GAME = process.env.CINDER_GAME || '/home/moralec/Work/CinderKing/cinderking';
const pick = (rel) => fs.existsSync('plans/' + rel) ? path.resolve('plans/' + rel) : path.join(CARDS, rel);
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-998: ${msg}`); } };
const J = JSON.stringify;
const dog = setTimeout(() => { console.log('FAIL step-998: no answer in 120 s'); process.exit(1); }, 120000);
let tmp = null;
try {
  const { F, stage, spec, makeRng } = await import(pathToFileURL(path.join(pick('v2-arena-words/tests'), '_stage.mjs')).href);
  const Ar = await import(pathToFileURL(path.resolve('systems/arena.js')).href);
  const flush = async () => { for (let i = 0; i < 6; i++) await F.flush(); };
  const INKS = { dmg: '#f8f8e8', dmg_hero: '#f86040', crit: '#f8d048', edge: '#141810', text: '#f8f8e8' };
  // a long fight on the stage: a sturdy rat that hits back; returns the arena, the engine and a stepper that reports hurt events
  async function fight(withDmg) {
    const e = await stage(), L = e.content.layouts.arena;
    Object.assign(L.inks, INKS);
    L.panels = { hero: { panel: [4, 4, 150, 24], name: [10, 8], hp: [148, 8] }, foe: { panel: [166, 4, 150, 24], name: [172, 8], hp: [310, 8] } };
    if (withDmg) { L.panels.hero.dmg = [26, 31]; L.panels.foe.dmg = [294, 31]; L.dmg = { scale: 2, life: 0.5, drop: 4 }; }
    L.float = { life: 30, rise: 10, at: [0, -40] };
    e.content.battle.moves.rat = { ...e.content.battle.moves.rat, tell: 0.5, speed: 0 };
    e.content.battle.arena.room = { ...e.content.battle.arena.room, foe: [100, 140] };
    const rat = e.content.srd.monsters.monsters.find((m) => m.id === 'rat');
    const ar = Ar.createArena(e);
    ar.open(spec(e, 'rat', { foe: { ...rat, hp: 60, ac: 1 }, dice: makeRng(5), hero: { hp: 99, maxHp: 99, ac: 1, attack: 20, damage: '1d4' } })); await flush();
    const step = async (n = 1, keys) => { let ev = []; for (let i = 0; i < n; i++) { const v = ar.view(); ev = ev.concat(ar.stepN(1, keys || { dx: v.foe.x - v.hero.x > 30 ? 1 : 0, a: v.foe.state === 'tell' })); await flush(); } return ev; };
    return { e, ar, step };
  }
  const texts = (e) => e.text.live().filter((h) => h.visible);
  // 1. with arena.dmg
  {
    const { e, ar, step } = await fight(true);
    const foeHp = () => texts(e).find((h) => h.x === 310 && h.y === 8);
    must(foeHp() && foeHp().str === '60/60', `the foe's panel shows its HP "60/60" at [310, 8] (got ${J(foeHp() && foeHp().str)})`);
    must(foeHp() && foeHp().opts.right === true, 'the foe\'s HP numbers are right-aligned like Rowan\'s');
    let seen = { foe: null, hero: null };
    for (let i = 0; i < 1500 && !(seen.foe && seen.hero) && !ar.view().over; i++) {
      const ev = await step(1);
      for (const h of ev.filter((x) => x.kind === 'hurt')) {
        if (seen[h.who]) continue;
        const str = '-' + h.dmg, got = texts(e).filter((t) => t.str === str);
        const main = got.find((t) => t.opts.ink !== INKS.edge);
        const ink = h.crit ? INKS.crit : h.who === 'hero' ? INKS.dmg_hero : INKS.dmg;
        const spotX = h.who === 'hero' ? 26 : 294;
        seen[h.who] = { h, main, edges: got.filter((t) => t.opts.ink === INKS.edge).length };
        must(main && main.opts.ink === ink, `${h.who} hurt ${h.dmg}${h.crit ? ' (crit)' : ''}: "${str}" in ${ink} (got ${J(main && main.opts)})`);
        must(main && main.opts.scale === 2, `${h.who}: the number at scale 2 (got ${main && main.opts.scale})`);
        must(main && Math.abs(main.x + str.length * 8 - spotX) <= str.length * 8 + 2 && main.y === 31, `${h.who}: the number centred on its panel's dmg spot [${spotX}, 31] (got ${main && main.x}, ${main && main.y})`);
        must(seen[h.who].edges === 4, `${h.who}: four edge copies under the number (got ${seen[h.who].edges})`);
        must(!texts(e).some((t) => t.str === String(h.dmg)), `${h.who}: no number over the body when arena.dmg is given`);
        if (h.who === 'foe') must(foeHp() && foeHp().str === `${h.hp}/60`, `the foe's HP numbers follow its HP: "${h.hp}/60" (got ${J(foeHp() && foeHp().str)})`);
        if (h.who === 'foe') { // it drops, then goes within its life (0.5 s = 30 steps)
          const y0 = main.y; await step(15, {}); must(main.y > y0 && main.y <= y0 + 4, `the number drops, at most 4 pixels (y ${y0} -> ${main.y})`);
          await step(20, {}); must(main.destroyed, 'the number is gone after its life');
        }
      }
    }
    must(seen.foe && seen.hero, `set-up: both sides were hurt (${J(Object.keys(seen).filter((k) => seen[k]))})`);
  }
  // 2. without arena.dmg: the number over the body, as before; no "-N"
  {
    const { e, ar, step } = await fight(false);
    let ok = false;
    for (let i = 0; i < 1500 && !ok && !ar.view().over; i++) {
      const ev = await step(1); const h = ev.find((x) => x.kind === 'hurt');
      if (h) { ok = true; must(texts(e).some((t) => t.str === String(h.dmg)), 'without arena.dmg: the plain number over the body (float), as before'); must(!texts(e).some((t) => t.str === '-' + h.dmg), 'without arena.dmg: no "-N"'); }
    }
    must(ok, 'set-up: a hit without arena.dmg');
  }
  // 3. the content check
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ck998-'));
  for (const x of fs.readdirSync(GAME)) if (x !== 'data') fs.symlinkSync(path.join(GAME, x), path.join(tmp, x));
  fs.cpSync(path.join(GAME, 'data'), path.join(tmp, 'data'), { recursive: true });
  const lp = path.join(tmp, 'data/layouts.json'), L0 = JSON.parse(fs.readFileSync(lp, 'utf8'));
  const { loadContent } = await import(pathToFileURL(path.resolve('core/content.js')).href);
  const rd = async (p) => JSON.parse(fs.readFileSync(path.join(tmp, p), 'utf8'));
  const tryL = async (fix) => { const L = JSON.parse(J(L0)); fix(L.arena); fs.writeFileSync(lp, J(L)); try { await loadContent(rd); return null; } catch (x) { return x; } };
  const good = (A) => { A.panels.foe.hp = [310, 8]; A.panels.hero.dmg = [26, 31]; A.panels.foe.dmg = [294, 31]; A.dmg = { scale: 2, life: 0.8, drop: 4 }; A.inks.dmg_hero = '#f86040'; };
  let err = await tryL(good); must(!err, `the full set loads (got ${err && err.message})`);
  err = await tryL((A) => { good(A); A.dmg.scale = 9; }); must(err && err.name === 'ContentError' && /arena\.dmg\.scale/.test(err.message), `dmg.scale 9: a ContentError naming arena.dmg.scale (got ${err && err.message})`);
  err = await tryL((A) => { good(A); delete A.inks.dmg_hero; }); must(err && err.name === 'ContentError' && /dmg_hero/.test(err.message), `arena.dmg with no inks.dmg_hero: a ContentError (got ${err && err.message})`);
  err = await tryL((A) => { good(A); A.panels.foe.dmg = 'x'; }); must(err && err.name === 'ContentError' && /panels\.foe\.dmg/.test(err.message), `a bad panels.foe.dmg: a ContentError (got ${err && err.message})`);
  err = await tryL((A) => { good(A); A.panels.foe.hp = [1]; }); must(err && err.name === 'ContentError' && /panels\.foe\.hp/.test(err.message), `a bad panels.foe.hp: a ContentError (got ${err && err.message})`);
} catch (x) { failed++; console.log('FAIL step-998: ' + (x && x.stack || x)); }
if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
clearTimeout(dog);
if (failed) process.exit(1);
console.log('PASS step-998');
