// Review 61 (engine audit A2, 13 Dec; the author, page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): the test hook's set-up actions
// (addGold, addItem, grantXp, setFlag, travel, winBattle, forceDefeat, save, load...) are not offered to anyone with the console of a
// shipped build. engine/build.mjs builds the bundle with ENGINE_SHIP defined; hook.js then installs window.__game.actions only when
// the page's address asks for it (?test, as every harness does). The read-only hook (mode, idle, ready, party...) stays. The module
// page (engine/index.html, the suite's default) and the --bundle-only bundle (tests/run.mjs --bundle) keep the actions.
// Run from anywhere: node engine/test/review/r61-ship-no-cheats.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = await import(pathToFileURL(path.join(ROOT, 'tests/lib/driver.mjs')).href);
const { serve } = await import(pathToFileURL(path.join(ROOT, 'tests/lib/harness.mjs')).href);
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'r61-ship-'));
execFileSync('node', [path.join(ROOT, 'engine/build.mjs'), '--content', path.join(ROOT, 'cinderking'), '--out', out], { stdio: 'pipe' });
const look = async (url) => {
  const b = await D.launch({ width: 640, height: 480 });
  try {
    const p = await D.openPage(b, url, { width: 640, height: 480 });
    const t = await D.waitFor(p, 'window.__game && window.__game.mode === "title" && window.__game.idle', 20000);
    return { title: !!t, actions: await D.tryEval(p, 'typeof window.__game.actions', 'none'), reads: await D.tryEval(p, 'window.__game.ready === true && Array.isArray(window.__game.party)', false), errors: p.errors };
  } finally { await D.close(b); }
};
const shipSrv = await serve(out), devSrv = await serve(path.join(ROOT, 'engine'), { content: path.join(ROOT, 'cinderking') });
try {
  const plain = await look(shipSrv.url);
  must(plain.title, 'the shipped build reaches the title (' + plain.errors.slice(0, 2).join(' | ') + ')');
  must(plain.actions === 'undefined', 'the shipped build offers no actions (typeof __game.actions is ' + plain.actions + ')');
  must(plain.reads, 'the shipped build keeps the read-only hook');
  const asked = await look(shipSrv.url + '?test');
  must(asked.actions === 'object', 'the shipped build with ?test has the actions (got ' + asked.actions + ')');
  const dev = await look(devSrv.url);
  must(dev.actions === 'object', 'the module page has the actions without ?test (got ' + dev.actions + ')');
  must([plain, asked, dev].every((r) => r.errors.length === 0), 'no page errors: ' + [plain, asked, dev].flatMap((r) => r.errors).join(' | '));
} finally { await shipSrv.close(); await devSrv.close(); fs.rmSync(out, { recursive: true, force: true }); }
// the bundle on its own (--bundle-only, what tests/run.mjs --bundle serves) is a test build: no ENGINE_SHIP in it
const bo = fs.mkdtempSync(path.join(os.tmpdir(), 'r61-bundle-'));
execFileSync('node', [path.join(ROOT, 'engine/build.mjs'), '--bundle-only', '--out', bo], { stdio: 'pipe' });
must(!/ENGINE_SHIP\s*=\s*true|ENGINE_SHIP = !0/.test(fs.readFileSync(path.join(bo, 'dist/game.js'), 'utf8')), 'the --bundle-only bundle is not marked as shipped');
fs.rmSync(bo, { recursive: true, force: true });
console.log(ok ? 'PASS r61-ship-no-cheats' : 'FAIL r61-ship-no-cheats');
process.exit(ok ? 0 : 1);
