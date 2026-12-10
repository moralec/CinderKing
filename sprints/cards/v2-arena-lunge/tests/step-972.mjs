// step 972 (systems/arena.js: the lunges, the HP bars' drain and fill, no slash or floating numbers unless the layout has them):
//   node plans/v2-arena-lunge/tests/step-972.mjs   (in the build folder; exit 0 = pass)
// Design action-battle, addendum B, changes 1 and 4. With layouts arena lunge: Rowan's picture slides forward lunge room pixels
// and back over his swing (a half sine, one step a draw); at the foe's roll its picture slides to Rowan (max(lunge, distance -
// space)) and back over HOLD - SHOW steps. The slash bar only with layouts arena slash; the floating numbers only with float.
// With hpbar: a hit sets the bar at once and a chip in inks.chip covers the lost part, shrinking to nothing over hpbar.drain; the
// panel flashes in inks.flash (alpha 0.5) for hpbar.flash; a draught fills from the old end in inks.heal, and the bar takes its
// new value when the fill is done.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-972: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-972: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
const here = path.dirname(new URL(import.meta.url).pathname);
const J = JSON.stringify;
try {
  const { F, stage, spec } = await import(pathToFileURL(path.join(here, '_stage.mjs')).href);
  const Ar = await import(pathToFileURL(path.resolve(process.cwd(), 'systems/arena.js')).href);
  const { HOLD } = await import(pathToFileURL(path.resolve(process.cwd(), 'core/arena.js')).href);
  const flush = async () => { for (let i = 0; i < 10; i++) await F.flush(); };
  const PANELS = { hero: { panel: [4, 4, 150, 24], name: [10, 8], hp: [148, 8] }, foe: { panel: [166, 4, 150, 24], name: [172, 8] } };
  const POT = 'potion-of-healing';
  const ink = (s) => parseInt(s.slice(1), 16);
  // a stage with addendum B's layout (no slash, no float) unless `old` keeps them
  async function open(foeId, { old = false, hero = {}, space = 30 } = {}) {
    const e = await stage(), L = e.content.layouts.arena;
    Object.assign(L, { panels: PANELS }); L.inks.text = '#f8f8e8';
    L.inks.dmg = '#e0e0e1';   // its own ink here, so a floating number can be told from the die's face
    if (!old) { L.lunge = 8; L.hpbar = { drain: 0.5, flash: 0.1 }; L.inks.chip = '#f0f0d0'; L.inks.flash = '#fffffe'; delete L.slash; delete L.float; }
    e.content.battle.arena.space = space;
    e.content.items[POT] = { id: POT, name: 'Potion of Healing', kind: 'potion', effect: { heal: '2d4+2' } }; e.state.bag[POT] = 1;
    const ar = Ar.createArena(e); let result = null;
    ar.open(spec(e, foeId, { hero: { hp: 20, maxHp: 20, ac: 14, attack: 5, damage: '1d8+3', ...hero } })).then((v) => { result = v; }); await flush();
    const sprites = e.draw.live().filter((h) => h.kind === 'sprite');
    return { e, L, ar, hero: sprites[0], foe: sprites[1], over: () => result };
  }
  // 1. Rowan's lunge: forward 8 at the peak (step 7 of 15, room pixels at zoom 1), back at the end; no slash rect
  {
    const o = await open('giant-rat'), x0 = o.hero.x, rects0 = o.e.draw.live().filter((h) => h.kind === 'rect').length;
    must(o.ar.view().hero.face === 'right', 'set-up: Rowan faces the foe, to the right');
    const ev = o.ar.stepN(1, { a: true });
    must(ev.some((e) => e.kind === 'short' || e.kind === 'swing'), `set-up: A swings (events ${J(ev)})`);
    const slashes = o.e.draw.live().filter((h) => h.kind === 'rect' && h.colour === ink('#ffffff'));
    must(slashes.length === 0, `no slash bar without layouts arena slash (rects ${J(slashes.map((h) => [h.x, h.y, h.w, h.h]))})`);
    o.ar.stepN(6);
    must(o.hero.x === x0 + 8, `at the peak of the swing (7 steps of 15) Rowan's picture is 8 px forward (x ${x0} -> ${o.hero.x})`);
    must(o.ar.view().hero.x === 60, `only the picture moves: his body stays at 60 (got ${o.ar.view().hero.x})`);
    o.ar.stepN(8);
    must(o.hero.x === x0, `at the swing's end it is back (x ${o.hero.x}, was ${x0})`);
    o.ar.close();
  }
  // 1b. with the old layout (slash, no lunge): the slash bar is drawn and the picture does not move
  {
    const o = await open('giant-rat', { old: true }), x0 = o.hero.x;
    o.ar.stepN(1, { a: true });
    const slashes = o.e.draw.live().filter((h) => h.kind === 'rect' && h.colour === ink(o.L.inks.slash));
    must(slashes.length === 1, `the old layout keeps its slash bar (got ${slashes.length})`);
    o.ar.stepN(6); must(o.hero.x === x0, `no lunge without layouts arena lunge (x ${x0} -> ${o.hero.x})`);
    o.ar.close();
  }
  // 2. the foe's lunge at its roll, the chip and the flash on a hit, no floating number
  {
    const o = await open('giant-rat', { hero: { ac: 1 } });
    let fx0 = null, ev = [], n = 0;
    while (n++ < 900 && !ev.some((e) => e.kind === 'roll' && e.by === 'foe')) { fx0 = o.foe.x; ev = o.ar.stepN(1, { dx: o.ar.view().foe.x - o.ar.view().hero.x > 31 ? 1 : 0 }); }
    must(ev.some((e) => e.kind === 'roll' && e.by === 'foe'), 'set-up: the foe strikes');
    const v = o.ar.view(), dist = Math.abs(v.foe.x - v.hero.x), px = Math.max(8, dist - 30);
    o.ar.stepN(5);   // its lunge: 6 draws of HOLD - SHOW = 12: the peak
    must(Math.abs((fx0 - o.foe.x) - px) <= 1, `mid-hold the foe's picture is about ${px.toFixed(1)} px towards Rowan (x ${fx0} -> ${o.foe.x})`);
    must(o.ar.view().foe.x === v.foe.x, 'only the picture moves: its body stays');
    o.ar.stepN(6);
    must(Math.abs(o.foe.x - fx0) <= 1, `by the word it is back (x ${o.foe.x}, was ${fx0})`);
    // the foe's strikes until one hits Rowan (AC 1: all but a natural 1)
    let hpBefore = o.ar.view().hero.hp, hurt = null;
    for (let i = 0; i < 900 && !hurt; i++) { const ev2 = o.ar.stepN(1); hurt = ev2.find((e) => e.kind === 'hurt' && e.who === 'hero'); if (!hurt && ev2.some((e) => e.kind === 'roll')) hpBefore = o.ar.view().hero.hp; }
    must(hurt && hurt.who === 'hero', `set-up: the strike hits Rowan (got ${J(hurt)})`);
    const [bx, by, bw, bh] = o.L.bars.hero, fw = (hp) => Math.round(bw * hp / 20);
    const chip = () => o.e.draw.live().filter((h) => h.kind === 'rect' && h.colour === ink('#f0f0d0'));
    const fill = () => o.e.draw.live().filter((h) => h.kind === 'rect' && h.colour === ink(o.L.inks.hp) && h.x === bx && h.y === by);
    must(fill().length === 1 && fill()[0].w === fw(hurt.hp), `the bar shows the new HP at once (${fw(hurt.hp)} px; got ${J(fill().map((h) => h.w))})`);
    const c0 = chip();
    must(c0.length === 1 && c0[0].x === bx + fw(hurt.hp) && c0[0].y === by && c0[0].h === bh && c0[0].w > 0 && c0[0].w <= fw(hpBefore) - fw(hurt.hp),
      `a light chip covers the lost part, from the new end (x ${bx + fw(hurt.hp)}, at most ${fw(hpBefore) - fw(hurt.hp)} wide; got ${J(c0.map((h) => [h.x, h.y, h.w, h.h]))})`);
    const flashes = () => o.e.draw.live().filter((h) => h.kind === 'rect' && h.colour === ink('#fffffe'));
    must(flashes().length === 1 && J([flashes()[0].x, flashes()[0].y, flashes()[0].w, flashes()[0].h]) === J(PANELS.hero.panel) && flashes()[0].alpha === 0.5,
      `Rowan's panel flashes (a rect over [4, 4, 150, 24], alpha 0.5; got ${J(flashes().map((h) => [h.x, h.y, h.w, h.h, h.alpha]))})`);
    const floats = o.e.text.all.filter((t) => t.opts.ink === '#e0e0e1');
    must(floats.length === 0, `no floating damage number without layouts arena float (got ${J(floats.map((t) => t.str))})`);
    const w1 = c0[0].w; o.ar.stepN(10);
    must(chip().length === 1 && chip()[0].w < w1, `the chip shrinks (${w1} -> ${chip().length ? chip()[0].w : 'gone'})`);
    must(flashes().length === 0, 'the flash is over after 0.1 s (6 steps)');
    o.ar.stepN(25);
    must(chip().length === 0, `after 0.5 s (30 steps) the chip is gone (got ${chip().length})`);
    o.ar.close();
  }
  // 3. a draught fills the bar from its old end
  {
    const o = await open('giant-rat', { hero: { hp: 6 } });
    const [bx, by, bw, bh] = o.L.bars.hero, fw = (hp) => Math.round(bw * hp / 20);
    const fill = () => o.e.draw.live().filter((h) => h.kind === 'rect' && h.colour === ink(o.L.inks.hp) && h.x === bx && h.y === by);
    const heal = () => o.e.draw.live().filter((h) => h.kind === 'rect' && h.colour === ink(o.L.inks.heal));
    const ev = o.ar.stepN(1, { drink: POT }), d = ev.find((e) => e.kind === 'drink');
    must(d && d.heal > 0, `set-up: Rowan drinks (events ${J(ev)})`);
    must(fill().length === 1 && fill()[0].w === fw(6), `the bar still shows the old HP (${fw(6)} px; got ${J(fill().map((h) => h.w))})`);
    o.ar.stepN(14);
    const g = heal();
    must(g.length === 1 && g[0].x === bx + fw(6) && g[0].w > 0 && g[0].w < fw(d.hp) - fw(6), `half way, a heal-ink part grows from the old end (x ${bx + fw(6)}; got ${J(g.map((h) => [h.x, h.w]))})`);
    must(!o.e.text.all.some((t) => t.str === '+' + d.heal), 'no floating +heal without layouts arena float');
    o.ar.stepN(20);
    must(heal().length === 0 && fill().length === 1 && fill()[0].w === fw(d.hp), `when it is full the bar shows the new HP (${fw(d.hp)} px; got ${J(fill().map((h) => h.w))}, heal parts ${heal().length})`);
    o.ar.close();
  }
} catch (x) { failed++; console.log(`FAIL step-972: ${x && x.stack || x}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-972' : 'PASS step-972'); process.exit(failed ? 1 : 0);
