// The arena's numbers from the D&D stats (design action-battle, addendum G): Rowan and every foe the game can meet, each number as
// the engine works it out (core/arena-stats.js, knobs battle.json arena.from_stats), a number written in battle.json marked *.
// Run from the repo root: node tools/arena/stats.mjs [--content cinderking] [--engine engine] [--all]   (--all: every SRD monster)
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const GAME = path.resolve(arg('--content', 'cinderking')), ENG = path.resolve(arg('--engine', 'engine'));
const imp = (p) => import(pathToFileURL(path.join(ENG, p)).href);
const G = await imp('core/arena-stats.js'), { loadContent } = await imp('core/content.js'), { newState } = await imp('core/state.js');
const content = await loadContent(async (p) => JSON.parse(fs.readFileSync(path.join(GAME, p), 'utf8')));
const B = content.battle, A = B.arena, M = B.moves || {}, K = G.knobs(A.from_stats), mons = content.srd.monsters.monsters;
const meet = new Set();
for (const e of content.pack.encounters) for (const id of e.foes) meet.add(id);
JSON.stringify(content.pack).replace(/"battle":"([a-z-]+)"/g, (_, id) => { meet.add(id); return _; });
const ids = process.argv.includes('--all') ? mons.map((m) => m.id) : [...meet].sort();
const st = newState(content.game, content.srd.rules).hero, feet = A.hero.feet || content.game.start.hero.speed;
const hm = G.heroMoves(st, content.items, feet, K);
const w = (v, own) => (own !== undefined ? own + '*' : String(v));
console.log(`Rowan (DEX ${st.stats.dex}, ${feet} ft, start gear): speed ${w(hm.speed, A.hero.speed)} px/s  reach ${w(hm.reach, A.hero.reach)} px  ` +
  `roll ${A.dodge ? JSON.stringify(A.dodge) + '*' : `${hm.dodge.px} px over ${hm.dodge.time} s, then ${hm.dodge.wait} s`}`);
console.log(`knobs: ${JSON.stringify(K)}\n`);
console.log('foe'.padEnd(20) + 'stats (speed ft, DEX, WIS, CR, reach ft)'.padEnd(42) + 'speed  reach  tell   bold  overreach  chase  pace');
for (const id of ids) {
  const m = mons.find((x) => x.id === id); if (!m) { console.log(id.padEnd(20) + '(not in srd/monsters.json)'); continue; }
  const d = G.foeMoves(m, K), own = { ...(M.default || {}), ...(M[id] || {}) }, sp = G.fastest(m.speed);
  const pace = own.round !== undefined ? own.round + '*' : (A.round * feet / Math.max(1e-9, sp)).toFixed(2);
  const rf = Math.max(5, ...(m.attacks || []).map((a) => a.reach || 5));
  console.log(id.padEnd(20) + `${sp}, ${m.abilities.dex}, ${m.abilities.wis}, ${m.cr}, ${rf}`.padEnd(42) +
    [w(d.speed, own.speed).padEnd(7), w(d.reach, own.reach).padEnd(7), w(d.tell, own.tell).padEnd(7), w(d.bold, own.bold).padEnd(6),
     w(d.overreach, own.overreach).padEnd(11), w(d.chase, own.chase).padEnd(7), pace + ' s'].join(''));
}
