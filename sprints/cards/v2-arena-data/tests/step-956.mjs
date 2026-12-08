// step 956 (core/content.js: the arena's fields): node plans/v2-arena-data/tests/step-956.mjs   (in the build folder; exit 0 = pass)
// Design action-battle, "Data": game.json `battle` ("menu" or "arena"), battle.json `arena` and `moves`, backdrops.json `arenas`.
// The engine's own sample game (test/sample-game) loads with and without them; each bad case is a ContentError naming its field
// and its file. Required only when game.json says "battle": "arena"; checked whenever they are there.
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-956: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-956: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
const ROOT = path.resolve(process.cwd(), 'test/sample-game');
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const copy = (x) => JSON.parse(JSON.stringify(x));
try {
  const Ct = await import(pathToFileURL(path.resolve(process.cwd(), 'core/content.js')).href);
  const game0 = rd('data/game.json'), F = game0.files, battle0 = rd(F.battle), backdrops0 = rd(F.backdrops);
  // load the sample game with some files changed: edit(game, battle, backdrops) changes copies of the three
  const load = (edit) => { const g = copy(game0), b = copy(battle0), d = copy(backdrops0); if (edit) edit(g, b, d);
    const over = { 'data/game.json': g, [F.battle]: b, [F.backdrops]: d };
    return Ct.loadContent(async (p) => (p in over ? copy(over[p]) : rd(p))); };
  const ARENA = { round: 1.3, flee: 0.6, room: { w: 320, h: 200, wall: 16, hero: [60, 100], foe: [260, 100] }, hero: { speed: 90, reach: 34, swing: 0.25 } };
  const MOVES = { default: { speed: 40, reach: 26, enter: 0.8, tell: 0.5, recover: 0.6, bold: 4 },
    rat: { speed: 70, frames: { sheet: 'assets/foes/rat-sheet.png', size: [32, 32], walk: [0, 1], tell: [2], hurt: [3] } }, wolf: { reach: 40 } };
  const ARENAS = { default: { picture: 'assets/arenas/default.png' }, forest: { picture: 'assets/arenas/forest.png' }, bosses: { ogre: { picture: 'assets/arenas/ogre.png' } } };
  const good = (g, b, d) => { g.battle = 'arena'; b.arena = copy(ARENA); b.moves = copy(MOVES); d.arenas = copy(ARENAS); };
  const loads = async (label, edit, then) => { try { const c = await load(edit); if (then) then(c); } catch (x) { must(false, `${label}: should load, threw ${x && x.message}`); } };

  // 1. it loads without the new fields, with "menu", and with all of them
  await loads('the sample game as it is', null, (c) => must(c.game.battle === undefined, 'set-up: the sample game has no battle field'));
  await loads('"battle": "menu" and no arena fields', (g) => { g.battle = 'menu'; });
  await loads('"battle": "arena" with every field', good, (c) => {
    must(c.game.battle === 'arena', 'content.game.battle is "arena"');
    must(JSON.stringify(c.battle.arena) === JSON.stringify(ARENA), 'content.battle.arena is battle.json\'s arena, unchanged');
    must(JSON.stringify(c.battle.moves) === JSON.stringify(MOVES), 'content.battle.moves is battle.json\'s moves, unchanged');
    must(JSON.stringify(c.backdrops.arenas) === JSON.stringify(ARENAS), 'content.backdrops.arenas is backdrops.json\'s arenas, unchanged'); });
  await loads('"menu" with arena fields', (g, b, d) => { good(g, b, d); g.battle = 'menu'; });
  await loads('no flee (0.6 by default)', (g, b, d) => { good(g, b, d); delete b.arena.flee; });
  await loads('no bosses and no biome', (g, b, d) => { good(g, b, d); d.arenas = { default: { picture: 'assets/arenas/default.png' } }; });
  await loads('a monster\'s moves with no frames', (g, b, d) => { good(g, b, d); delete b.moves.rat.frames; });

  // 2. each bad case: a ContentError naming its field and its file
  const fails = async (field, file, edit) => {
    try { await load(edit); must(false, `${field}: loaded; it must throw a ContentError naming ${field}`); }
    catch (x) {
      must(x && x.name === 'ContentError' && x instanceof Ct.ContentError, `${field}: threw ${x && x.name} (${x && x.message}), not a ContentError`);
      must(x && x.field === field, `${field}: the ContentError names the field ${JSON.stringify(x && x.field)} (${x && x.message})`);
      must(x && x.file === file, `${field}: the ContentError names the file ${JSON.stringify(x && x.file)}, not ${file}`);
      must(x && typeof x.message === 'string' && x.message.includes(field), `${field}: the message names the field (${x && x.message})`); } };
  const G = 'data/game.json', BT = F.battle, BD = F.backdrops;
  const arena = (fn) => (g, b, d) => { good(g, b, d); fn(g, b, d); };
  await fails('battle', G, (g) => { g.battle = 'arcade'; });
  await fails('battle', G, (g) => { g.battle = true; });
  await fails('arena', BT, arena((g, b) => { delete b.arena; }));
  await fails('arena.round', BT, arena((g, b) => { delete b.arena.round; }));
  await fails('arena.round', BT, arena((g, b) => { b.arena.round = 2; }));
  await fails('arena.round', BT, arena((g, b) => { b.arena.round = 1.1; }));
  await fails('arena.round', BT, arena((g, b) => { b.arena.round = '1.3'; }));
  await fails('arena.flee', BT, arena((g, b) => { b.arena.flee = 1.5; }));
  await fails('arena.room', BT, arena((g, b) => { delete b.arena.room; }));
  await fails('arena.room.wall', BT, arena((g, b) => { b.arena.room.wall = 0; }));
  await fails('arena.room.w', BT, arena((g, b) => { b.arena.room.w = 'wide'; }));
  await fails('arena.room.hero', BT, arena((g, b) => { b.arena.room.hero = [8, 100]; }));
  await fails('arena.room.foe', BT, arena((g, b) => { b.arena.room.foe = [260, 195]; }));
  await fails('arena.room.foe', BT, arena((g, b) => { b.arena.room.foe = [260]; }));
  await fails('arena.room', BT, arena((g, b) => { b.arena.room.foe = [130, 100]; }));            // 70 px apart; twice the longest reach (40) is 80
  await fails('arena.hero', BT, arena((g, b) => { delete b.arena.hero; }));
  await fails('arena.hero.speed', BT, arena((g, b) => { b.arena.hero.speed = 0; }));
  await fails('arena.hero.reach', BT, arena((g, b) => { b.arena.hero.reach = 20; }));
  await fails('arena.hero.swing', BT, arena((g, b) => { delete b.arena.hero.swing; }));
  await fails('moves', BT, arena((g, b) => { delete b.moves; }));
  await fails('moves.default', BT, arena((g, b) => { delete b.moves.default; }));
  await fails('moves.default.tell', BT, arena((g, b) => { delete b.moves.default.tell; }));
  await fails('moves.default.reach', BT, arena((g, b) => { b.moves.default.reach = 23; }));
  await fails('moves.rat.speed', BT, arena((g, b) => { b.moves.rat.speed = -1; }));
  await fails('moves.wolf.reach', BT, arena((g, b) => { b.moves.wolf.reach = 10; }));
  await fails('moves.wolf.bold', BT, arena((g, b) => { b.moves.wolf.bold = 0; }));
  await fails('moves.rat.frames.size', BT, arena((g, b) => { b.moves.rat.frames.size = [0, 32]; }));
  await fails('moves.rat.frames.sheet', BT, arena((g, b) => { delete b.moves.rat.frames.sheet; }));
  await fails('moves.rat.frames.walk', BT, arena((g, b) => { b.moves.rat.frames.walk = []; }));
  await fails('moves.rat.frames.hurt', BT, arena((g, b) => { b.moves.rat.frames.hurt = [1.5]; }));
  await fails('arenas', BD, arena((g, b, d) => { delete d.arenas; }));
  await fails('arenas.default', BD, arena((g, b, d) => { delete d.arenas.default; }));
  await fails('arenas.forest.picture', BD, arena((g, b, d) => { d.arenas.forest.picture = 3; }));
  await fails('arenas.bosses.ogre.picture', BD, arena((g, b, d) => { d.arenas.bosses.ogre = {}; }));
  // checked whenever they are there: a bad field fails with "menu" too
  await fails('moves.wolf.reach', BT, (g, b, d) => { good(g, b, d); g.battle = 'menu'; b.moves.wolf.reach = 10; });
} catch (x) { failed++; console.log(`FAIL step-956: ${x && x.stack || x}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-956' : 'PASS step-956'); process.exit(failed ? 1 : 0);
