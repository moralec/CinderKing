// Review 119 (engine audit H6b, 15 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): one runner for the engine's tests, and a
// README that lists them all. engine/test/run.mjs runs the review tests each where it works (a laid-out copy, or in place for the
// few that find the repository from their own file) and prints each one's result and time; the README had no row for r53-r56 and
// r59. Node: the runner is there, puts r63 in place and r8 in the copy, writes its --json, and every test has a README row.
// runs: repo
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { harness } from './_lib.mjs';
const T = harness('r119-test-runner');
const REVIEW = path.dirname(fileURLToPath(import.meta.url)), RUN = path.resolve(REVIEW, '..', 'run.mjs');
T.must(fs.existsSync(RUN), 'engine/test/run.mjs is there');
if (fs.existsSync(RUN)) {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'r119-')), 'times.json');
  const r = spawnSync(process.execPath, [RUN, 'r8-shop', 'r1-bag', '--json', out], { encoding: 'utf8', timeout: 300000, cwd: os.tmpdir() });
  T.must(r.status === 0 && /^PASS\s+r8-shop\s+laid\s+[\d.]+ s$/m.test(r.stdout) && /^OK: 2 pass, 0 fail/m.test(r.stdout), 'two tests run, each with its result, kind and time: ' + (r.stdout + r.stderr).slice(-300));
  const j = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : [];
  T.must(j.length === 2 && j.every((x) => x.ok && x.kind === 'laid' && x.ms >= 0), '--json writes test, kind, ok and ms');
  const src = fs.readFileSync(RUN, 'utf8');
  const kindOf = new Function('src', /const kindOf = \(src\) => \{([\s\S]*?)\n\};/.exec(src)[1]);
  T.must(kindOf(fs.readFileSync(path.join(REVIEW, 'r63-bundle-fresh.mjs'), 'utf8')) === 'repo', 'r63 (ROOT from its own file) runs in place');
  T.must(kindOf(fs.readFileSync(path.join(REVIEW, 'r8-shop.mjs'), 'utf8')) === 'laid', 'r8 runs in the laid copy');
  const bad = spawnSync(process.execPath, [RUN, 'no-such-test-word'], { encoding: 'utf8', timeout: 60000 });
  T.must(bad.status !== 0 && /no test matches/.test(bad.stdout), 'a word that matches nothing fails');
}
const readme = fs.readFileSync(path.join(REVIEW, 'README.md'), 'utf8');
for (const f of fs.readdirSync(REVIEW).filter((x) => /^r\d+.*\.mjs$/.test(x))) T.must(readme.includes('`' + f + '`'), `the README has a row for ${f}`);
T.end();
