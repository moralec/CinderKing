// step 979 (core/content.js: the checks of addendum E's menu data): node plans/v2-arena-bar/tests/step-979.mjs
//   (in the build folder; exit 0 = pass)
// Design action-battle, addendum E (docs/designs/action-battle/addendum-e-menu.md, approved 8 Dec), "Checks": layouts.arena.menu
// {panel, list: rects, gap: whole 1-64, style?: a layouts.parts panel style with fill and edge '#rrggbb', dim?: 0-1, bar?: every
// field}; texts battle.heals with {heal} when bar is there; arena.sounds may name the moment `cursor`. On the engine's sample game.
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-979: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-979: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
const imp = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
const J = JSON.stringify, copy = (x) => JSON.parse(J(x));
const BAR = { panel: [6, 32, 308, 38], slots: 6, first: [16, 37], slot: [24, 28], step: 26, icon: [4, 3], count: [22, 19], name: [182, 40],
  line: 10, more_left: [7, 47], more_right: [171, 47], chosen_fill: '#f8f8e8', frame_ink: '#203020', slot_fill: '#e6e2c8', slot_edge: '#a8a48c',
  what_ink: '#587058' };
const MENU = { panel: [236, 100, 76, 48], list: [244, 110, 64, 32], gap: 16, style: 'card', dim: 0.18, bar: BAR };
try {
  const Ct = await imp('core/content.js');
  const ROOT = path.resolve(process.cwd(), 'test/sample-game'), rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
  const Fl = rd('data/game.json').files;
  const ARENA = { round: 1.3, flee: 0.6, room: { w: 160, h: 32, wall: 4, hero: [10, 20], foe: [150, 20] }, hero: { speed: 90, reach: 34, swing: 0.25 } };
  const MOVES = { default: { speed: 40, reach: 26, enter: 0.6, tell: 0.5, recover: 0.6, bold: 4 } };
  const load = (edit) => {
    const bb = rd(Fl.battle); bb.arena = copy(ARENA); bb.moves = copy(MOVES);
    const ll = rd(Fl.layouts); ll.arena = { ...copy(ll.arena || {}), menu: copy(MENU) };
    const tt = rd(Fl.texts); tt.battle = { ...(tt.battle || {}), items: 'Items', heals: 'Heals {heal}' };
    const au = rd(Fl.audio); au.sounds = { ...(au.sounds || {}), blip: 'assets/sfx/blip.ogg' };
    const d = { layouts: ll, texts: tt, audio: au, L: ll.arena, M: ll.arena.menu, B: ll.arena.menu.bar };
    if (edit) edit(d);
    const over = { [Fl.battle]: bb, [Fl.layouts]: ll, [Fl.texts]: tt, [Fl.audio]: au };
    return Ct.loadContent(async (p) => (p in over ? copy(over[p]) : rd(p)));
  };
  const loads = async (label, edit) => { try { await load(edit); } catch (x) { must(false, `${label}: should load, threw ${x && x.message}`); } };
  const fails = async (label, edit, field, file = Fl.layouts) => { let err = null; try { await load(edit); } catch (x) { err = x; }
    must(err && err.name === 'ContentError' && err.message.includes(field) && err.message.includes(file), `${label}: a ContentError naming ${file} and ${field} (got ${err ? err.name + ': ' + err.message : 'no error'})`); };
  await loads('the menu with style, dim and bar', null);
  await loads('the sound moment cursor', (d) => { d.L.sounds = { cursor: 'blip' }; });
  await loads("today's menu (no style, dim or bar)", (d) => { d.L.menu = { panel: [232, 96, 80, 56], list: [240, 104, 64, 40], potions: [176, 96, 136, 56], note: [176, 140], gap: 14 }; delete d.texts.battle.heals; });
  await loads('dim 0', (d) => { d.M.dim = 0; });
  for (const [label, edit, field, file] of [
    ['menu a list', (d) => { d.L.menu = []; }, 'arena.menu'],
    ['menu.panel short', (d) => { d.M.panel = [1, 2, 3]; }, 'arena.menu.panel'],
    ['menu.list missing', (d) => { delete d.M.list; }, 'arena.menu.list'],
    ['menu.gap 0', (d) => { d.M.gap = 0; }, 'arena.menu.gap'],
    ['menu.gap 1.5', (d) => { d.M.gap = 1.5; }, 'arena.menu.gap'],
    ['style not in parts', (d) => { d.M.style = 'velvet'; }, 'arena.menu.style'],
    ['style naming a string', (d) => { d.M.style = 'ink'; }, 'arena.menu.style'],
    ['style without fill', (d) => { d.layouts.parts.card = { edge: '#203020', alpha: 1, radius: 3 }; }, 'parts.card.fill'],
    ['dim 2', (d) => { d.M.dim = 2; }, 'arena.menu.dim'],
    ['dim "x"', (d) => { d.M.dim = 'x'; }, 'arena.menu.dim'],
    ['bar a list', (d) => { d.M.bar = []; }, 'arena.menu.bar'],
    ['bar.panel missing', (d) => { delete d.B.panel; }, 'arena.menu.bar.panel'],
    ['bar.slots 0', (d) => { d.B.slots = 0; }, 'arena.menu.bar.slots'],
    ['bar.slots 13', (d) => { d.B.slots = 13; }, 'arena.menu.bar.slots'],
    ['bar.first one number', (d) => { d.B.first = [16]; }, 'arena.menu.bar.first'],
    ['bar.more_right missing', (d) => { delete d.B.more_right; }, 'arena.menu.bar.more_right'],
    ['bar.slot [24]', (d) => { d.B.slot = [24]; }, 'arena.menu.bar.slot'],
    ['bar.slot 2 wide', (d) => { d.B.slot = [2, 28]; }, 'arena.menu.bar.slot'],
    ['bar.step 0', (d) => { d.B.step = 0; }, 'arena.menu.bar.step'],
    ['bar.line missing', (d) => { delete d.B.line; }, 'arena.menu.bar.line'],
    ['bar.frame_ink "dark"', (d) => { d.B.frame_ink = 'dark'; }, 'arena.menu.bar.frame_ink'],
    ['bar.what_ink missing', (d) => { delete d.B.what_ink; }, 'arena.menu.bar.what_ink'],
    ['battle.heals missing with a bar', (d) => { delete d.texts.battle.heals; }, 'battle.heals'],
    ['battle.heals without {heal}', (d) => { d.texts.battle.heals = 'Heals'; }, 'battle.heals'],
    ['a moment that does not exist', (d) => { d.L.sounds = { nudge: 'blip' }; }, 'arena.sounds.nudge'],
    ['cursor naming no sound', (d) => { d.L.sounds = { cursor: 'nothing' }; }, 'arena.sounds.cursor'],
  ]) await fails(label, edit, field, file);
} catch (x) { failed++; console.log('FAIL step-979: threw ' + (x && x.stack || x)); }
clearTimeout(dog);
if (failed) { console.log(`step-979: ${failed} failed`); process.exit(1); }
console.log('step-979: pass'); process.exit(0);
