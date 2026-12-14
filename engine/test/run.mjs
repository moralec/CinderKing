// engine/test/run.mjs: runs the engine's review tests (engine/test/review/r*.mjs) and prints each one's result and time (engine
// audit H6b). Two kinds:
//   laid  - the most: run in a laid-out copy, the engine with a game folder's data/ and assets/ over it (the layout build.mjs writes
//           and sprints/v2pipe.sh uses), the copy's folder as the working folder. Their stand-ins are in engine/test/fixtures (H6a).
//   repo  - the few that find the repository from their own place (ROOT three folders up: the ship and bundle tests r60-r63 and the
//           like): run where they are, from the repository.
// A test may say which it is with a line `// runs: repo` or `// runs: laid`; otherwise one that works ROOT out from its own file is
// repo and every other is laid.
//
//   node engine/test/run.mjs                      every test, one at a time
//   node engine/test/run.mjs r36 r118 fixtures    only the tests whose name has one of these words
//   --content <folder>                            the game folder laid over the engine (default: cinderking, beside engine/)
//   -j <n>                                        run n at a time (default 1; the browser tests start their own Chromium each)
//   --json <file>                                 also write [{test, kind, ok, ms}] there
//   --timeout <s>                                 a test that runs longer fails (default 600)
// Exit 0 when every test run passed.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';

const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.dirname(ENGINE);
const REVIEW = path.join(ENGINE, 'test', 'review');

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); if (i < 0) return dflt; const v = args[i + 1]; args.splice(i, 2); return v; };
const content = path.resolve(ROOT, opt('--content', 'cinderking'));
const jobs = Math.max(1, parseInt(opt('-j', '1'), 10) || 1);
const jsonOut = opt('--json', null);
const timeoutS = parseInt(opt('--timeout', '600'), 10) || 600;
const words = args;

const kindOf = (src) => {
  const said = /^\/\/ runs: (repo|laid)\b/m.exec(src);
  if (said) return said[1];
  return /path\.resolve\(path\.dirname\(fileURLToPath\(import\.meta\.url\)\), '\.\.', '\.\.', '\.\.'\)/.test(src) ? 'repo' : 'laid';
};
const tests = fs.readdirSync(REVIEW).filter((f) => /^r\d+.*\.mjs$/.test(f)).sort((a, b) => parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10) || a.localeCompare(b))
  .filter((f) => !words.length || words.some((w) => f.includes(w)))
  .map((f) => ({ file: f, name: f.replace(/\.mjs$/, ''), kind: kindOf(fs.readFileSync(path.join(REVIEW, f), 'utf8')) }));
if (!tests.length) { console.log('no test matches ' + words.join(' ')); process.exit(1); }

// the laid copy: engine, then the game folder's data/ and assets/ over it (as build.mjs and v2pipe.sh lay it out)
let laid = null;
if (tests.some((t) => t.kind === 'laid')) {
  for (const d of ['data', 'assets']) if (!fs.existsSync(path.join(content, d))) { console.log(`the game folder ${content} has no ${d}/ (--content)`); process.exit(2); }
  laid = fs.mkdtempSync(path.join(os.tmpdir(), 'engine-tests-'));
  const skip = new Set(['ship', 'ship-web', 'node_modules', 'dist']);
  fs.cpSync(ENGINE, laid, { recursive: true, filter: (f) => !skip.has(path.relative(ENGINE, f).split(path.sep)[0]) });
  for (const d of ['data', 'assets']) fs.cpSync(path.join(content, d), path.join(laid, d), { recursive: true, force: true });
  // the build's tools (esbuild for the ship tests) are linked, not copied
  if (fs.existsSync(path.join(ENGINE, 'node_modules'))) fs.symlinkSync(path.join(ENGINE, 'node_modules'), path.join(laid, 'node_modules'), 'dir');
}

const runOne = (t) => new Promise((done) => {
  const cwd = t.kind === 'laid' ? laid : ROOT;
  const file = t.kind === 'laid' ? path.join(laid, 'test', 'review', t.file) : path.join(REVIEW, t.file);
  const t0 = Date.now(); let out = '';
  const p = spawn(process.execPath, [file], { cwd, env: process.env });
  p.stdout.on('data', (b) => { out += b; }); p.stderr.on('data', (b) => { out += b; });
  const timer = setTimeout(() => { out += `\n(stopped after ${timeoutS} s)`; p.kill('SIGKILL'); }, timeoutS * 1000);
  p.on('close', (code) => { clearTimeout(timer); done({ ...t, ok: code === 0, ms: Date.now() - t0, out }); });
});

const results = []; let next = 0;
const pad = Math.max(...tests.map((t) => t.name.length));
const worker = async () => {
  while (next < tests.length) {
    const r = await runOne(tests[next++]);
    results.push(r);
    console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name.padEnd(pad)}  ${r.kind.padEnd(4)}  ${(r.ms / 1000).toFixed(1).padStart(6)} s`);
    if (!r.ok) console.log(r.out.split('\n').filter((l) => l && !/^\s+at /.test(l)).slice(-12).map((l) => '      ' + l).join('\n'));
  }
};
const t0 = Date.now();
try { await Promise.all(Array.from({ length: Math.min(jobs, tests.length) }, worker)); }
finally { if (laid) fs.rmSync(laid, { recursive: true, force: true }); }

const failed = results.filter((r) => !r.ok);
console.log(`${failed.length ? 'FAIL' : 'OK'}: ${results.length - failed.length} pass, ${failed.length} fail, in ${((Date.now() - t0) / 1000).toFixed(0)} s` +
  (failed.length ? ` (${failed.map((r) => r.name).join(', ')})` : ''));
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(results.map(({ name, kind, ok, ms }) => ({ test: name, kind, ok, ms })), null, 1));
process.exit(failed.length ? 1 : 0);
