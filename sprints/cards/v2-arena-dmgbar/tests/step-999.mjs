// step 999 (systems/arena.js, core/content.js: the damage number linked with the HP bar; the author's pick "Both is the way to go", 9 Dec):
//   node plans/v2-arena-dmgbar/tests/step-999.mjs   (in the build folder; exit 0 = pass)
// layouts.arena.dmg.bar: the "-N" under the lost part of the bar, for as long as the lost part lasts; dmg.hold: the lost part stays
// that long before it drains; dmg.count: the HP numbers roll down with the drain. Without them, card V2DN's look.
import path from 'node:path'; import fs from 'node:fs'; import os from 'node:os'; import { pathToFileURL } from 'node:url';
const CARDS = process.env.CINDER_CARDS || '/home/moralec/Work/CinderKing/sprints/cards';
const GAME = process.env.CINDER_GAME || '/home/moralec/Work/CinderKing/cinderking';
const pick = (rel) => fs.existsSync('plans/' + rel) ? path.resolve('plans/' + rel) : path.join(CARDS, rel);
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-999: ${msg}`); } };
const J = JSON.stringify;
const dog = setTimeout(() => { console.log('FAIL step-999: no answer in 120 s'); process.exit(1); }, 120000);
let tmp = null;
try {
  const { F, stage, spec, makeRng } = await import(pathToFileURL(path.join(pick('v2-arena-words/tests'), '_stage.mjs')).href);
  const Ar = await import(pathToFileURL(path.resolve('systems/arena.js')).href);
  const flush = async () => { for (let i = 0; i < 6; i++) await F.flush(); };
  const INKS = { dmg: '#f8f8e8', dmg_hero: '#f86040', crit: '#f8d048', edge: '#141810', text: '#f8f8e8', chip: '#e0e0d0', flash: '#ffffff', hp: '#58a048', heal: '#78d058' };
  const CHIP = parseInt(INKS.chip.slice(1), 16);
  const BARS = { hero: [10, 19, 138, 4], foe: [172, 19, 138, 4] };
  async function fight(dmg) {
    const e = await stage(), L = e.content.layouts.arena;
    Object.assign(L.inks, INKS);
    L.panels = { hero: { panel: [4, 4, 150, 24], name: [10, 8], hp: [148, 8], dmg: [26, 31] }, foe: { panel: [166, 4, 150, 24], name: [172, 8], hp: [310, 8], dmg: [294, 31] } };
    L.bars = JSON.parse(J(BARS)); L.hpbar = { drain: 0.5, flash: 0.1 };
    L.dmg = { scale: 2, life: 0.8, drop: 0, ...dmg };
    e.content.battle.moves.rat = { ...e.content.battle.moves.rat, tell: 0.5, speed: 0 };
    e.content.battle.arena.room = { ...e.content.battle.arena.room, foe: [100, 140] };
    const rat = e.content.srd.monsters.monsters.find((m) => m.id === 'rat');
    const ar = Ar.createArena(e);
    ar.open(spec(e, 'rat', { foe: { ...rat, hp: 60, ac: 1 }, dice: makeRng(5), hero: { hp: 99, maxHp: 99, ac: 1, attack: 20, damage: '2d6' } })); await flush();
    const step = async (n = 1, keys) => { let ev = []; for (let i = 0; i < n; i++) { const v = ar.view(); ev = ev.concat(ar.stepN(1, keys || { dx: v.foe.x - v.hero.x > 30 ? 1 : 0, a: v.foe.state === 'tell' })); await flush(); } return ev; };
    const firstHit = async (who) => { for (let i = 0; i < 1500 && !ar.view().over; i++) { const h = (await step(1)).find((x) => x.kind === 'hurt' && x.who === who); if (h) return h; } return null; };
    return { e, ar, step, firstHit };
  }
  const texts = (e) => e.text.live().filter((h) => h.visible);
  const chip = (e, who) => e.draw.live().find((d) => d.kind === 'rect' && d.colour === CHIP && d.y === BARS[who][1] && d.x >= BARS[who][0] && d.x < BARS[who][0] + BARS[who][2]);
  // 1. Both: bar, hold 0.4 s (24 steps), count
  {
    const { e, step, firstHit } = await fight({ bar: true, hold: 0.4, count: true });
    const h = await firstHit('foe');
    must(h, 'set-up: Rowan hits the rat');
    if (h) {
      const [bx, by, bw, bh] = BARS.foe, fw = (v) => Math.round(bw * Math.max(0, Math.min(1, v / 60)));
      const lostL = bx + fw(h.hp), lostR = bx + fw(h.hp + h.dmg), want = Math.max(bx + 8, Math.min(bx + bw - 8, (lostL + lostR) / 2));
      const str = '-' + h.dmg, main = texts(e).find((t) => t.str === str && t.opts.ink !== INKS.edge);
      const mid = main ? main.x + str.length * 8 : null;   // centre: the fake font is 8 px a letter at scale 1 in the arena (FS), x2 = 16, half is 8 a letter
      must(main && Math.abs(mid - want) <= 1 && main.y === by + bh + 3, `"${str}" centred under the lost part (x ${want}, y ${by + bh + 3}) (got centre ${mid}, y ${main && main.y})`);
      must(!texts(e).some((t) => t.str === str && t.x !== main.x && t.opts.ink !== INKS.edge), 'one number only (not also at the panel spot)');
      const lab = () => texts(e).find((t) => t.x === 310 && t.y === 8);
      must(lab() && lab().str === `${h.hp + h.dmg}/60`, `count: at the hit the foe's HP numbers still show the old HP "${h.hp + h.dmg}/60" (got ${J(lab() && lab().str)})`);
      const c0 = chip(e, 'foe'), w0 = c0 && c0.w;
      must(c0 && w0 === lostR - lostL, `the lost part drawn whole at the hit (width ${lostR - lostL}) (got ${w0})`);
      await step(18, {});
      const c1 = chip(e, 'foe');
      must(c1 && c1.w === w0, `hold: after 0.3 s the lost part is still whole (got ${c1 && c1.w})`);
      must(lab() && lab().str === `${h.hp + h.dmg}/60`, `hold: the HP numbers wait with it (got ${J(lab() && lab().str)})`);
      await step(21, {});   // 0.4 s hold + ~0.25 s drain
      const c2 = chip(e, 'foe'), n2 = lab() ? parseInt(lab().str, 10) : NaN;
      must(c2 && c2.w > 0 && c2.w < w0, `drain: after 0.65 s the lost part is shrinking (got ${c2 && c2.w} of ${w0})`);
      if (h.dmg >= 3) must(n2 < h.hp + h.dmg && n2 > h.hp, `count: half way the HP numbers are between ${h.hp + h.dmg} and ${h.hp} (got ${n2})`);
      must(main && !main.destroyed, 'the number lasts while the lost part does');
      await step(20, {});
      must(!chip(e, 'foe'), 'after hold + drain the lost part is gone');
      must(main && main.destroyed, 'and the number with it');
      must(lab() && lab().str === `${h.hp}/60`, `count: the HP numbers end on the new HP "${h.hp}/60" (got ${J(lab() && lab().str)})`);
    }
    const r = await firstHit('hero');
    if (r) { const s = '-' + r.dmg, m = texts(e).find((t) => t.str === s && t.opts.ink !== INKS.edge); must(m && m.opts.ink === (r.crit ? INKS.crit : INKS.dmg_hero) && m.y === BARS.hero[1] + BARS.hero[3] + 3, `Rowan hurt: "${s}" under his bar in ${INKS.dmg_hero} (got ${J(m && [m.opts.ink, m.y])})`); }
    else must(false, 'set-up: the rat hits Rowan');
  }
  // 2. without bar, hold, count: card V2DN's look (the number at the panel spot, the HP numbers at once, the lost part drains at once)
  {
    const { e, step, firstHit } = await fight({});
    const h = await firstHit('foe');
    if (h) {
      const main = texts(e).find((t) => t.str === '-' + h.dmg && t.opts.ink !== INKS.edge);
      must(main && main.y === 31, `no bar: the number at the panel's dmg spot, y 31 (got ${main && main.y})`);
      const lab = texts(e).find((t) => t.x === 310 && t.y === 8);
      must(lab && lab.str === `${h.hp}/60`, `no count: the HP numbers at once "${h.hp}/60" (got ${J(lab && lab.str)})`);
      const w0 = (chip(e, 'foe') || {}).w; await step(12, {}); const w1 = (chip(e, 'foe') || {}).w || 0;
      must(w0 > 0 && w1 < w0, `no hold: the lost part drains at once (${w0} -> ${w1})`);
    } else must(false, 'set-up: a hit with no link');
  }
  // 3. the content check
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ck999-'));
  for (const x of fs.readdirSync(GAME)) if (x !== 'data') fs.symlinkSync(path.join(GAME, x), path.join(tmp, x));
  fs.cpSync(path.join(GAME, 'data'), path.join(tmp, 'data'), { recursive: true });
  const lp = path.join(tmp, 'data/layouts.json'), L0 = JSON.parse(fs.readFileSync(lp, 'utf8'));
  const { loadContent } = await import(pathToFileURL(path.resolve('core/content.js')).href);
  const rd = async (p) => JSON.parse(fs.readFileSync(path.join(tmp, p), 'utf8'));
  const tryL = async (fix) => { const L = JSON.parse(J(L0)); fix(L.arena); fs.writeFileSync(lp, J(L)); try { await loadContent(rd); return null; } catch (x) { return x; } };
  const good = (A) => { A.panels.foe.hp = [310, 8]; A.panels.hero.dmg = [26, 31]; A.panels.foe.dmg = [294, 31]; A.dmg = { scale: 2, life: 0.8, drop: 4, bar: true, hold: 0.4, count: true }; A.inks.dmg_hero = '#f86040'; };
  let err = await tryL(good); must(!err, `bar, hold and count load (got ${err && err.message})`);
  err = await tryL((A) => { good(A); A.dmg.bar = 'yes'; }); must(err && err.name === 'ContentError' && /arena\.dmg\.bar/.test(err.message), `dmg.bar "yes": a ContentError naming arena.dmg.bar (got ${err && err.message})`);
  err = await tryL((A) => { good(A); A.dmg.hold = -1; }); must(err && err.name === 'ContentError' && /arena\.dmg\.hold/.test(err.message), `dmg.hold -1: a ContentError naming arena.dmg.hold (got ${err && err.message})`);
  err = await tryL((A) => { good(A); delete A.hpbar; }); must(err && err.name === 'ContentError' && /hpbar/.test(err.message), `bar/count/hold with no arena.hpbar: a ContentError (got ${err && err.message})`);
} catch (x) { failed++; console.log('FAIL step-999: ' + (x && x.stack || x)); }
if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
clearTimeout(dog);
if (failed) process.exit(1);
console.log('PASS step-999');
