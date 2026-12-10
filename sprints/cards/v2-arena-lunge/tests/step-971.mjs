// step 971 (systems/arena.js arenaInput: each foe's pace by its speed; core/content.js: the new fields' checks):
//   node plans/v2-arena-lunge/tests/step-971.mjs   (in the build folder; exit 0 = pass)
// Design action-battle, addendum B, change 5: Rowan keeps arena.round; a foe's round is its own moves round when set, else
// arena.round x Rowan's feet (spec.hero.feet, else battle.json arena.hero.feet) / the fastest of the foe's SRD speeds, else
// arena.round. arena.space goes to the rules. content.js checks arena.space (12 or more, less than arena.hero.reach),
// arena.hero.feet (more than 0), moves.<id>.round (more than 0), layouts arena lunge (more than 0) and hpbar {drain, flash} with
// inks.chip and inks.flash; each only when there, each failure a ContentError naming its field.
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-971: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-971: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
const imp = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
const copy = (x) => JSON.parse(JSON.stringify(x));
try {
  const { arenaInput } = await imp('systems/arena.js'); const { makeRng } = await imp('core/rng.js');
  const ARENA = { round: 1.3, flee: 0.6, room: { w: 160, h: 32, wall: 4, hero: [10, 20], foe: [150, 20] }, hero: { speed: 90, reach: 34, swing: 0.25 } };
  const MOVES = { default: { speed: 40, reach: 26, enter: 0.6, tell: 0.5, recover: 0.6, bold: 4 } };
  const content = (arena, moves) => ({ battle: { arena: { ...copy(ARENA), ...arena, hero: { ...ARENA.hero, ...(arena.hero || {}) } }, moves: { ...copy(MOVES), ...moves } },
    backdrops: { arenas: { default: { picture: 'assets/arenas/default.png' } } } });
  const foe = (speed) => ({ id: 'x', hp: 10, ac: 12, attacks: [{ bonus: 3, damage: '1d6' }], speed });
  const spec = (f, hero = {}) => ({ foeId: 'wolf', foe: f, hero: { hp: 20, maxHp: 20, ac: 14, attack: 5, damage: '1d8+3', ...hero }, dice: makeRng(1), boss: false, backdrop: null });
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  const r = (c, s) => arenaInput(c, s).input;
  // 1. the pace
  let i = r(content({ hero: { feet: 30 } }, {}), spec(foe({ walk: 40 })));
  must(near(i.foe.moves.round, 0.975) && near(i.hero.moves.round, 1.3), `a 40 ft foe against Rowan's 30 ft: 1.3 x 30 / 40 = 0.975; Rowan 1.3 (got ${i.foe.moves.round}, ${i.hero.moves.round})`);
  i = r(content({ hero: { feet: 30 } }, {}), spec(foe({ walk: 20 })));
  must(near(i.foe.moves.round, 1.95), `a 20 ft foe: 1.95 (got ${i.foe.moves.round})`);
  i = r(content({ hero: { feet: 30 } }, {}), spec(foe({ walk: 10, fly: 40 })));
  must(near(i.foe.moves.round, 0.975), `the fastest of its speeds counts (walk 10, fly 40: 0.975; got ${i.foe.moves.round})`);
  i = r(content({ hero: { feet: 30 } }, { wolf: { round: 2 } }), spec(foe({ walk: 40 })));
  must(i.foe.moves.round === 2, `its own moves round wins (2; got ${i.foe.moves.round})`);
  i = r(content({ hero: { feet: 30 } }, {}), spec(foe({ walk: 40 }), { feet: 40 }));
  must(near(i.foe.moves.round, 1.3), `Rowan's own feet in the spec win (40 against 40: 1.3; got ${i.foe.moves.round})`);
  i = r(content({}, {}), spec(foe({ walk: 40 })));
  must(i.foe.moves.round === 1.3, `no feet anywhere: arena.round as before (got ${i.foe.moves.round})`);
  i = r(content({ hero: { feet: 30 } }, {}), spec(foe(undefined)));
  must(i.foe.moves.round === 1.3, `a foe with no speed: arena.round (got ${i.foe.moves.round})`);
  // 2. space goes to the rules when given
  must(r(content({ space: 30 }, {}), spec(foe({ walk: 30 }))).space === 30, 'arena.space 30 is passed as input.space');
  must(!('space' in r(content({}, {}), spec(foe({ walk: 30 })))), 'no arena.space: no input.space');
  // 3. the checks (the engine's sample game, with an arena added)
  const Ct = await imp('core/content.js');
  const ROOT = path.resolve(process.cwd(), 'test/sample-game'), rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
  const g0 = rd('data/game.json'), F = g0.files, l0 = rd(F.layouts), b0 = rd(F.battle);
  const LAY = { inks: { hp: '#58a048' } };
  const load = (edit) => { const l = copy(l0), b = copy(b0); b.arena = copy(ARENA); b.moves = copy(MOVES); l.arena = copy(LAY); if (edit) edit(l, b);
    const over = { [F.layouts]: l, [F.battle]: b }; return Ct.loadContent(async (p) => (p in over ? copy(over[p]) : rd(p))); };
  const loads = async (label, edit) => { try { await load(edit); } catch (x) { must(false, `${label}: should load, threw ${x && x.message}`); } };
  const fails = async (label, edit, field, file) => { let err = null; try { await load(edit); } catch (x) { err = x; }
    must(err && err.name === 'ContentError', `${label}: a ContentError (got ${err ? err.name + ': ' + err.message : 'no error'})`);
    if (err) must(err.message.includes(field) && err.message.includes(file), `${label}: the message names ${file} and ${field} (got ${err.message})`); };
  await loads('the arena with none of the new fields', null);
  await loads('all the new fields', (l, b) => { b.arena.space = 30; b.arena.hero.feet = 30; b.moves.wolf = { round: 2 }; Object.assign(l.arena, { lunge: 8, hpbar: { drain: 0.5, flash: 0.1 } }); Object.assign(l.arena.inks, { chip: '#f8f8e8', flash: '#ffffff' }); });
  await loads('hpbar flash 0', (l) => { l.arena.hpbar = { drain: 0.5, flash: 0 }; Object.assign(l.arena.inks, { chip: '#f8f8e8', flash: '#ffffff' }); });
  for (const [label, edit, field] of [
    ['space 11', (l, b) => { b.arena.space = 11; }, 'arena.space'],
    ['space as long as the reach', (l, b) => { b.arena.space = 34; }, 'arena.space'],
    ['space a word', (l, b) => { b.arena.space = 'far'; }, 'arena.space'],
    ['feet 0', (l, b) => { b.arena.hero.feet = 0; }, 'arena.hero.feet'],
    ['a foe round of 0', (l, b) => { b.moves.wolf = { round: 0 }; }, 'moves.wolf.round'],
    ['the default round a word', (l, b) => { b.moves.default.round = 'slow'; }, 'moves.default.round'],
  ]) await fails(label, edit, field, F.battle);
  for (const [label, edit, field] of [
    ['lunge 0', (l) => { l.arena.lunge = 0; }, 'arena.lunge'],
    ['lunge a word', (l) => { l.arena.lunge = 'far'; }, 'arena.lunge'],
    ['hpbar a list', (l) => { l.arena.hpbar = []; }, 'arena.hpbar'],
    ['hpbar drain 0', (l) => { l.arena.hpbar = { drain: 0, flash: 0.1 }; Object.assign(l.arena.inks, { chip: '#f8f8e8', flash: '#ffffff' }); }, 'arena.hpbar.drain'],
    ['hpbar flash below 0', (l) => { l.arena.hpbar = { drain: 0.5, flash: -1 }; Object.assign(l.arena.inks, { chip: '#f8f8e8', flash: '#ffffff' }); }, 'arena.hpbar.flash'],
    ['hpbar without inks.chip', (l) => { l.arena.hpbar = { drain: 0.5, flash: 0.1 }; l.arena.inks.flash = '#ffffff'; }, 'arena.inks.chip'],
    ['hpbar with inks.flash not a colour', (l) => { l.arena.hpbar = { drain: 0.5, flash: 0.1 }; Object.assign(l.arena.inks, { chip: '#f8f8e8', flash: 'white' }); }, 'arena.inks.flash'],
  ]) await fails(label, edit, field, F.layouts);
} catch (x) { failed++; console.log(`FAIL step-971: ${x && x.stack || x}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-971' : 'PASS step-971'); process.exit(failed ? 1 : 0);
