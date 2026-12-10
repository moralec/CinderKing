// step 988 (systems/arena.js: view() names `help` again): node plans/v2-arena-bar-fix/tests/step-988.mjs  (in the build folder; exit 0 = pass)
// Card V2AB (step 980) rewrote view() and left out `help: helping`, which plans/v2-arena-menu/tests/step-963.mjs reads ("the next arena
// fight: no help"). This step passes when step-963 and step-980 both pass again.
import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
// the runner's build holds only this card's folder in plans/: the two tests are read from the game's card folder when they are not there
const CARDS = process.env.CINDER_CARDS || '/home/moralec/Work/CinderKing/sprints/cards';
const find = (rel) => fs.existsSync(rel) ? rel : path.join(CARDS, rel.replace(/^plans\//, ''));
let failed = 0;
for (const t of ['plans/v2-arena-menu/tests/step-963.mjs', 'plans/v2-arena-bar/tests/step-980.mjs']) {
  const r = spawnSync(process.execPath, [find(t)], { encoding: 'utf8', timeout: 90000 });
  if (r.status !== 0) { failed++; console.log(`FAIL step-988: ${t} fails:\n` + (r.stdout || '').split('\n').filter((l) => l.startsWith('FAIL')).slice(0, 5).join('\n')); }
}
if (failed) { console.log(`step-988: ${failed} failed`); process.exit(1); }
console.log('step-988: pass'); process.exit(0);
