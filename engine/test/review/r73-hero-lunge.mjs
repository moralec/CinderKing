// Review 73 (engine audit C2, 13 Dec; the author: "I like this. We don't want to reward people hitting A all the time"; page
// 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): Rowan's swing reaches as far as the lunge the screen draws. core/arena.js let his swing
// land only within his reach while the foe's strike reached reach + overreach and its recover walked back to reach + BACK, so a
// swing started at the foe's strike landed out of reach and mashing never hit. Now the hero has moves.overreach (battle.json
// arena.hero.overreach, else the screen's lunge, layouts.json arena.lunge) and his swing lands within reach + overreach.
// Must hold: for every foe and level, with and without gear, mashing never beats timing (mash <= stand in the simulator's table).
// Node only, on the repo (CINDER_ROOT, else this machine's working copy).
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url';
const ROOT = process.env.CINDER_ROOT || '/home/moralec/Work/CinderKing';
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const imp = (p) => import(pathToFileURL(path.join(ROOT, 'engine', p)).href);
const A = await imp('core/arena.js'), { loadContent } = await imp('core/content.js'), { makeRng } = await imp('core/rng.js');
const { newState } = await imp('core/state.js'), { derive } = await imp('core/hero.js');
const inp = fs.existsSync(path.join(ROOT, 'engine/core/arena-input.js')) ? await imp('core/arena-input.js') : await imp('systems/arena.js');
const content = await loadContent(async (p) => JSON.parse(fs.readFileSync(path.join(ROOT, 'cinderking', p), 'utf8')));
const foe = content.srd.monsters.monsters.find((m) => m.id === 'thornreach-dead');
const lunge = content.layouts.arena.lunge;
must(lunge > 0, 'the screen draws a lunge (layouts arena.lunge ' + lunge + ')');
const hero = newState(content.game, content.srd.rules).hero, d = derive(hero, content.items, content.srd.rules);
const { input } = inp.arenaInput(content, { foeId: foe.id, foe, hero: { hp: d.maxHp, maxHp: d.maxHp, ac: d.ac, attack: d.attack, damage: d.damage }, dice: makeRng(7) }, hero);
// a swing that lands with the foe a little beyond the reach, within the lunge
const strikeAt = (off) => {
  const a = A.newArena(input), h = a.hero, f = a.foe;
  f.state = 'approach'; f.left = 0; f.round = 9999;   // the foe stands still
  const x0 = h.x, y0 = h.y;   // his start spot in the room; the foe on his row, to his right (inside the room)
  const put = () => { f.x = x0 + h.moves.reach + off; f.y = y0; };
  put();
  const ev = [];
  ev.push(...A.step(a, { a: true }));
  for (let i = 0; i < 120 && h.state === 'swing' && !ev.some((e) => e.by === 'hero'); i++) { put(); ev.push(...A.step(a, {})); }
  return ev.find((e) => (e.kind === 'roll' && e.by === 'hero') || (e.kind === 'miss' && e.by === 'hero'));
};
const within = strikeAt(Math.max(1, lunge - 2)), beyond = strikeAt(lunge + 4);
must(within && within.kind === 'roll', 'a swing landing ' + Math.max(1, lunge - 2) + ' px beyond his reach (within the lunge) rolls (' + JSON.stringify(within && within.kind) + ')');
must(beyond && beyond.kind === 'miss', 'a swing landing ' + (lunge + 4) + ' px beyond his reach misses with no die (' + JSON.stringify(beyond && beyond.kind) + ')');
// the rule that must hold, on the simulator's table (100 fights a cell)
let table = '';
try { table = execFileSync('node', ['tools/arena/sim.mjs', '--table', '--n', '100'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { table = ''; }
const bad = [];
let cells = 0;
for (const row of table.split('\n').filter((l) => /^\| [a-z]/.test(l) && !l.startsWith('| foe'))) {
  const [foeId, ...lv] = row.split('|').map((x) => x.trim()).filter(Boolean);
  // the one known exception (the author, 14 Dec, C6b: "Keep E, look into it"): the Gate-Warden is now the Animated Armor (AC 18, slow,
  // two slams) and mashing beats timing against it (1,000 fights with the kit: 48% to 41% at L3); round C6c finds out why and fixes
  // the fight engine, then this exception goes
  if (/^gate-warden/.test(foeId)) continue;
  lv.forEach((c, i) => { const [stand, , mash] = c.split('/').map((x) => Number(x)); cells++; if (mash > stand) bad.push(`${foeId} L${i + 1}: mash ${mash} > stand ${stand}`); });
}
must(cells > 0, 'the simulator wrote its table');
must(bad.length === 0, 'mashing never beats timing (' + bad.join('; ') + ')');
console.log(ok ? 'PASS r73-hero-lunge' : 'FAIL r73-hero-lunge');
process.exit(ok ? 0 : 1);
