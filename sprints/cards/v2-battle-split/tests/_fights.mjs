// The menu battle's whole fights, played by keys on the card's stand-ins (mk.mjs, fakes.mjs, assets/game, copied from card V2FD):
// the card's game's foes with a picture (bat, rat, giant rat), seeds 1-16, five plans (Attack until the end; a potion at 3 HP, then
// Attack; Run until away or over; Attack from 1 HP; Attack one XP short of level 2, so a win levels up). For each: the result, every line of view().log, lastRoll, Rowan's HP, XP, level, gold and bag, the seen
// ids, the gains shown after, the defeat's falls and the world's next draw. assets/golden-fights.json is this list, recorded on
// systems/battle.js as card V2FD left it (6 Dec); steps 958 and 959 must give it again, fight for fight.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const here = path.dirname(new URL(import.meta.url).pathname);
export async function fights() {
  const F = await import(pathToFileURL(path.join(here, 'fakes.mjs')).href);
  const M = await import(pathToFileURL(path.join(here, 'mk.mjs')).href);
  const imp = (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
  const B = await imp('systems/battle.js'), parts = await imp('pages/parts.js');
  const out = [];
  for (const foe of ['bat', 'rat', 'giant-rat']) for (let seed = 1; seed <= 16; seed++) for (const plan of ['attack', 'potion', 'run', 'low', 'level']) {
    const e = await M.mkEngine({ seed, parts }); e.state.hero.worn = { weapon: 'rapier' };
    const shown = []; e.gains = { show: (l) => shown.push(l) };
    if (plan === 'potion') { e.state.hero.hp = 3; e.state.bag = { 'potion-of-healing': 2 }; }
    if (plan === 'low') e.state.hero.hp = 1;
    if (plan === 'level') e.state.hero.xp = 299;
    const b = B.createBattle(e); let settled = false, value = null, error = null;
    b.fight(foe, {}).then((v) => { settled = true; value = v; }, (x) => { settled = true; error = String(x && x.message); });
    for (let i = 0; i < 10; i++) await F.flush();
    // Item, A on the first potion, the cursor back up to Attack; or down twice to Run; the cursor then stays where it is
    if (plan === 'potion') { await F.keys(e.input, 'down', 'a', 'a'); await F.keys(e.input, 'up'); }
    if (plan === 'run') await F.keys(e.input, 'down', 'down');
    for (let i = 0; i < 80 && !b.view().result; i++) await F.keys(e.input, 'a');
    const view = b.view();
    for (let i = 0; i < 3 && !settled; i++) { await F.keys(e.input, 'a'); for (let j = 0; j < 5; j++) { await F.flush(); if (e.defeat.release) { e.defeat.release(); e.defeat.release = null; } } }
    const h = e.state.hero;
    out.push({ foe, seed, plan, settled, value, error, log: view.log, lastRoll: view.lastRoll, hp: h.hp, xp: h.xp, level: h.level,
      gold: e.state.gold, bag: e.state.bag, seen: e.state.seen.ids || [], gains: shown, falls: e.defeat.falls, next: e.rng.next() });
  }
  return out;
}
