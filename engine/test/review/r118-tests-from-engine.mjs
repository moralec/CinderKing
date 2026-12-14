// Review 118 (engine audit H6a, 15 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): the engine's tests run from the engine.
// About twenty review tests imported their stand-ins from plans/v2-*/tests/, which exists only in the pipeline's temp copy (the
// cards copied in); r8-shop read the old game's game/data/srd. The stand-ins and their small test games are now in
// engine/test/fixtures/<card>/ (copied from sprints/cards, paths rewritten), r8 reads the sample game, and the battle stand-in has
// the still fx the defeat needs (r36, B4). Node: no review test names plans/ or game/data, every fixture a test names exists.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { harness } from './_lib.mjs';
const T = harness('r118-tests-from-engine');
const here = path.dirname(fileURLToPath(import.meta.url)), fx = path.resolve(here, '../fixtures');
const files = fs.readdirSync(here).filter((f) => f.endsWith('.mjs') && f !== 'r118-tests-from-engine.mjs');
const strip = (s) => s.replace(/^\s*\/\/.*$/gm, '');
for (const f of files) {
  const s = strip(fs.readFileSync(path.join(here, f), 'utf8'));
  T.must(!/plans\/v2-/.test(s), `${f} names no plans/ card`);
  T.must(!/CinderKing\/game\/data/.test(s), `${f} reads nothing of the old game/ folder`);
  T.must(!/new URL\('\.\.\/\.\.\/\.\.\/[a-z]+\/[a-z]+\.js', location/.test(s), `${f} imports in the page from the root, not from where the page sits`);
  for (const m of s.matchAll(/(?:test\/fixtures|\.\.\/fixtures)\/(v2-[a-z0-9-]+)\/([A-Za-z0-9_./-]+?\.(?:mjs|json|png|html))/g))
    T.must(fs.existsSync(path.join(fx, m[1], m[2])), `${f}: the fixture ${m[1]}/${m[2]} is there`);
}
for (const f of fs.readdirSync(fx)) for (const t of ['tests', 'assets']) {
  const d = path.join(fx, f, t); if (!fs.existsSync(d)) continue;
  for (const g of fs.readdirSync(d, { recursive: true }).filter((x) => /\.(mjs|js|html)$/.test(x)))
    T.must(!/["'`/ ]plans\/(v2-|\$\{CARD\})/.test(strip(fs.readFileSync(path.join(d, g), 'utf8'))), `fixtures/${f}/${t}/${g} names no plans/ path`);
}
T.must(/e\.fx = \{/.test(fs.readFileSync(path.join(here, '_battle.mjs'), 'utf8')), 'the battle stand-in has an fx');
T.end();
