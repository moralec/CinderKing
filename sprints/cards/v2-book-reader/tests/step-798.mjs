// step 798 (test/data-check.mjs, the books section): node plans/v2-book-reader/tests/step-798.mjs   (in the build folder; exit 0 = pass)
// The data check passes on the build's data and prints "books checked: 3"; then, on copies of the build with one thing broken each, it
// fails naming it: a chapter with no paragraphs, a book with no cover colours, a picture that is not there, a picture of the wrong size.
import path from 'node:path'; import fs from 'node:fs'; import os from 'node:os'; import {spawnSync} from 'node:child_process';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-798: ${msg}`); } };
const run = (dir) => { const r = spawnSync('node', ['test/data-check.mjs'], {cwd: dir, encoding: 'utf8', timeout: 120000}); return {code: r.status, out: (r.stdout || '') + (r.stderr || '')}; };
try {
const ok = run(process.cwd());
must(ok.code === 0 && /data-check: all good/.test(ok.out), `node test/data-check.mjs passes on the build's data (exit ${ok.code}: ${ok.out.split('\n').filter((l) => /^FAIL/.test(l)).slice(0, 5).join(' | ')})`);
must(/books checked: [3-9]/.test(ok.out), 'and prints "books checked: <n>" (3 then; more since Orwyn\'s library, 28 Nov)');
const src = fs.readFileSync(path.resolve(process.cwd(), 'test/data-check.mjs'), 'utf8');
must(!/B\.foot\[1\]|B\.list\[1\]|ch\.pages/.test(src), 'the old book layout (foot, list, chapter pages) is no longer read');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v2br-798-'));
const copy = (name, change) => {
  const dir = path.join(tmp, name);
  fs.cpSync(process.cwd(), dir, {recursive: true, filter: (f) => !f.includes(`${path.sep}plans${path.sep}`) && !f.endsWith(`${path.sep}plans`) && !f.includes('node_modules')});
  const rw = (rel, fn) => { const f = path.join(dir, rel); const j = JSON.parse(fs.readFileSync(f, 'utf8')); fn(j); fs.writeFileSync(f, JSON.stringify(j, null, 1)); };
  change(rw, dir); return run(dir);
};
let r = copy('paras', (rw) => rw('data/story/P.json', (p) => { p.texts['book-hearth'].chapters[1].paras = []; }));
must(r.code !== 0 && /book book-hearth chapter 1: needs a title and paragraphs/.test(r.out), `a chapter with no paragraphs fails naming it (${r.out.split('\n').filter((l) => /^FAIL/.test(l)).slice(0, 3).join(' | ')})`);
r = copy('covers', (rw) => rw('data/layouts.json', (l) => { delete l.book.covers['book-hearth']; }));
must(r.code !== 0 && /book book-hearth: no cover colours/.test(r.out), `a book with no cover colours fails naming it (${r.out.split('\n').filter((l) => /^FAIL/.test(l)).slice(0, 3).join(' | ')})`);
r = copy('missing', (rw) => rw('data/story/P.json', (p) => { p.texts['book-aldermoor'].chapters[0].pic = {src: 'assets/books/no-such.png', w: 10, h: 10}; }));
must(r.code !== 0 && /assets\/books\/no-such\.png missing/.test(r.out), `a picture that is not there fails naming it (${r.out.split('\n').filter((l) => /^FAIL/.test(l)).slice(0, 3).join(' | ')})`);
r = copy('size', (rw) => rw('data/story/P.json', (p) => { p.texts['book-aldermoor'].chapters[0].pic.w = 120; }));
must(r.code !== 0 && /star-that-fell\.png is 129 x 180, the data says 120 x 180/.test(r.out), `a picture whose size the data gets wrong fails (${r.out.split('\n').filter((l) => /^FAIL/.test(l)).slice(0, 3).join(' | ')})`);
fs.rmSync(tmp, {recursive: true, force: true});
} catch (x) { failed++; console.log(`FAIL step-798: ${x && x.message}`); }
console.log(failed ? 'FAIL step-798' : 'PASS step-798'); process.exit(failed ? 1 : 0);
