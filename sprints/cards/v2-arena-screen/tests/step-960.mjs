// step 960 (systems/arena.js: the fight's input and its first picture): node plans/v2-arena-screen/tests/step-960.mjs   (in the build folder)
// Design action-battle, piece 5: arenaInput(content, spec) builds core/arena.js newArena's input from the data (both sides take
// battle.json arena.round; the foe's moves are moves.default with moves[foeId] over it, without frames; the picture is
// arenas.bosses[foeId], else arenas[backdrop], else arenas.default). createArena(engine).open(spec) draws the picture once at
// (0, 0), Rowan's sprite and the foe (its frames, else its still portrait) on the start spots, and the two HP bars.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-960: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-960: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
const here = path.dirname(new URL(import.meta.url).pathname);
const J = JSON.stringify;
try {
  const { F, stage, spec } = await import(pathToFileURL(path.join(here, '_stage.mjs')).href);
  const Ar = await import(pathToFileURL(path.resolve(process.cwd(), 'systems/arena.js')).href);
  const { newArena } = await import(pathToFileURL(path.resolve(process.cwd(), 'core/arena.js')).href);
  must(typeof Ar.arenaInput === 'function' && typeof Ar.createArena === 'function', 'systems/arena.js exports arenaInput and createArena');
  const e = await stage(), C = e.content, A = C.battle.arena, MV = C.battle.moves, L = C.layouts.arena;
  // 1. arenaInput, pure
  const s = spec(e, 'rat'), r = Ar.arenaInput(C, s);
  must(J(r.input.room) === J(A.room), `the room is battle.json arena.room (got ${J(r.input.room)})`);
  must(r.input.hero.moves.round === A.round && r.input.foe.moves.round === A.round, `both sides take arena.round, ${A.round} (got ${r.input.hero.moves.round}, ${r.input.foe.moves.round})`);
  must(J(r.input.hero.moves) === J({ ...A.hero, round: A.round }), `the hero's moves are arena.hero and the round (got ${J(r.input.hero.moves)})`);
  must(r.input.hero.hp === 20 && r.input.hero.ac === 14 && r.input.hero.attack === 5 && r.input.hero.damage === '1d8+3', 'the hero\'s numbers are the spec\'s');
  const { frames, ...ratOwn } = MV.rat;
  // addendum G: numbers the data leaves out come from the foe's stats (chase, overreach here); the written ones win: compare those
  const written = (m, w) => J(Object.fromEntries(Object.keys(w).map((k) => [k, m[k]])));
  must(written(r.input.foe.moves, { ...MV.default, ...ratOwn, round: A.round }) === J({ ...MV.default, ...ratOwn, round: A.round }), `the rat's moves are default with its own over them, no frames (got ${J(r.input.foe.moves)})`);
  must(J(r.frames) === J(MV.rat.frames), 'the rat\'s frames are given apart');
  must(r.input.foe.hp === s.foe.hp && r.input.foe.ac === s.foe.ac && J(r.input.foe.attacks) === J(s.foe.attacks), 'the foe\'s HP, AC and attacks are the SRD monster\'s');
  must(r.input.dice === s.dice && r.input.boss === false && r.input.flee === A.flee, 'the spec\'s dice, boss false, arena.flee');
  const gr = Ar.arenaInput(C, spec(e, 'giant-rat', { boss: true, backdrop: 'cellar' }));
  must(written(gr.input.foe.moves, { ...MV.default, ...MV['giant-rat'], round: A.round }) === J({ ...MV.default, ...MV['giant-rat'], round: A.round }) && gr.frames === null, 'the giant rat: default with speed and reach over it; no frames');
  must(gr.input.boss === true, 'a boss spec gives boss: true');
  const pic = (foeId, backdrop) => Ar.arenaInput(C, spec(e, foeId, { backdrop })).picture;
  must(pic('giant-rat', 'cellar') === 'assets/arenas/giant-rat.png', `a foe with its own boss picture gets it, whatever the backdrop (got ${pic('giant-rat', 'cellar')})`);
  must(pic('rat', 'cellar') === 'assets/arenas/cellar.png', `the backdrop's picture (got ${pic('rat', 'cellar')})`);
  must(pic('rat', 'swamp') === 'assets/arenas/default.png' && pic('rat', null) === 'assets/arenas/default.png', 'a backdrop with no picture, or none: arenas.default');
  must(pic('bat', 'bosses') === 'assets/arenas/default.png', 'the backdrop name "bosses" is not a picture: arenas.default');
  // addendum G (approved 9 Dec): with no moves the numbers come from the foe's stats, so arenaInput no longer throws for it
  must(newArena(r.input) && newArena(gr.input), 'set-up: core/arena.js newArena takes both inputs');
  // 2. open: the rat, with frames, in the cellar
  const ar = Ar.createArena(e); let result = null;
  ar.open(spec(e, 'rat', { backdrop: 'cellar' })).then((v) => { result = v; });
  for (let i = 0; i < 10; i++) await F.flush();
  const live = e.draw.live(), first = live[0];
  must(first && first.kind === 'image' && first.key === 'assets/arenas/cellar.png' && first.x === 0 && first.y === 0 && first.layer === L.layer, `the picture is drawn first, at (0, 0), on "${L.layer}" (got ${J(first)})`);
  must(e.draw.all.filter((d) => d.kind === 'image' && d.key === 'assets/arenas/cellar.png').length === 1, 'the picture is drawn once');
  must(e.screen.calls.some((c) => c.kind === 'image' && c.key === 'assets/arenas/cellar.png'), 'the picture is loaded before it is drawn');
  const v = ar.view();
  must(v && v.hero.x === A.room.hero[0] && v.hero.y === A.room.hero[1] && v.foe.x === A.room.foe[0] && v.foe.y === A.room.foe[1], `view(): the two bodies on the start spots (got ${J(v && [v.hero, v.foe])})`);
  must(v.hero.hp === 20 && v.foe.hp === s.foe.hp && v.over === null && v.steps === 0, 'view(): HP, not over, no step yet');
  const cast = C.cast, sheet = cast.hero.sheets['rowan-0'], hs = L.hero.scale;
  const hero = live.find((d) => d.kind === 'sprite' && d.key === sheet);
  must(hero && hero.fr === cast.frame.stand.right, `Rowan stands facing right, towards the foe (frame ${cast.frame.stand.right}; got ${hero && hero.fr})`);
  must(hero && hero.x === A.room.hero[0] - cast.frame.w * hs / 2 && hero.y === A.room.hero[1] + 6 - cast.frame.feet * hs, `Rowan's feet on his spot: drawn at ${A.room.hero[0] - cast.frame.w * hs / 2},${A.room.hero[1] + 6 - cast.frame.feet * hs} (got ${hero && [hero.x, hero.y]})`);
  must(hero && hero.opts && hero.opts.scale === hs, `Rowan at layouts.arena.hero.scale, ${hs}`);
  const foe = live.find((d) => d.kind === 'sprite' && d.key === MV.rat.frames.sheet);
  must(e.screen.calls.some((c) => c.kind === 'sheet' && c.key === MV.rat.frames.sheet && c.fw === 32 && c.fh === 32), 'the rat\'s frame sheet is loaded at its frame size');
  must(foe && foe.fr === MV.rat.frames.walk[0] && foe.x === A.room.foe[0] - 16 && foe.y === A.room.foe[1] + 6 - 32, `the rat's first walk frame stands on its spot, its feet at the body's foot (got ${J(foe && [foe.fr, foe.x, foe.y])})`);
  const bars = live.filter((d) => d.kind === 'rect' && d.layer === L.layer);
  for (const [k, b] of Object.entries(L.bars)) must(bars.some((d) => d.x === b[0] && d.y === b[1] && d.w === b[2] && d.h === b[3]), `the ${k}'s HP bar at ${J(b)}`);
  must(e.input.top() && e.input.top().name === 'battle', 'the arena\'s input mode, named "battle" as the menu battle\'s is, is on top');
  must(result === null, 'open() is still waiting (the fight is not over)');
  let again = null; try { await ar.open(spec(e, 'bat')); } catch (x) { again = x; }
  must(again, 'a second open() while one is open throws');
  ar.close();
  must(e.draw.live().length === 0 && e.text.live().length === 0, `close() takes everything down (left: ${e.draw.live().length} pictures, ${e.text.live().length} texts)`);
  must(e.input.top() && e.input.top().name === 'walk', 'close() pops the arena\'s mode');
  must(ar.view() === null, 'view() is null when no fight is open');
  // 3. the bat: no frames, its still portrait from battle.json portraits at layouts.arena.foe.scale
  ar.open(spec(e, 'bat')); for (let i = 0; i < 10; i++) await F.flush();
  const P = C.battle.portraits, fsc = L.foe.scale, bat = e.draw.live().find((d) => d.kind === 'sprite' && d.key === P.sheet);
  must(bat && bat.fr === P.monsters.bat.frame && bat.opts.scale === fsc, `the bat is its portrait, frame ${P.monsters.bat.frame}, scale ${fsc} (got ${J(bat && [bat.fr, bat.opts])})`);
  must(bat && bat.x === A.room.foe[0] - P.size * fsc / 2 && bat.y === A.room.foe[1] + 6 - P.size * fsc, `the bat's portrait stands on its spot (got ${J(bat && [bat.x, bat.y])})`);
  must(e.draw.live().find((d) => d.kind === 'image').key === 'assets/arenas/default.png', 'no backdrop: arenas.default');
  ar.close();
} catch (x) { failed++; console.log(`FAIL step-960: ${x && x.stack || x}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-960' : 'PASS step-960'); process.exit(failed ? 1 : 0);
