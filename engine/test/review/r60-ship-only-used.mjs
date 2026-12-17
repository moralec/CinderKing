// Review 60 (engine audit A1, 13 Dec; the author, page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): the build ships only what the game
// uses. build.mjs copied the game folder's data/ and assets/ whole, so the test site served the story trees (data/story/story-tree-*.html:
// the whole story), the compiler's report (emit-engine-report.md, with local paths), the item drafts (items.P.json, items.1.json) and
// the voice manifest (assets/voice/manifest.json: every line as text). The story tools read them where they are (tools/story/compile.py,
// item_stories.py, tools/voice/make.py), so they stay in cinderking/; the build leaves them out. The credits (CREDITS.md, the SRD's
// ATTRIBUTION.md) still ship. Then the shipped folder boots headless from a plain static server to the title.
// Run from anywhere: node engine/test/review/r60-ship-only-used.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = await import(pathToFileURL(path.join(ROOT, 'tests/lib/driver.mjs')).href);
const { serve } = await import(pathToFileURL(path.join(ROOT, 'tests/lib/harness.mjs')).href);
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'r60-ship-'));
execFileSync('node', [path.join(ROOT, 'engine/build.mjs'), '--content', path.join(ROOT, 'cinderking'), '--out', out], { stdio: 'pipe' });
const files = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else files.push(path.relative(out, f)); } };
walk(out);
for (const f of ['data/story/story-tree-P.html', 'data/story/story-tree-1.html', 'data/story/emit-engine-report.md', 'data/story/items.P.json',
  'data/story/items.1.json', 'assets/voice/manifest.json']) must(!files.includes(f), `${f} is not shipped`);
must(!files.some((f) => f.startsWith('data/') && /\.(html|md)$/.test(f) && !/(^|\/)(CREDITS|ATTRIBUTION)\.md$/.test(f)), 'no other page or note under data/: ' + files.filter((f) => f.startsWith('data/') && /\.(html|md)$/.test(f)).join(', '));
must(!files.some((f) => /report/i.test(f)), 'no report shipped');
for (const f of ['index.html', 'dist/game.js', 'data/game.json', 'data/story/P.json', 'data/story/1.json', 'data/srd/ATTRIBUTION.md',
  'assets/music/CREDITS.md', 'assets/voice/CREDITS.md', 'data/maps/brindlemere.tmj']) must(files.includes(f), `${f} is shipped`);
// every voice file audio.json names is still there (the manifest goes, the voices stay)
const audio = JSON.parse(fs.readFileSync(path.join(out, 'data/audio.json'), 'utf8'));
const voiceFiles = JSON.stringify(audio.voices || {}).match(/assets\/voice\/[^"]+\.ogg/g) || [];
must(voiceFiles.every((f) => files.includes(f)), 'every voice audio.json names is shipped');

const srv = await serve(out), b = await D.launch({ width: 640, height: 480 });
try {
  const p = await D.openPage(b, srv.url, { width: 640, height: 480 });
  const t = await D.waitFor(p, 'window.__game && window.__game.mode === "title" && window.__game.idle', 20000);
  must(t, 'the shipped build boots to the title (errors: ' + p.errors.slice(0, 3).join(' | ') + ')');
  must(p.errors.length === 0, 'no page errors: ' + p.errors.join(' | '));
} finally { await D.close(b); await srv.close(); fs.rmSync(out, { recursive: true, force: true }); }
console.log(ok ? 'PASS r60-ship-only-used' : 'FAIL r60-ship-only-used');
process.exit(ok ? 0 : 1);
