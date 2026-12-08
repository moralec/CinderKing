// step 975 (core/arena.js: the roll's hold from the input; systems/arena.js arenaInput: battle.json arena.hold; core/content.js: the
// checks of addendum D's fields):   node plans/v2-arena-feel/tests/step-975.mjs   (in the build folder; exit 0 = pass)
// Design action-battle, addendum D. newArena takes `hold`, the steps a roll holds the fight still (a whole number, at least HOLD;
// left out, HOLD) and keeps it as a.holdLen; every roll holds that long. arenaInput turns arena.hold (seconds) into steps, never
// fewer than HOLD. content.js checks battle.json arena.hold and layouts.json arena intro, sounds, win, roll, word and shake.
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-975: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-975: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
const imp = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
const copy = (x) => JSON.parse(JSON.stringify(x));
const J = JSON.stringify;
try {
  const { arenaInput } = await imp('systems/arena.js'); const { makeRng } = await imp('core/rng.js');
  const R = await imp('core/arena.js');
  const ARENA = { round: 1.3, flee: 0.6, room: { w: 160, h: 32, wall: 4, hero: [10, 20], foe: [150, 20] }, hero: { speed: 90, reach: 34, swing: 0.25 } };
  const MOVES = { default: { speed: 40, reach: 26, enter: 0.6, tell: 0.5, recover: 0.6, bold: 4 } };
  const content = (arena) => ({ battle: { arena: { ...copy(ARENA), ...arena }, moves: copy(MOVES) }, backdrops: { arenas: { default: { picture: 'assets/arenas/default.png' } } } });
  const spec = () => ({ foeId: 'wolf', foe: { id: 'wolf', hp: 30, ac: 1, attacks: [{ bonus: 3, damage: '1d6' }], speed: { walk: 40 } }, hero: { hp: 20, maxHp: 20, ac: 14, attack: 5, damage: '1d8+3' }, dice: makeRng(1), boss: false, backdrop: null });
  // 1. arenaInput
  must(arenaInput(content({ hold: 1.1 }), spec()).input.hold === 66, `arena.hold 1.1 s: input.hold 66 steps (got ${arenaInput(content({ hold: 1.1 }), spec()).input.hold})`);
  must(arenaInput(content({ hold: 0.32 }), spec()).input.hold === R.HOLD, `arena.hold 0.32 s: HOLD's ${R.HOLD} steps`);
  must(!('hold' in arenaInput(content({}), spec()).input), 'no arena.hold: no input.hold');
  // 2. newArena
  const input = (hold) => { const b = arenaInput(content(hold === undefined ? {} : { hold }), spec()).input; return b; };
  must(R.newArena(input()).holdLen === R.HOLD, `no hold: holdLen HOLD (got ${R.newArena(input()).holdLen})`);
  must(R.newArena(input(1.1)).holdLen === 66, `hold 66: holdLen 66 (got ${R.newArena(input(1.1)).holdLen})`);
  for (const bad of [10, 19.5, 'long', -1]) {
    let err = null; try { R.newArena({ ...input(), hold: bad }); } catch (x) { err = x; }
    must(err && /hold/.test(err.message), `hold ${J(bad)}: newArena throws naming the hold (got ${err ? err.message : 'no error'})`);
  }
  // 3. every roll holds holdLen steps: from the roll until the blow lands
  for (const hold of [undefined, 1.1]) {
    const a = R.newArena(input(hold)); let rolls = 0;
    for (let n = 0; n < 3000 && rolls < 3 && !a.over; n++) {
      const ev = R.step(a, { dx: Math.abs(a.foe.x - a.hero.x) > 30 ? 1 : 0, dy: 0, a: true });
      if (ev.some((e) => e.kind === 'roll')) {
        rolls++; let held = 0;
        while (a.hold > 0) { must(R.step(a, { dx: 1, dy: 0, a: true }).every((e) => e.kind !== 'roll'), 'no roll during a hold'); held++; }
        must(held === a.holdLen, `hold ${J(hold)}: a roll holds ${a.holdLen} steps (got ${held})`);
      }
    }
    must(rolls >= 1, `hold ${J(hold)}: set-up, a roll happened`);
  }
  // 4. the checks (the engine's sample game, with an arena added)
  const Ct = await imp('core/content.js');
  const ROOT = path.resolve(process.cwd(), 'test/sample-game'), rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
  const g0 = rd('data/game.json'), F = g0.files;
  const SOUNDS = { alert: 'a-alert', swing: 'a-swing', foe: 'a-foe', dice: 'a-dice', hit: 'a-hit', miss: 'a-miss', crit: 'a-crit', drink: 'a-drink', win: 'a-win', reward: 'a-blip', lose: 'a-lose' };
  const LAY = { inks: { text: '#f8f8e8', face: '#f8f8e8', number: '#141810', nat20: '#a05a00', total: '#f8d048', ac: '#c8d0c0', edge: '#141810', hit: '#f8f8e8', miss: '#a0a0a0', crit: '#f8d048' },
    intro: { flashes: 3, flash: 0.08, bars: 0.3 }, sounds: copy(SOUNDS), win: { blink: 0.6, fade: 0.35, pause: 0.8, fanfare: 0.7, gap: 0.35, hold: 1.8, out: 0.3 },
    roll: { at: [-25, -130], scale: 2, face_scale: 1, picture: { sheet: 'assets/arenas/d20.png', size: [51, 52], tumble: [0, 1, 2, 3, 4, 5], face: [6], nat20: [7], face_at: [26, 23], nat20_at: [26, 24] } },
    word: { at: [160, 30], scale: 5, life: 0.7, grow: 0.1 }, shake: { px: 3, time: 0.3 } };
  const load = (edit) => {
    const bb = rd(F.battle); bb.arena = copy(ARENA); bb.moves = copy(MOVES);
    const ll = rd(F.layouts); ll.arena = copy(LAY);
    const au = rd(F.audio); au.sounds = { ...(au.sounds || {}) }; for (const v of Object.values(SOUNDS)) au.sounds[v] = 'assets/sfx/' + v + '.ogg';
    const tt = rd(F.texts);
    if (edit) edit({ battle: bb, layouts: ll, audio: au, texts: tt, L: ll.arena });
    const over = { [F.battle]: bb, [F.layouts]: ll, [F.audio]: au, [F.texts]: tt };
    return Ct.loadContent(async (p) => (p in over ? copy(over[p]) : rd(p)));
  };
  const loads = async (label, edit) => { try { await load(edit); } catch (x) { must(false, `${label}: should load, threw ${x && x.message}`); } };
  const fails = async (label, edit, field, file) => { let err = null; try { await load(edit); } catch (x) { err = x; }
    must(err && err.name === 'ContentError', `${label}: a ContentError (got ${err ? err.name + ': ' + err.message : 'no error'})`);
    if (err) must(err.message.includes(field) && err.message.includes(file), `${label}: the message names ${file} and ${field} (got ${err.message})`); };
  await loads('all the new fields', null);
  await loads('none of the new fields', (d) => { for (const k of ['intro', 'sounds', 'win', 'roll', 'word', 'shake']) delete d.L[k]; });
  await loads('the roll as a box, not a picture', (d) => { delete d.L.roll.picture; d.L.roll.size = 28; });
  await loads('a picture without nat20 and nat20_at', (d) => { delete d.L.roll.picture.nat20; delete d.L.roll.picture.nat20_at; });
  await loads('sounds for some moments only', (d) => { d.L.sounds = { hit: 'a-hit' }; });
  await loads('battle arena.hold 1.1', (d) => { d.battle.arena.hold = 1.1; });
  await loads('word without grow', (d) => { delete d.L.word.grow; });
  const B = F.battle, LY = F.layouts;
  for (const [label, edit, field, file] of [
    ['hold 0.2 s', (d) => { d.battle.arena.hold = 0.2; }, 'arena.hold', B],
    ['hold a word', (d) => { d.battle.arena.hold = 'long'; }, 'arena.hold', B],
    ['intro flashes 7', (d) => { d.L.intro.flashes = 7; }, 'arena.intro.flashes', LY],
    ['intro flash 0', (d) => { d.L.intro.flash = 0; }, 'arena.intro.flash', LY],
    ['intro bars missing', (d) => { delete d.L.intro.bars; }, 'arena.intro.bars', LY],
    ['sounds a list', (d) => { d.L.sounds = []; }, 'arena.sounds', LY],
    ['a sound for no moment', (d) => { d.L.sounds.jump = 'a-hit'; }, 'arena.sounds.jump', LY],
    ['a sound audio.json lacks', (d) => { d.L.sounds.hit = 'boom'; }, 'arena.sounds.hit', LY],
    ['win hold missing', (d) => { delete d.L.win.hold; }, 'arena.win.hold', LY],
    ['win pause below 0', (d) => { d.L.win.pause = -1; }, 'arena.win.pause', LY],
    ['roll at one number', (d) => { d.L.roll.at = [3]; }, 'arena.roll.at', LY],
    ['roll scale 5', (d) => { d.L.roll.scale = 5; }, 'arena.roll.scale', LY],
    ['roll face_scale 0', (d) => { d.L.roll.face_scale = 0; }, 'arena.roll.face_scale', LY],
    ['roll box without size', (d) => { delete d.L.roll.picture; }, 'arena.roll.size', LY],
    ['picture sheet missing', (d) => { delete d.L.roll.picture.sheet; }, 'arena.roll.picture.sheet', LY],
    ['picture size [51]', (d) => { d.L.roll.picture.size = [51]; }, 'arena.roll.picture.size', LY],
    ['picture tumble empty', (d) => { d.L.roll.picture.tumble = []; }, 'arena.roll.picture.tumble', LY],
    ['picture face missing', (d) => { delete d.L.roll.picture.face; }, 'arena.roll.picture.face', LY],
    ['picture face_at outside', (d) => { d.L.roll.picture.face_at = [60, 23]; }, 'arena.roll.picture.face_at', LY],
    ['picture face_at missing', (d) => { delete d.L.roll.picture.face_at; }, 'arena.roll.picture.face_at', LY],
    ['roll without inks.nat20', (d) => { delete d.L.inks.nat20; }, 'arena.inks.nat20', LY],
    ['roll without texts battle.ac', (d) => { delete d.texts.battle.ac; }, 'battle.ac', LY],
    ['word at [-1, 30]', (d) => { d.L.word.at = [-1, 30]; }, 'arena.word.at', LY],
    ['word scale 9', (d) => { d.L.word.scale = 9; }, 'arena.word.scale', LY],
    ['word life 0', (d) => { d.L.word.life = 0; }, 'arena.word.life', LY],
    ['word without inks.edge', (d) => { delete d.L.inks.edge; }, 'arena.inks.edge', LY],
    ['shake px 0', (d) => { d.L.shake.px = 0; }, 'arena.shake.px', LY],
    ['shake time missing', (d) => { delete d.L.shake.time; }, 'arena.shake.time', LY],
  ]) await fails(label, edit, field, file);
} catch (x) { failed++; console.log('FAIL step-975: threw ' + (x && x.stack || x)); }
clearTimeout(dog);
if (failed) { console.log(`step-975: ${failed} failed`); process.exit(1); }
console.log('step-975: pass'); process.exit(0);
