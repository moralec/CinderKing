#!/usr/bin/env node
// run.mjs - The Cinder King's own test suite: is this build a game a player can finish?
//
//   node tests/run.mjs [--game engine] [--content cinderking] [--only story,ui,...] [--skip id,id] [--fast] [--bundle]
//                      [--fights N] [--json FILE] [--shots DIR] [--save-at DIR] [--list]
//
// The build is the engine (engine/, the Phaser engine) with a game folder (cinderking/) served over it, opened in headless Chromium
// (/usr/bin/chromium, or the env Q1_CHROMIUM) on a free local port, and read only through window.__game. Nothing stays running.
// (The old v0.7 build, game/, was retired on 15 Dec 2026 with its mode of this runner, expected-failures.json and the tests that
// only applied to its data; git history keeps them. `--v2`, the flag that chose the engine build, is still accepted and does nothing.)
//
//   --game      the build folder (default ../engine beside this folder; also the first positional argument)
//   --content   the game folder (data/ and assets/) served over the engine folder and read as the data the suite checks (design
//               game-folder, D4); default ../cinderking beside this folder
//   --only      parts (data, credits, ui, story, balance, engine, v2, lift) or id prefixes (ui.shop, story.play.P)
//   --skip      ids or prefixes left out
//   --fast      leaves out the slow tests and stops a simulation early
//   --fights N  fights per boss in the balance simulation (default 400)
//   --json      write every result, with the balance table, to FILE
//   --shots     save a screenshot to DIR when a test fails
//   --bundle    open index-bundle.html with a bundle of today's engine, built here every time (engine/build.mjs --bundle-only)
//   --save-at   a folder: story.play.P writes the kept saves there (tests/saves/, design engine-rework "Guards"): after each of its
//               eight steps it saves through the hook and writes the stored text of the game's save, as it is, to P-<n>-<name>.json
//   --list      every test id with its status in v2-status.json
//
// Every test id must be in v2-status.json (kept, re-pointed, new or waiting; the run is refused otherwise). A test whose engine part
// or data has not landed is WAIT (not FAIL). Lines: PASS / FAIL / WAIT / SKIP (and RETIRED, should a status say so).
// Exit 0 = no FAIL. The last line is `SUMMARY {json}`. Node 22+ built-ins only; the browser driver is lib/driver.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { Session, loadData } from './lib/harness.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PARTS = ['data', 'credits', 'ui', 'story', 'balance', 'engine'];
const argv = process.argv.slice(2);
const VAL = new Set(['--only', '--skip', '--fights', '--json', '--shots', '--game', '--content', '--save-at']);
const opt = {}, rest = [];
for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (VAL.has(a)) opt[a.slice(2)] = argv[++i]; else if (a.startsWith('--')) opt[a.slice(2)] = true; else rest.push(a); }
const csv = (s) => (typeof s === 'string' ? s.split(',').map((x) => x.trim()).filter(Boolean) : []);
const hits = (id, pats) => pats.some((p) => id === p || id.startsWith(p + '.') || id.split('.')[0] === p);
const GAME = path.resolve(opt.game || rest[0] || path.join(HERE, '..', 'engine'));
const PAGE = opt.bundle ? 'index-bundle.html' : 'index.html';
// the game folder: its data/ and assets/ are served over the engine folder
const CONTENT = path.resolve(opt.content || path.join(HERE, '..', 'cinderking'));
if (!fs.existsSync(path.join(CONTENT, 'data', 'game.json'))) { console.error(`no data/game.json in ${CONTENT}: give the game folder with --content`); process.exit(2); }
const ONLY = csv(opt.only), SKIP = csv(opt.skip);
if (opt.help || opt.h) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).map((l) => l.slice(3)).join('\n')); process.exit(0); }
if (!fs.existsSync(path.join(GAME, PAGE))) { console.error(`no ${PAGE} in ${GAME}\nusage: node tests/run.mjs <game dir> [--only story,ui,...]`); process.exit(2); }
// --bundle: a bundle of today's engine, built here every time into a temp folder (nothing is written in the build). Before 13 Dec
// (engine audit A4) the folder's own dist/game.js was used when present, and engine/dist/game.js was from 2 Dec: --bundle tested an
// 11-day-old engine. The engine's own build makes it (build.mjs --bundle-only, a test build: the hook keeps its actions); an engine
// folder without build.mjs is bundled with esbuild directly, as before.
const OVERLAY = {};
if (opt.bundle) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ck-bundle-')), out = path.join(tmp, 'dist', 'game.js');
  if (fs.existsSync(path.join(GAME, 'build.mjs'))) execFileSync(process.execPath, [path.join(GAME, 'build.mjs'), '--bundle-only', '--out', tmp], { stdio: ['ignore', 'ignore', 'inherit'] });
  else {
    const esb = [process.env.ESBUILD, path.join(GAME, 'node_modules', '.bin', 'esbuild')].find((f) => f && fs.existsSync(f));
    if (!esb) { console.error(`--bundle: no build.mjs and no esbuild in ${GAME} (run npm install there, or set ESBUILD)`); process.exit(2); }
    fs.mkdirSync(path.dirname(out), { recursive: true });
    execFileSync(esb, [path.join(GAME, 'main.js'), '--bundle', '--format=iife', '--global-name=Game', `--outfile=${out}`, '--log-level=warning'], { stdio: 'inherit' });
  }
  OVERLAY['/dist/game.js'] = out;
}

class Skip extends Error {}
class Wait extends Error {}   // the engine part or the data this test needs has not landed yet
const tests = [];
let part = null;
const suite = {
  /** register a test. fn(t, ctx) may return a note. opts: { needs: id that must have passed, timeout: ms, slow: true } */
  test(id, what, fn, opts = {}) { if (!id.startsWith(part + '.')) throw new Error(`test id ${id} must start with ${part}.`); tests.push({ id, part, what, fn, opts }); },
  skip(why) { throw new Skip(why); },
  wait(why) { throw new Wait(why); },
};
const ctx = { dir: GAME, content: CONTENT, data: loadData(CONTENT, { v2: true }), args: opt, here: HERE, shared: {}, skip: suite.skip, wait: suite.wait, v2: true, fights: Math.max(20, parseInt(opt.fights || '400', 10)) };
const unregistered = {};   // a part file that cannot register on the v2 data (its ids are then reported from v2-status.json)
for (const [p, file] of [...PARTS.flatMap((x) => (x === 'story' ? [['story', 'play'], [x, x]] : [[x, x]])), ['v2', 'v2'], ['lift', 'lift']]) { part = p; const n0 = tests.length;   // story.play.P before the story checks it feeds
  try { (await import(`./${file}.mjs`)).default(suite, ctx); } catch (e) { tests.length = n0; unregistered[file] = String(e && e.message || e).split('\n')[0]; } }

// ---- the status of every test id (v2-status.json); a run is refused while an id is missing from it
const STATUS = JSON.parse(fs.readFileSync(path.join(HERE, 'v2-status.json'), 'utf8'));
const statusOf = (id) => { if (STATUS.tests[id]) return STATUS.tests[id];
  const fam = Object.keys(STATUS.families || {}).find((f) => id.startsWith(f.replace(/\*$/, ''))); return fam ? { ...STATUS.families[fam], family: fam } : null; };
{
  const lost = tests.filter((x) => !statusOf(x.id)).map((x) => x.id);
  if (lost.length) { console.error(`refused: ${lost.length} test id(s) are not in tests/v2-status.json: ${lost.join(' ')}\nevery test is kept, re-pointed, new or waiting there (DESIGN 8.1): add each with its status`); process.exit(2); }
  // the ids of v2-status.json that did not register on this build's data (a chapter not rebuilt, a part that cannot read the data):
  // they stay in the report, as WAIT or RETIRED, never dropped
  for (const [id, st] of Object.entries(STATUS.tests)) if (!tests.some((x) => x.id === id)) { const pt = id.split('.')[0];
    tests.push({ id, part: pt, what: st.what || '(not registered on this build\'s data)', fn: null, opts: { browser: false }, ghost: true }); }
}

const chosen = tests.filter((x) => (!ONLY.length || hits(x.id, ONLY)) && !hits(x.id, SKIP) && !(opt.fast && x.opts.slow));
if (opt.list) { for (const x of tests) console.log(`${x.id.padEnd(28)} ${(statusOf(x.id).status || '').padEnd(11)}${x.what}`); process.exit(0); }
// the tests a chosen test builds on run too (a chapter needs the chapters before it)
for (let grew = true; grew;) { grew = false; for (const x of [...chosen]) if (x.opts.needs && !chosen.some((c) => c.id === x.opts.needs)) { const d = tests.find((c) => c.id === x.opts.needs); if (d) { chosen.push(d); grew = true; } } }
chosen.sort((a, b) => tests.indexOf(a) - tests.indexOf(b));

const results = [], status = {};
let session = null, sessionFight = null;
// A test may ask for the menu fight (opts.fight: 'menu'): CinderKing fights in the arena (game.json "battle": "arena", restored 9 Dec),
// and the engine reads that once at start-up, so those tests get a session of their own whose data/game.json says "menu". The menu
// fight stays the engine's other kind (systems/battle.js), and its tests keep checking it on CinderKing's foes and data.
const MENU_OVERLAY = (() => {
  const g = JSON.parse(fs.readFileSync(path.join(CONTENT, 'data', 'game.json'), 'utf8'));
  if ((g.battle || 'menu') === 'menu') return null;
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ck-menu-fight-')), 'game.json');
  fs.writeFileSync(f, JSON.stringify(Object.assign({}, g, { battle: 'menu' }), null, 1));
  return Object.assign({}, OVERLAY, { '/data/game.json': f });
})();
const lazy = { // a browser only when a test opens the page; a new one after a test that hung, or when the fight kind changes
  async get(fight = null) {
    const want = fight === 'menu' && MENU_OVERLAY ? 'menu' : null;
    if (session && sessionFight !== want) await lazy.drop();
    if (!session) { sessionFight = want;
      session = await Session.start(GAME, { v2: true, page: PAGE, overlay: want ? MENU_OVERLAY : OVERLAY, data: ctx.data, content: CONTENT }); }
    return session; },
  async drop() { if (session) { const s = session; session = null; await s.close().catch(() => {}); } },
};
const PLAIN = { page: null, newErrors: () => [], t: { notes: [], data: {}, must(c, m) { if (!c) throw new Error(m); }, note(s) { this.notes.push(String(s)); } } };   // for tests that read files only
const first = (e) => String((e && e.message) || e).split('\n').slice(0, 3).join(' ').slice(0, 700);
const t0 = Date.now();
console.log(`The Cinder King test suite: ${GAME} (engine, ${PAGE}; game folder ${CONTENT})\n${chosen.length} of ${tests.length} tests${opt.fast ? ' (fast)' : ''}`);
for (const [f, e] of Object.entries(unregistered)) console.log(`note: ${f}.mjs does not register on this build's data (${e}); its ids are reported from v2-status.json`);

// ---- what this build offers, probed once on a fresh page and once after New game (the capabilities of v2-status.json)
const caps = {};
async function probe() {
  if (probe.done) return; probe.done = true;
  const C = STATUS.capabilities || {}, page = Object.entries(C).filter(([, c]) => c.page), data = Object.entries(C).filter(([, c]) => c.data);
  for (const [k, c] of data) { try { caps[k] = !!new Function('D', `return (${c.data});`)(ctx.data); } catch { caps[k] = false; } }
  if (!page.length) return;
  try { const s = await lazy.get(), t = s.t;
    const look = async () => { for (const [k, c] of page) if (!caps[k]) caps[k] = !!(await t.ev(`(() => { try { const g = window.__game, a = g.actions || {}; return !!(${c.page}); } catch (e) { return false; } })()`)); };
    await t.open(); await look(); await t.play().catch(() => {}); await look(); s.newErrors();
  } catch (e) { for (const [k] of page) caps[k] = caps[k] || false; }
}
const missingCaps = (st) => [].concat(st.needs || []).filter((k) => !caps[k]);

for (const x of chosen) {
  const started = Date.now(), r = { id: x.id, part: x.part, what: x.what, status: null, note: '', error: '' };
  const st = statusOf(x.id);
  if (st) { r.v2 = st.status; await probe(); }
  if (st && st.status === 'retired') { r.status = 'RETIRED'; r.note = st.why || ''; }
  else if (st && x.ghost) { r.status = 'WAIT'; r.note = `not registered on this build's data${unregistered[x.part === 'story' ? 'story' : x.part] ? ' (' + x.part + '.mjs: ' + unregistered[x.part] + ')' : ''}; until ${st.until || '?'}${st.source ? '; new source: ' + st.source : ''}`; }
  else if (st && missingCaps(st).length) { r.status = 'WAIT'; r.note = `until ${st.until || '?'} (needs ${missingCaps(st).join(', ')})`; }
  else if (x.opts.needs && status[x.opts.needs] !== 'PASS') { r.status = status[x.opts.needs] === 'WAIT' ? 'WAIT' : 'SKIP'; r.note = `needs ${x.opts.needs} (${status[x.opts.needs] || 'not run'})`; }
  else {
    const s = x.opts.browser === false ? PLAIN : await lazy.get(x.opts.fight).catch((e) => { r.status = 'FAIL'; r.error = 'browser: ' + first(e); return null; });
    if (s) {
      const t = s.t; t.notes = []; t.data = {}; s.newErrors();
      let timer;
      try {
        const limit = x.opts.timeout || 120000;
        const note = await Promise.race([x.fn(t, ctx), new Promise((_, rej) => { timer = setTimeout(() => rej(new Error(`the test did not finish in ${limit / 1000} s`)), limit); })]);
        const errs = s.newErrors();
        if (errs.length) throw new Error('console errors on the page: ' + [...new Set(errs)].slice(0, 3).join(' | ').slice(0, 500));
        r.status = 'PASS'; r.note = [note, ...t.notes].filter(Boolean).join('; ');
      } catch (e) {
        if (e instanceof Skip) { r.status = 'SKIP'; r.note = first(e); }
        else if (e instanceof Wait) { r.status = 'WAIT'; r.note = first(e); }
        else { r.status = 'FAIL'; r.error = first(e); r.note = t.notes.join('; ');
          if (opt.shots && s.page) { try { fs.mkdirSync(opt.shots, { recursive: true }); await t.shot(path.join(opt.shots, x.id + '.png')); } catch { /* no picture */ } }
          if (/did not finish in|evaluate timeout|CDP connection closed/.test(r.error)) await lazy.drop(); }
      } finally { clearTimeout(timer); }
      if (Object.keys(t.data).length) r.data = t.data;
    }
  }
  r.ms = Date.now() - started; status[x.id] = r.status; results.push(r);
  const tail = r.status === 'PASS' ? (r.note ? `  (${r.note})` : '') :
    ['SKIP', 'WAIT', 'RETIRED'].includes(r.status) ? `  ${r.note}` : `\n      ${r.error}${r.note ? `\n      (${r.note})` : ''}`;
  console.log(`${r.status.padEnd(5)} ${x.id.padEnd(26)} ${x.what}${tail}`);
}
await lazy.drop();

const count = (s) => results.filter((r) => r.status === s).length, ids = (s) => results.filter((r) => r.status === s).map((r) => r.id);
const summary = { game: GAME, date: new Date().toISOString(), seconds: Math.round((Date.now() - t0) / 1000), tests: results.length,
  pass: count('PASS'), fail: count('FAIL'), skip: count('SKIP'), wait: count('WAIT'), retired: count('RETIRED'),
  failed: ids('FAIL'), skipped: ids('SKIP'), waiting: ids('WAIT'), v2: true, page: PAGE, content: CONTENT, capabilities: caps };
const ok = summary.fail === 0;
summary.ok = ok;
if (opt.json) fs.writeFileSync(opt.json, JSON.stringify({ ...summary, results }, null, 1));
console.log(`\n${ok ? 'OK' : 'NOT OK'}: ${summary.pass} pass, ${summary.fail} fail, ${summary.skip} skipped, ${summary.wait} waiting, ${summary.retired} retired, in ${summary.seconds} s`);
console.log('SUMMARY ' + JSON.stringify(summary));
process.exit(ok ? 0 : 1);
