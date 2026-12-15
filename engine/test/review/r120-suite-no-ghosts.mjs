// Review 120 (engine audit H7, 15 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): the suite without the old game's ghosts.
// tests/v2-status.json kept eleven side quests of the old game (game/ v0.7: greymaw, the dark lighthouse, goblin toll ...) as
// "waiting", though Ashes of Aldermoor has no such quest and none could ever register; engine/dev kept two superseded pages
// (walk.*, book-mock.*). Node: those ids are gone, cellar-rats (the game's own) stays, the counts are the entries', and dev/ holds
// only shots. The suite's --json already writes each result's ms.
// runs: repo
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { harness } from './_lib.mjs';
const T = harness('r120-suite-no-ghosts');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/v2-status.json'), 'utf8'));
for (const q of ['the-missing-shepherd', 'greymaw', 'the-dark-lighthouse', 'goblin-toll', 'the-barrow-king', 'scorpion-venom', 'the-stone-garden', 'troll-bridge', 'the-sun-king', 'giants-ransom', 'the-pale-lady'])
  T.must(!S.tests['story.side.' + q], `the old game's side quest ${q} is not in v2-status.json`);
T.must(!!S.tests['story.side.cellar-rats'], 'cellar-rats (story/quests.json) stays');
const c = {}; for (const t of Object.values(S.tests)) { const k = t.state || t.status; c[k] = (c[k] || 0) + 1; }
T.must(Object.entries(S.counts).every(([k, n]) => (c[k] || 0) === n), `the counts are the entries' (${JSON.stringify(S.counts)} vs ${JSON.stringify(c)})`);
// engine/dev may be missing in a fresh checkout: its only content, shots/, is ignored by git
const dev = fs.existsSync(path.join(ROOT, 'engine/dev')) ? fs.readdirSync(path.join(ROOT, 'engine/dev')) : [];
T.must(dev.every((f) => f === 'shots'), `engine/dev holds only shots (${dev.join(', ')})`);
T.must(/r\.ms = Date\.now\(\) - started/.test(fs.readFileSync(path.join(ROOT, 'tests/run.mjs'), 'utf8')), 'the suite records each result\'s ms (written by --json)');
T.end();
