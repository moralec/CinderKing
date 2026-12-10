// step 967 (core/content.js: the strip's layout fields): node plans/v2-arena-strip/tests/step-967.mjs   (in the build folder; exit 0 = pass)
// Design action-battle, addendum A: layouts.json arena may give at and picture_at ([x, y] screen pixels), zoom (a whole number 1 to
// 4) and panels (hero {panel, name, hp}, foe {panel, name}); battle.json moves.<id>.frames may give faces ("left" or "right"). Each is
// checked when it is there, none is required; a bad one is a ContentError naming its field. The engine's sample game is the stage.
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-967: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-967: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
const ROOT = path.resolve(process.cwd(), 'test/sample-game');
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const copy = (x) => JSON.parse(JSON.stringify(x));
try {
  const Ct = await import(pathToFileURL(path.resolve(process.cwd(), 'core/content.js')).href);
  const game0 = rd('data/game.json'), F = game0.files, layouts0 = rd(F.layouts), battle0 = rd(F.battle);
  const load = (edit) => { const l = copy(layouts0), b = copy(battle0); if (edit) edit(l, b);
    const over = { [F.layouts]: l, [F.battle]: b };
    return Ct.loadContent(async (p) => (p in over ? copy(over[p]) : rd(p))); };
  const STRIP = { at: [0, 164], zoom: 2, picture_at: [0, 30],
    panels: { hero: { panel: [4, 4, 150, 24], name: [10, 8], hp: [148, 8] }, foe: { panel: [166, 4, 150, 24], name: [172, 8] } } };
  const withArena = (more) => (l) => { l.arena = { ...(l.arena || {}), ...copy(more) }; };
  const loads = async (label, edit, then) => { try { const c = await load(edit); if (then) then(c); } catch (x) { must(false, `${label}: should load, threw ${x && x.message}`); } };
  const fails = async (label, edit, field, file) => {
    let err = null; try { await load(edit); } catch (x) { err = x; }
    must(err && err.name === 'ContentError', `${label}: a ContentError (got ${err ? err.name + ': ' + err.message : 'no error'})`);
    if (err) must(err.message.includes(field) && err.message.includes(file), `${label}: the message names ${file} and ${field} (got ${err.message})`);
  };
  await loads('the sample game as it is', null, (c) => must(!c.layouts.arena || c.layouts.arena.zoom === undefined, 'set-up: the sample game has no strip fields'));
  await loads('every strip field', withArena(STRIP), (c) => must(JSON.stringify({ at: c.layouts.arena.at, zoom: c.layouts.arena.zoom }) === JSON.stringify({ at: [0, 164], zoom: 2 }), 'the fields are kept as given'));
  await loads('only zoom', withArena({ zoom: 1 }));
  await loads('only the foe panel', withArena({ panels: { foe: STRIP.panels.foe } }));
  await loads('frames facing left', (l, b) => { b.moves = { default: { speed: 40, reach: 26, enter: 0.6, tell: 0.5, recover: 0.6, bold: 4 }, rat: { frames: { sheet: 'assets/foes/rat.png', size: [32, 32], walk: [0, 1], tell: [2], hurt: [3], faces: 'left' } } }; });
  const L = F.layouts;
  for (const [label, more, field] of [
    ['at with one number', { at: [3] }, 'arena.at'],
    ['at below 0', { at: [-1, 0] }, 'arena.at'],
    ['picture_at a word', { picture_at: 'top' }, 'arena.picture_at'],
    ['zoom 0', { zoom: 0 }, 'arena.zoom'],
    ['zoom 1.5', { zoom: 1.5 }, 'arena.zoom'],
    ['zoom 5', { zoom: 5 }, 'arena.zoom'],
    ['panels a list', { panels: [] }, 'arena.panels'],
    ['a hero panel with no hp spot', { panels: { hero: { panel: [4, 4, 150, 24], name: [10, 8] } } }, 'arena.panels.hero.hp'],
    ['a foe panel 0 wide', { panels: { foe: { panel: [166, 4, 0, 24], name: [172, 8] } } }, 'arena.panels.foe.panel'],
    ['a foe panel with no name spot', { panels: { foe: { panel: [166, 4, 150, 24] } } }, 'arena.panels.foe.name'],
  ]) await fails(label, withArena(more), field, L);
  await fails('frames facing up', (l, b) => { b.moves = { default: { speed: 40, reach: 26, enter: 0.6, tell: 0.5, recover: 0.6, bold: 4 }, rat: { frames: { sheet: 'assets/foes/rat.png', size: [32, 32], walk: [0], tell: [0], hurt: [0], faces: 'up' } } }; }, 'moves.rat.frames.faces', F.battle);
} catch (x) { failed++; console.log(`FAIL step-967: ${x && x.stack || x}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-967' : 'PASS step-967'); process.exit(failed ? 1 : 0);
