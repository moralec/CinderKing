// the 240 recorded fights (assets/golden-fights.json, systems/battle.js as card V2FD left it) played again on the build: every
// field of every fight must be the same. Returns the number of fights that differ, each told by `must`.
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const here = path.dirname(new URL(import.meta.url).pathname);
export async function sameFights(must) {
  const gold = JSON.parse(fs.readFileSync(path.join(here, '../assets/golden-fights.json'), 'utf8'));
  const { fights } = await import(pathToFileURL(path.join(here, '_fights.mjs')).href);
  const now = await fights();
  must(now.length === gold.length, `set-up: ${now.length} fights played, ${gold.length} recorded`);
  let bad = 0;
  for (let i = 0; i < Math.min(now.length, gold.length); i++) {
    const a = gold[i], b = now[i], label = `${a.foe} seed ${a.seed} ${a.plan}`;
    const diff = Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
    if (diff.length) { bad++; if (bad <= 5) must(false, `${label}: ${diff.map((k) => `${k} was ${JSON.stringify(a[k]).slice(0, 80)}, now ${JSON.stringify(b[k]).slice(0, 80)}`).join('; ')}`); }
  }
  must(bad === 0, `${bad} of ${gold.length} recorded fights changed (the menu battle must play exactly as before)`);
  const kinds = new Set(gold.map((f) => f.value)); must(['won', 'lost', 'fled'].every((k) => kinds.has(k)), 'set-up: the recording has won, lost and fled fights');
  must(gold.some((f) => f.level > 1) && gold.some((f) => f.plan === 'potion' && f.bag['potion-of-healing'] < 2), 'set-up: the recording has a level-up and a potion drunk');
  return bad;
}
