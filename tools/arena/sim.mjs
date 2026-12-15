// Arena win rates (design action-battle, addenda F and G): N fights per foe through the engine's own rules (core/arena-input.js
// arenaInput, core/arena.js), Rowan at a level, full HP, no draughts. The players:
//   stand  walks up and swings whenever the foe is in reach, recovering or not (C6c, 14 Dec);
//   roll   the same, and rolls (Y) at the last moment of every "!";
//   step   the same, and walks back during every "!";
//   mash   A every step, no walking, no withholding (a player who holds A down, as tests/chapter1-play.mjs t.A(120));
//   mash9  A every 9 steps, no walking (engine audit C1, 13 Dec).
//   fence  the careful player of fight step 2 (15 Dec): no swing at a foe on guard; strikes into its wind-up or recovery; hops back
//          from a slow foe's wind-up.
// Gear (--gear): the kit a player really has in Chapter 1 at that level, from the story's gives (cinderking/data/story): the
// Prologue's chest (his father's rapier, leather jerkin and shield) from level 1; the Catacombs vaults' studded leather from
// level 3 (cat-loot-vaults). The shop (fenn-store) sells no better weapon or armour. Without --gear he is unarmed, unarmoured.
// Run from the repo root: node tools/arena/sim.mjs [--content cinderking] [--engine engine] [--n 300] [--level 1] [--boss-level 3]
//   [--foes wolf,risen] [--bots stand,roll,step] [--gear] [--as gate-warden=wight]  (--as: fight one foe with another's stat block)
//   --table [--out logs/audit/balance-before.md] [--levels 1,2,3,4]: every foe x bots (stand, step, mash, mash9) x levels, with
//   and without gear, as a markdown table (the bosses too, at every level).
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const has = (k) => process.argv.includes(k);
const GAME = path.resolve(arg('--content', 'cinderking')), ENG = path.resolve(arg('--engine', 'engine'));
const N = Number(arg('--n', 300)), LVL = Number(arg('--level', 1)), BLVL = Number(arg('--boss-level', 3));
const imp = (p) => import(pathToFileURL(path.join(ENG, p)).href);
const A = await imp('core/arena.js'), { arenaInput, makeLatch } = await imp('core/arena-input.js'), { loadContent } = await imp('core/content.js');
const { derive, grantXp } = await imp('core/hero.js'), { newState } = await imp('core/state.js'), { makeRng } = await imp('core/rng.js');
const content = await loadContent(async (p) => JSON.parse(fs.readFileSync(path.join(GAME, p), 'utf8')));
const rules = content.srd.rules, mons = content.srd.monsters.monsters;
for (const pair of (arg('--as', '') || '').split(',').filter(Boolean)) {
  const [id, src] = pair.split('='), m = mons.find((x) => x.id === id), s = mons.find((x) => x.id === src);
  if (!m || !s) throw new Error('--as: unknown monster in ' + pair);
  // the other's block whole: a field the other has not got (the Wight's multiattack) is dropped, not kept (14 Dec: C6's page measured
  // the Specter, the Ghast and the Ghoul with the Wight's two attacks a turn)
  for (const k of Object.keys(m)) if (k !== 'ours') delete m[k];
  Object.assign(m, JSON.parse(JSON.stringify({ ...s, id, name: m.name })));
}
const meet = new Set(), bosses = new Set();
for (const e of content.pack.encounters) for (const id of e.foes) meet.add(id);
(function walk(o) { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (typeof o.battle === 'string' && o.boss === true) bosses.add(o.battle); Object.values(o).forEach(walk); } })(content.pack);
JSON.stringify(content.pack).replace(/"battle":"([a-z-]+)"/g, (_, id) => { meet.add(id); return _; });
const foes = arg('--foes') ? arg('--foes').split(',') : [...meet].sort();
// the Chapter 1 kit by level (see the head)
const KIT = (lvl) => ({ weapon: 'rapier', armor: lvl >= 3 ? 'studded-leather-armor' : 'leather-armor', shield: 'shield' });
for (const id of Object.values(KIT(3)).concat(Object.values(KIT(1)))) if (!content.items[id]) throw new Error('--gear: no item ' + id);
const heroAt = (lvl, gear) => { const st = newState(content.game, rules); const h = st.hero;
  for (let i = 0; i < 400 && (h.level || 1) < lvl; i++) grantXp(h, 50, rules);
  if (gear) h.worn = KIT(lvl);
  const d = derive(h, content.items, rules); return { state: h, nums: { hp: d.maxHp, maxHp: d.maxHp, ac: d.ac, attack: d.attack, damage: d.damage, damageType: d.damageType, magical: d.magical } }; };
function fight(id, bot, seed, lvl, boss, gear) {
  const foe = mons.find((m) => m.id === id), hero = heroAt(lvl, gear);
  const { input } = arenaInput(content, { foeId: id, foe, hero: hero.nums, dice: makeRng(seed), boss }, hero.state);
  const a = A.newArena(input), R = a.hero.moves.reach, roll = a.dodge ? a.dodge.n : 18;
  // engine audit C7: presses go through the latch the screen keeps them with (core/arena-input.js makeLatch)
  const L = makeLatch(), go = (k) => { if (k.a) L.press('a'); if (k.y) L.press('y'); L.step(a, A.step, { dx: k.dx || 0, dy: k.dy || 0 }); };
  for (let i = 0; i < 60 * 300 && !a.over; i++) {
    const h = a.hero, f = a.foe, ex = f.x - h.x, ey = f.y - h.y, d = Math.hypot(ex, ey), k = {};
    if (bot === 'mash') { go({ a: true }); continue; }
    if (bot === 'mash9') { go(i % 9 === 0 ? { a: true } : {}); continue; }
    // fence (fight step 2): the careful player of the fencing mock-up: never swings at a foe on guard; strikes into its wind-up,
    // recovery or approach; hops back (Y) from a slow foe's wind-up; steps in again while it recovers, else waits out of reach
    if (bot === 'fence') {
      const R2 = R + a.hero.moves.overreach, slow = f.moves.tell >= 0.45, guard = f.state === 'hover' || f.state === 'out';
      if (slow && f.state === 'tell' && d <= R2 + 8 && f.left < 16 && (h.state === 'free' || h.state === 'recover')) k.y = true;
      else if (d <= R2 - 1 && h.round === 0 && !guard && !(slow && f.state === 'tell' && f.left < 12)) k.a = true;
      else if (slow ? (f.state === 'recover' && d > a.space + 2) : (!guard && d > R2 - 2)) k.dx = Math.sign(ex);
      go(k); continue;
    }
    const tell = f.state === 'tell';
    if (bot === 'step' && tell && d <= R + 2) k.dx = -Math.sign(ex) || -1;
    else if (bot === 'roll' && tell && d <= R + 12 && h.state === 'free' && f.left <= roll + 2) k.y = true;
    else if (bot === 'roll' && tell) { /* waits for the moment */ }
    else if (d > R - 3) { k.dx = Math.sign(ex); k.dy = Math.abs(ey) > 3 ? Math.sign(ey) : 0; }
    // in reach, he swings, the foe recovering or not (engine audit C6c, 14 Dec: holding back while it recovered let a slow foe, the
    // Animated Armor at 25 ft, take its whole recovery unhit; swinging then wins as much or more against every foe)
    if (!k.y && !(bot === 'step' && tell) && d <= R - 1 && h.round === 0) k.a = true;
    go(k);
  }
  return a.over === 'won';
}
const rate = (id, bot, lvl, boss, gear) => { let w = 0; for (let s = 1; s <= N; s++) w += fight(id, bot, s * 7919, lvl, boss, gear) ? 1 : 0; return Math.round(100 * w / N); };

if (has('--table')) {
  const BOTS = ['fence', 'stand', 'mash', 'mash9'], LEVELS = (arg('--levels', '1,2,3,4')).split(',').map(Number);
  const out = [`# Arena win rates (${N} fights a cell)`, '',
    `Made by tools/arena/sim.mjs --table on ${new Date().toISOString().slice(0, 10)}, engine at \`${ENG}\`. Rowan at full HP, no draughts;`,
    'each cell is stand / step / mash / mash9 in % won. "no gear": unarmed and unarmoured; "gear": the Chapter 1 kit at that level',
    '(rapier, leather jerkin and shield; studded leather from level 3). Bosses (B) at every level too.', ''];
  for (const gear of [false, true]) {
    out.push(`## ${gear ? 'With the Chapter 1 kit' : 'No gear'}`, '', '| foe | ' + LEVELS.map((l) => 'L' + l).join(' | ') + ' |', '|---|' + LEVELS.map(() => '---').join('|') + '|');
    for (const id of foes) {
      const boss = bosses.has(id), cells = [];
      for (const lvl of LEVELS) cells.push(BOTS.map((b) => rate(id, b, lvl, boss, gear)).join(' / '));
      out.push(`| ${id}${boss ? ' (B)' : ''} | ${cells.join(' | ')} |`);
      process.stderr.write(`${gear ? 'gear' : 'none'} ${id}\n`);
    }
    out.push('');
  }
  const file = arg('--out');
  if (file) { fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(file, out.join('\n')); }
  console.log(out.join('\n'));
} else {
  const BOTS = (arg('--bots', 'stand,roll,step')).split(','), gear = has('--gear');
  console.log(`${N} fights a foe; Rowan level ${LVL} (bosses ${BLVL}), full HP, no draughts${gear ? ', the Chapter 1 kit' : ', no gear'}`);
  for (const id of foes) {
    const boss = bosses.has(id), lvl = boss ? BLVL : LVL;
    const out = BOTS.map((bot) => `${bot} ${String(rate(id, bot, lvl, boss, gear)).padStart(3)}%`);
    console.log(`${id.padEnd(20)}${boss ? 'boss L' + BLVL : 'L' + LVL}  ${out.join('  ')}`);
  }
}
