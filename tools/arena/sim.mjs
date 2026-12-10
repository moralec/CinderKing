// Arena win rates (design action-battle, addenda F and G): N fights per foe through the engine's own rules (systems/arena.js
// arenaInput, core/arena.js), Rowan at a level, full HP, no draughts. Three players:
//   stand  walks up and swings whenever he can, except at a foe backing off (a swing then lands out of reach);
//   roll   the same, and rolls (Y) at the last moment of every "!";
//   step   the same, and walks back during every "!".
// Run from the repo root: node tools/arena/sim.mjs [--content cinderking] [--engine engine] [--n 300] [--level 1] [--boss-level 3]
//   [--foes wolf,risen] [--as gate-warden=wight]  (--as: fight one foe with another's stat block, to try a copy)
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const GAME = path.resolve(arg('--content', 'cinderking')), ENG = path.resolve(arg('--engine', 'engine'));
const N = Number(arg('--n', 300)), LVL = Number(arg('--level', 1)), BLVL = Number(arg('--boss-level', 3));
const imp = (p) => import(pathToFileURL(path.join(ENG, p)).href);
const A = await imp('core/arena.js'), { arenaInput } = await imp('systems/arena.js'), { loadContent } = await imp('core/content.js');
const { derive, grantXp } = await imp('core/hero.js'), { newState } = await imp('core/state.js'), { makeRng } = await imp('core/rng.js');
const content = await loadContent(async (p) => JSON.parse(fs.readFileSync(path.join(GAME, p), 'utf8')));
const rules = content.srd.rules, mons = content.srd.monsters.monsters;
for (const pair of (arg('--as', '') || '').split(',').filter(Boolean)) {
  const [id, src] = pair.split('='), m = mons.find((x) => x.id === id), s = mons.find((x) => x.id === src);
  if (!m || !s) throw new Error('--as: unknown monster in ' + pair);
  Object.assign(m, JSON.parse(JSON.stringify({ ...s, id, name: m.name })));
}
const meet = new Set(), bosses = new Set();
for (const e of content.pack.encounters) for (const id of e.foes) meet.add(id);
(function walk(o) { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (typeof o.battle === 'string' && o.boss === true) bosses.add(o.battle); Object.values(o).forEach(walk); } })(content.pack);
JSON.stringify(content.pack).replace(/"battle":"([a-z-]+)"/g, (_, id) => { meet.add(id); return _; });
const foes = arg('--foes') ? arg('--foes').split(',') : [...meet].sort();
const heroAt = (lvl) => { const st = newState(content.game, rules); const h = st.hero;
  for (let i = 0; i < 400 && (h.level || 1) < lvl; i++) grantXp(h, 50, rules);
  const d = derive(h, content.items, rules); return { state: h, nums: { hp: d.maxHp, maxHp: d.maxHp, ac: d.ac, attack: d.attack, damage: d.damage } }; };
function fight(id, bot, seed, lvl, boss) {
  const foe = mons.find((m) => m.id === id), hero = heroAt(lvl);
  const { input } = arenaInput(content, { foeId: id, foe, hero: hero.nums, dice: makeRng(seed), boss }, hero.state);
  const a = A.newArena(input), R = a.hero.moves.reach, roll = a.dodge ? a.dodge.n : 18;
  for (let i = 0; i < 60 * 300 && !a.over; i++) {
    const h = a.hero, f = a.foe, ex = f.x - h.x, ey = f.y - h.y, d = Math.hypot(ex, ey), k = {};
    const tell = f.state === 'tell';
    if (bot === 'step' && tell && d <= R + 2) k.dx = -Math.sign(ex) || -1;
    else if (bot === 'roll' && tell && d <= R + 12 && h.state === 'free' && f.left <= roll + 2) k.y = true;
    else if (bot === 'roll' && tell) { /* waits for the moment */ }
    else if (d > R - 3) { k.dx = Math.sign(ex); k.dy = Math.abs(ey) > 3 ? Math.sign(ey) : 0; }
    if (!k.y && !(bot === 'step' && tell) && d <= R - 1 && f.state !== 'recover' && h.round === 0) k.a = true;
    A.step(a, k);
  }
  return a.over === 'won';
}
console.log(`${N} fights a foe; Rowan level ${LVL} (bosses ${BLVL}), full HP, no draughts`);
for (const id of foes) {
  const boss = bosses.has(id), lvl = boss ? BLVL : LVL, out = [];
  for (const bot of ['stand', 'roll', 'step']) { let w = 0; for (let s = 1; s <= N; s++) w += fight(id, bot, s * 7919, lvl, boss) ? 1 : 0; out.push(`${bot} ${String(Math.round(100 * w / N)).padStart(3)}%`); }
  console.log(`${id.padEnd(20)}${boss ? 'boss L' + BLVL : 'L' + LVL}  ${out.join('  ')}`);
}
