// Review 77 (engine audit C7, 13 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): presses in a fight are kept, not thrown
// away. systems/arena.js cleared A, Y and a drink every step while core/arena.js ignored them during a roll's hold and the settle
// after a hit (about 4.3 s), and B was dropped when no pause was allowed. Now core/arena-input.js makeLatch keeps A and Y until a step
// can use them (expiring after about 0.3 s of steps that could have), and B until the pause is allowed; core/arena.js heroStep takes
// a drink (and a run) before Y, so a draught chosen with Y pressed is not used up with its heal dropped.
// Node only, on the repo (CINDER_ROOT, else this machine's working copy).
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const ROOT = process.env.CINDER_ROOT || '/home/moralec/Work/CinderKing';
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const imp = (p) => import(pathToFileURL(path.join(ROOT, 'engine', p)).href);
const A = await imp('core/arena.js'), inp = await imp('core/arena-input.js'), { loadContent } = await imp('core/content.js');
const { makeRng } = await imp('core/rng.js'), { newState } = await imp('core/state.js'), { derive } = await imp('core/hero.js');
const content = await loadContent(async (p) => JSON.parse(fs.readFileSync(path.join(ROOT, 'cinderking', p), 'utf8')));
const foe = content.srd.monsters.monsters.find((m) => m.id === 'thornreach-dead');
const hero = newState(content.game, content.srd.rules).hero, d = derive(hero, content.items, content.srd.rules);
const { input } = inp.arenaInput(content, { foeId: foe.id, foe, hero: { hp: d.maxHp, maxHp: d.maxHp, ac: d.ac, attack: d.attack, damage: d.damage }, dice: makeRng(7) }, hero);
const fresh = () => { const a = A.newArena(input); const f = a.foe; f.state = 'approach'; f.left = 0; f.round = 99999; f.x = a.hero.x + 200; f.y = a.hero.y; return a; };
const holdOn = (a, n) => { a.pending = { by: 'hero', hit: false, crit: false, dmg: 0 }; a.hold = n; };
must(typeof inp.makeLatch === 'function', 'core/arena-input.js exports makeLatch');
if (typeof inp.makeLatch === 'function') {
  const run = (a, L, n, keys) => { const ev = []; for (let i = 0; i < n && !a.over; i++) ev.push(...L.step(a, A.step, keys || {})); return ev; };
  // (1) A pressed during a hold swings when the hold ends
  { const a = fresh(), L = inp.makeLatch(); holdOn(a, 120); L.press('a'); const ev = run(a, L, 140);
    must(ev.some((e) => e.kind === 'swing' || e.kind === 'short'), 'A pressed during a 2 s hold swings when it ends (' + ev.map((e) => e.kind).join(',') + ')'); }
  // (2) and during the settle after a hit
  { const a = fresh(), L = inp.makeLatch(); a.settle = 100; L.press('a'); const ev = run(a, L, 120);
    must(ev.some((e) => e.kind === 'swing' || e.kind === 'short'), 'A pressed while settling swings when it ends'); }
  // (3) a press that no step can use expires after about 0.3 s (his round still running)
  { const a = fresh(), L = inp.makeLatch(); a.hero.round = 60; L.press('a'); const ev = run(a, L, 90);
    must(!ev.some((e) => e.kind === 'swing' || e.kind === 'short'), 'A pressed 1 s before his round allows a swing does not swing then'); }
  { const a = fresh(), L = inp.makeLatch(); a.hero.round = 10; L.press('a'); const ev = run(a, L, 30);
    must(ev.some((e) => e.kind === 'swing' || e.kind === 'short'), 'A pressed 0.17 s before his round allows a swing does swing'); }
  // (4) Y during a hold rolls when it ends
  if (input.dodge) { const a = fresh(), L = inp.makeLatch(); holdOn(a, 120); L.press('y'); const ev = run(a, L, 140);
    must(ev.some((e) => e.kind === 'dodge'), 'Y pressed during a hold dodges when it ends'); }
  // (5) B wanted during a hold: the menu when the pause is allowed, not before
  { const a = fresh(), L = inp.makeLatch(); holdOn(a, 60); L.press('b');
    must(!L.menu(a), 'B during the hold: no menu yet');
    run(a, L, 70);
    must(L.menu(a), 'B during the hold: the menu when the hold has ended');
    must(!L.menu(a), 'and once only'); }
  // (6) clear() drops everything (the menu opening)
  { const a = fresh(), L = inp.makeLatch(); holdOn(a, 30); L.press('a'); L.clear(); const ev = run(a, L, 60);
    must(!ev.some((e) => e.kind === 'swing' || e.kind === 'short'), 'clear() drops a kept A'); }
}
// (7) a drink and Y in one step: the draught is drunk (its heal kept), not a roll
{ const a = fresh(); a.hero.hp = 1; const ev = A.step(a, { y: true, drink: 5 });
  must(ev.some((e) => e.kind === 'drink' && e.heal === 5), 'Y and a drink in one step: the drink, heal 5 (' + ev.map((e) => e.kind).join(',') + ')'); }
// the screen uses the latch
const scr = fs.readFileSync(path.join(ROOT, 'engine/systems/arena.js'), 'utf8');
must(/makeLatch\(/.test(scr), 'systems/arena.js keeps its presses with makeLatch');
console.log(ok ? 'PASS r77-fight-presses-kept' : 'FAIL r77-fight-presses-kept');
process.exit(ok ? 0 : 1);
