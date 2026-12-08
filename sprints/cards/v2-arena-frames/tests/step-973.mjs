// step 973 (systems/arena.js arenaInput: the foe's lunge shape and Rowan's frames go to the drawing; core/content.js: their checks):
//   node plans/v2-arena-frames/tests/step-973.mjs   (in the build folder; exit 0 = pass)
// Design action-battle, addendum C. arenaInput returns lunge {arc, lift} (moves.default under moves[foeId], each 0 when left out)
// and heroFrames (battle.json arena.hero.frames, else null); neither reaches the rules (input.foe.moves has no lunge or frames,
// input.hero.moves no frames). content.js checks moves.<id>.frames strike and recoil (lists of frame numbers, when there),
// moves.<id>.lunge (an object; arc a number; lift a number, 0 or more) and arena.hero.frames (sheet, size, and the lists stand,
// walk, wind, strike, hurt, drink; faces "left" or "right" when there); each failure a ContentError naming its field.
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-973: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-973: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
const imp = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
const copy = (x) => JSON.parse(JSON.stringify(x));
const J = JSON.stringify;
try {
  const { arenaInput } = await imp('systems/arena.js'); const { makeRng } = await imp('core/rng.js');
  const HF = { sheet: 'assets/people/rowan-arena.png', size: [56, 46], faces: 'right', walk: [0, 1, 2, 3], stand: [4], wind: [5], strike: [6], hurt: [7], drink: [8] };
  const FF = { sheet: 'assets/foes/arena/wolf.png', size: [58, 30], faces: 'right', walk: [0, 1, 2, 3], tell: [4], hurt: [6], strike: [5], recoil: [6] };
  const ARENA = { round: 1.3, flee: 0.6, room: { w: 160, h: 32, wall: 4, hero: [10, 20], foe: [150, 20] }, hero: { speed: 90, reach: 34, swing: 0.25 } };
  const MOVES = { default: { speed: 40, reach: 26, enter: 0.6, tell: 0.5, recover: 0.6, bold: 4 } };
  const content = (hero, moves) => ({ battle: { arena: { ...copy(ARENA), hero: { ...ARENA.hero, ...hero } }, moves: { ...copy(MOVES), ...copy(moves) } },
    backdrops: { arenas: { default: { picture: 'assets/arenas/default.png' } } } });
  const spec = () => ({ foeId: 'wolf', foe: { id: 'wolf', hp: 10, ac: 12, attacks: [{ bonus: 3, damage: '1d6' }], speed: { walk: 40 } }, hero: { hp: 20, maxHp: 20, ac: 14, attack: 5, damage: '1d8+3' }, dice: makeRng(1), boss: false, backdrop: null });
  // 1. arenaInput
  let b = arenaInput(content({ frames: HF }, { wolf: { frames: FF, lunge: { arc: 13 } } }), spec());
  must(J(b.lunge) === J({ arc: 13, lift: 0 }), `the wolf's lunge shape, lift 0 when left out (got ${J(b.lunge)})`);
  must(J(b.heroFrames) === J(HF), `Rowan's frames from arena.hero.frames (got ${J(b.heroFrames)})`);
  must(J(b.frames) === J(FF), `the foe's frames as before (got ${J(b.frames)})`);
  must(!('lunge' in b.input.foe.moves) && !('frames' in b.input.foe.moves), `the rules get neither lunge nor frames (foe moves ${J(b.input.foe.moves)})`);
  must(!('frames' in b.input.hero.moves) && b.input.hero.moves.reach === 34 && b.input.hero.moves.round === 1.3, `Rowan's moves without frames, the rest as before (${J(b.input.hero.moves)})`);
  b = arenaInput(content({}, { default: { ...MOVES.default, lunge: { lift: 4 } } }), spec());
  must(J(b.lunge) === J({ arc: 0, lift: 4 }), `moves.default's lunge counts under the foe's own (got ${J(b.lunge)})`);
  must(b.heroFrames === null, `no arena.hero.frames: heroFrames null (got ${J(b.heroFrames)})`);
  b = arenaInput(content({}, {}), spec());
  must(J(b.lunge) === J({ arc: 0, lift: 0 }), `no lunge anywhere: arc 0, lift 0 (got ${J(b.lunge)})`);
  // 2. the checks (the engine's sample game, with an arena added)
  const Ct = await imp('core/content.js');
  const ROOT = path.resolve(process.cwd(), 'test/sample-game'), rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
  const g0 = rd('data/game.json'), F = g0.files, b0 = rd(F.battle);
  const load = (edit) => { const bb = copy(b0); bb.arena = copy(ARENA); bb.moves = copy(MOVES); if (edit) edit(bb);
    const over = { [F.battle]: bb }; return Ct.loadContent(async (p) => (p in over ? copy(over[p]) : rd(p))); };
  const loads = async (label, edit) => { try { await load(edit); } catch (x) { must(false, `${label}: should load, threw ${x && x.message}`); } };
  const fails = async (label, edit, field) => { let err = null; try { await load(edit); } catch (x) { err = x; }
    must(err && err.name === 'ContentError', `${label}: a ContentError (got ${err ? err.name + ': ' + err.message : 'no error'})`);
    if (err) must(err.message.includes(field) && err.message.includes(F.battle), `${label}: the message names ${F.battle} and ${field} (got ${err.message})`); };
  await loads('no new fields', null);
  await loads('all the new fields', (bb) => { bb.arena.hero.frames = copy(HF); bb.moves.wolf = { frames: copy(FF), lunge: { arc: -11, lift: 17 } }; });
  await loads('a foe with the old three lists only', (bb) => { const { strike, recoil, ...old } = FF; bb.moves.wolf = { frames: old }; });
  await loads('lunge with arc only', (bb) => { bb.moves.wolf = { lunge: { arc: 9 } }; });
  for (const [label, edit, field] of [
    ['strike empty', (bb) => { bb.moves.wolf = { frames: { ...FF, strike: [] } }; }, 'moves.wolf.frames.strike'],
    ['recoil a word', (bb) => { bb.moves.wolf = { frames: { ...FF, recoil: 'six' } }; }, 'moves.wolf.frames.recoil'],
    ['walk missing (as before)', (bb) => { const { walk, ...f } = FF; bb.moves.wolf = { frames: f }; }, 'moves.wolf.frames.walk'],
    ['foe faces up (as before)', (bb) => { bb.moves.wolf = { frames: { ...FF, faces: 'up' } }; }, 'moves.wolf.frames.faces'],
    ['lunge a number', (bb) => { bb.moves.wolf = { lunge: 13 }; }, 'moves.wolf.lunge'],
    ['lunge arc a word', (bb) => { bb.moves.wolf = { lunge: { arc: 'high' } }; }, 'moves.wolf.lunge.arc'],
    ['lunge lift below 0', (bb) => { bb.moves.wolf = { lunge: { lift: -1 } }; }, 'moves.wolf.lunge.lift'],
    ['hero frames a list', (bb) => { bb.arena.hero.frames = []; }, 'arena.hero.frames'],
    ['hero frames without wind', (bb) => { const { wind, ...f } = HF; bb.arena.hero.frames = f; }, 'arena.hero.frames.wind'],
    ['hero frames drink empty', (bb) => { bb.arena.hero.frames = { ...HF, drink: [] }; }, 'arena.hero.frames.drink'],
    ['hero frames size [0, 46]', (bb) => { bb.arena.hero.frames = { ...HF, size: [0, 46] }; }, 'arena.hero.frames.size'],
    ['hero frames no sheet', (bb) => { const { sheet, ...f } = HF; bb.arena.hero.frames = f; }, 'arena.hero.frames.sheet'],
    ['hero frames faces up', (bb) => { bb.arena.hero.frames = { ...HF, faces: 'up' }; }, 'arena.hero.frames.faces'],
  ]) await fails(label, edit, field);
} catch (x) { failed++; console.log(`FAIL step-973: ${x && x.stack || x}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-973' : 'PASS step-973'); process.exit(failed ? 1 : 0);
