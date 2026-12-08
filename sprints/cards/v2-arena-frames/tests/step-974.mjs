// step 974 (systems/arena.js: the foe's strike and recoil frames, its lunge arc and lift; Rowan's own fight frames):
//   node plans/v2-arena-frames/tests/step-974.mjs   (in the build folder; exit 0 = pass)
// Design action-battle, addendum C. A foe with frames.strike shows it while its picture lunges, and frames.recoil for RECOIL (15)
// steps once the lunge is over; its lunge arc raises the picture on the way (arc x sin(pi x k), k the lunge's own half sine), and
// lift raises it always (and the "!"). With battle.json arena.hero.frames, Rowan is drawn from them at the zoom with his feet on
// their bottom row: wind for the first 40% of his swing, then strike; drink while he drinks; hurt while he blinks; walk while he
// moves; else stand; mirrored when the foe is on his left. Without them, everything as before.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-974: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-974: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
const here = path.dirname(new URL(import.meta.url).pathname);
const J = JSON.stringify;
try {
  const { F, stage, spec } = await import(pathToFileURL(path.join(here, '_stage.mjs')).href);
  const Ar = await import(pathToFileURL(path.resolve(process.cwd(), 'systems/arena.js')).href);
  const { BODY } = await import(pathToFileURL(path.resolve(process.cwd(), 'core/arena.js')).href);
  const flush = async () => { for (let i = 0; i < 10; i++) await F.flush(); };
  const POT = 'potion-of-healing';
  const HERO = { sheet: 'assets/people/rowan-arena.png', size: [56, 46], faces: 'right', walk: [0, 1, 2, 3], stand: [4], wind: [5], strike: [6], hurt: [7], drink: [8] };
  const RAT = { sheet: 'assets/foes/arena/giant-rat.png', size: [50, 26], faces: 'right', walk: [0, 1, 2, 3], tell: [4], hurt: [7], strike: [5], recoil: [6] };
  // a stage with addendum B's layout; heroFrames / ratFrames / shape given or left out
  async function open({ heroFrames = HERO, ratFrames = RAT, shape = { arc: 10, lift: 6 }, hero = {}, swap = false } = {}) {
    const e = await stage(), L = e.content.layouts.arena, B = e.content.battle;
    L.lunge = 8; L.hpbar = { drain: 0.5, flash: 0.1 }; L.inks.chip = '#f0f0d0'; L.inks.flash = '#fffffe'; delete L.slash; delete L.float;
    B.arena.space = 30;
    if (heroFrames) B.arena.hero.frames = heroFrames;
    B.moves['giant-rat'] = { ...B.moves['giant-rat'] };
    if (ratFrames) B.moves['giant-rat'].frames = ratFrames;
    if (shape) B.moves['giant-rat'].lunge = shape;
    if (swap) { const r = B.arena.room; [r.hero, r.foe] = [r.foe, r.hero]; }
    e.content.items[POT] = { id: POT, name: 'Potion of Healing', kind: 'potion', effect: { heal: '2d4+2' } }; e.state.bag[POT] = 1;
    const ar = Ar.createArena(e);
    ar.open(spec(e, 'giant-rat', { hero: { hp: 20, maxHp: 20, ac: 14, attack: 5, damage: '1d8+3', ...hero } })); await flush();
    const sprites = e.draw.live().filter((h) => h.kind === 'sprite');
    return { e, L, B, ar, hero: sprites[0], foe: sprites[1] };
  }
  // 1. Rowan's frames at the open: the sheet, standing ready, feet on the bottom row, facing the foe on his right
  {
    const o = await open(), v = o.ar.view();
    must(o.e.screen.calls.some((c) => c.kind === 'sheet' && c.key === HERO.sheet && c.fw === 56 && c.fh === 46), `Rowan's fight sheet is loaded in 56 x 46 frames (calls ${J(o.e.screen.calls.filter((c) => c.kind === 'sheet'))})`);
    must(o.hero.key === HERO.sheet && o.hero.fr === 4, `he is drawn from it, standing ready (frame 4; got ${o.hero.key} ${o.hero.fr})`);
    must(o.hero.x === Math.round(v.hero.x - 28) && o.hero.y === Math.round(v.hero.y + BODY / 2 - 46), `his feet on the frame's bottom row at his body's foot (${Math.round(v.hero.x - 28)}, ${Math.round(v.hero.y + BODY / 2 - 46)}; got ${o.hero.x}, ${o.hero.y})`);
    must(!o.hero.flipped, 'the foe is on his right: not mirrored');
    // the swing: wind-up first, then the slash, then ready again
    o.ar.stepN(1, { a: true });
    must(o.hero.fr === 5, `just after A: the wind-up (frame 5; got ${o.hero.fr})`);
    o.ar.stepN(7);
    must(o.hero.fr === 6, `later in the swing: the slash (frame 6; got ${o.hero.fr})`);
    o.ar.stepN(10);
    must(o.hero.fr === 4, `after the swing: ready (frame 4; got ${o.hero.fr})`);
    // walking away (left): the walk frames, still facing the foe
    const seen = new Set();
    for (let i = 0; i < 24; i++) { o.ar.stepN(1, { dx: -1 }); seen.add(o.hero.fr); }
    must([...seen].every((n) => n >= 0 && n <= 3) && seen.size >= 2, `walking: the walk frames 0-3 in turn (got ${J([...seen])})`);
    must(!o.hero.flipped, 'walking away from the foe he still faces it: not mirrored');
    o.ar.close();
  }
  // 2. the foe on his left: mirrored
  {
    const o = await open({ swap: true });
    must(o.ar.view().foe.x < o.ar.view().hero.x, 'set-up: the foe starts on his left');
    must(o.hero.flipped === true, `the foe on his left: Rowan's frames are mirrored (got ${o.hero.flipped})`);
    o.ar.close();
  }
  // 3. drinking
  {
    const o = await open({ hero: { hp: 6 } });
    const ev = o.ar.stepN(1, { drink: POT });
    must(ev.some((e) => e.kind === 'drink'), `set-up: Rowan drinks (events ${J(ev)})`);
    must(o.hero.fr === 8, `while he drinks: the drink frame (8; got ${o.hero.fr})`);
    o.ar.close();
  }
  // 4. the foe: lift at the open; the "!" raised too; its strike frame and arc while it lunges; the recoil after; Rowan's hurt frame
  {
    const o = await open({ hero: { ac: 1 } });
    let v = o.ar.view();
    must(o.foe.key === RAT.sheet && o.foe.y === Math.round(v.foe.y - 6 + BODY / 2 - 26), `lift 6: the foe's picture is 6 px up (y ${Math.round(v.foe.y - 6 + BODY / 2 - 26)}; got ${o.foe.y})`);
    let ev = [], n = 0, tellSeen = false;
    while (n++ < 900 && !ev.some((e) => e.kind === 'roll' && e.by === 'foe')) {
      ev = o.ar.stepN(1, { dx: o.ar.view().foe.x - o.ar.view().hero.x > 31 ? 1 : 0 });
      const t = o.e.text.live().find((h) => h.str === o.L.tell.text && h.visible);
      if (t && !tellSeen) { tellSeen = true; const f = o.ar.view().foe;
        must(t.y === Math.round(f.y - 6 + o.L.tell.at[1]), `the "!" is raised by the lift too (y ${Math.round(f.y - 6 + o.L.tell.at[1])}; got ${t.y})`);
        must(o.foe.fr === 4, `during the tell: the wind-up (frame 4; got ${o.foe.fr})`); }
    }
    must(tellSeen, 'set-up: the foe told its strike');
    must(ev.some((e) => e.kind === 'roll' && e.by === 'foe'), 'set-up: the foe strikes');
    v = o.ar.view();
    const base = Math.round(v.foe.y - 6 + BODY / 2 - 26);
    must(o.foe.fr === 5, `as its picture lunges: the strike frame (5; got ${o.foe.fr})`);
    o.ar.stepN(2);   // the lunge's third draw of 12: k = sin(pi x 3 / 12)
    const k = Math.sin(Math.PI * 3 / 12), rise = 10 * Math.sin(Math.PI * k);
    must(Math.abs((base - o.foe.y) - rise) <= 1, `arc 10: on the way the picture is about ${rise.toFixed(1)} px up (y ${base} -> ${o.foe.y})`);
    must(o.ar.view().foe.y === v.foe.y, 'only the picture rises: the body does not');
    o.ar.stepN(3);   // the sixth draw: k = 1, at Rowan
    must(Math.abs(base - o.foe.y) <= 1, `at Rowan (the lunge's middle) it is down again (y ${base}; got ${o.foe.y})`);
    o.ar.stepN(6);   // the twelfth draw: the lunge is over
    must(o.foe.fr === 6, `when the lunge is over: the recoil frame (6; got ${o.foe.fr})`);
    must(o.foe.y === base, `back on its lift line (y ${base}; got ${o.foe.y})`);
    o.ar.stepN(13);
    must(o.foe.fr === 6, `still recoiling 14 steps on (frame 6; got ${o.foe.fr})`);
    let hurt = null;
    for (let i = 0; i < 900 && !hurt; i++) { const ev2 = o.ar.stepN(1); hurt = ev2.find((e) => e.kind === 'hurt' && e.who === 'hero'); }
    must(hurt, 'set-up: a strike hits Rowan');
    must(o.hero.fr === 7, `Rowan hit: his hurt frame (7; got ${o.hero.fr})`);
    o.ar.stepN(40);
    must(o.hero.fr === 4 || (o.hero.fr >= 0 && o.hero.fr <= 3), `after the blink: ready or walking again (got ${o.hero.fr})`);
    o.ar.close();
  }
  // 4b. the recoil ends after 15 steps
  {
    const o = await open({ hero: { ac: 1 } });
    let ev = [], n = 0;
    while (n++ < 900 && !ev.some((e) => e.kind === 'roll' && e.by === 'foe')) ev = o.ar.stepN(1, { dx: o.ar.view().foe.x - o.ar.view().hero.x > 31 ? 1 : 0 });
    o.ar.stepN(11 + 15);
    const f = o.ar.view().foe;
    must(f.state === 'tell' || o.foe.fr !== 6, `15 steps after the lunge the recoil is over (frame ${o.foe.fr}, state ${f.state})`);
    o.ar.close();
  }
  // 5. without Rowan's frames, and a foe without strike, recoil or lunge shape: as before
  {
    const { strike, recoil, ...old } = RAT;
    const o = await open({ heroFrames: null, ratFrames: old, shape: null, hero: { ac: 1 } }), cast = o.e.content.cast, v = o.ar.view();
    must(o.hero.key !== HERO.sheet && o.hero.fr === cast.frame.stand[v.hero.face], `no hero frames: his overworld sprite, standing (frame ${cast.frame.stand[v.hero.face]}; got ${o.hero.key} ${o.hero.fr})`);
    must(o.foe.y === Math.round(v.foe.y + BODY / 2 - 26), `no lift: the foe on the ground (y ${Math.round(v.foe.y + BODY / 2 - 26)}; got ${o.foe.y})`);
    let ev = [], n = 0;
    while (n++ < 900 && !ev.some((e) => e.kind === 'roll' && e.by === 'foe')) ev = o.ar.stepN(1, { dx: o.ar.view().foe.x - o.ar.view().hero.x > 31 ? 1 : 0 });
    const base = o.foe.y; o.ar.stepN(2);
    must([0, 1, 2, 3].includes(o.foe.fr), `no strike frames: its walk frames while it lunges, as before (got ${o.foe.fr})`);
    must(o.foe.y === base, `no arc: the picture stays on its line (y ${base}; got ${o.foe.y})`);
    o.ar.close();
  }
} catch (x) { failed++; console.log(`FAIL step-974: ${x && x.stack || x}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-974' : 'PASS step-974'); process.exit(failed ? 1 : 0);
