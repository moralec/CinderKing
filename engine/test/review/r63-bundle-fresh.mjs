// Review 63 (engine audit A4, 13 Dec; the author, page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): `tests/run.mjs --bundle` tests
// today's engine. It built a bundle only when engine/dist/game.js was missing, and that file was from 2 Dec, so --bundle ran an
// 11-day-old engine (every test WAITed on capabilities it lacked). Here a stale engine/dist/game.js is planted (one that throws), and
// --bundle must still pass ui.title.new: the suite builds its own bundle from engine/build.mjs --bundle-only every time.
// Also engine/package.json's ship script must work from engine/ (it named --content ., and engine/ holds no data/): it takes the game
// folder from GAME_DIR (default ., the pipeline's laid-out copy); it names no game, as lift.boundary asks.
// Run from anywhere: node engine/test/review/r63-bundle-fresh.mjs
import fs from 'node:fs'; import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };

const dist = path.join(ROOT, 'engine/dist'), file = path.join(dist, 'game.js');
const had = fs.existsSync(file) ? fs.readFileSync(file) : null, hadDir = fs.existsSync(dist);
fs.mkdirSync(dist, { recursive: true });
fs.writeFileSync(file, 'throw new Error("r63: a stale bundle");\n');
try {
  const r = spawnSync('node', [path.join(ROOT, 'tests/run.mjs'), '--v2', '--content', path.join(ROOT, 'cinderking'), '--fast', '--bundle', '--only', 'ui.title.new'],
    { cwd: ROOT, encoding: 'utf8', timeout: 300000 });
  const outp = (r.stdout || '') + (r.stderr || '');
  must(/^PASS\s+ui\.title\.new/m.test(outp), '--bundle passes ui.title.new with a stale engine/dist/game.js planted: ' + (outp.split('\n').find((l) => /ui\.title\.new/.test(l)) || outp.slice(-300)));
} finally {
  if (had) fs.writeFileSync(file, had); else { fs.rmSync(file, { force: true }); if (!hadDir) fs.rmSync(dist, { recursive: true, force: true }); }
}
// GAME_DIR=<game folder> npm run ship from engine/ builds (into engine/ship, ignored)
const s = spawnSync('npm', ['run', 'ship', '--silent'], { cwd: path.join(ROOT, 'engine'), encoding: 'utf8', timeout: 120000, env: { ...process.env, GAME_DIR: path.join(ROOT, 'cinderking') } });
must(s.status === 0 && fs.existsSync(path.join(ROOT, 'engine/ship/data/game.json')), 'npm run ship works from engine/: ' + (s.stderr || '').slice(-200));
console.log(ok ? 'PASS r63-bundle-fresh' : 'FAIL r63-bundle-fresh');
process.exit(ok ? 0 : 1);
