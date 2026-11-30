// lib.mjs - shared by the step tests of rounds 4a to 4d (plans/r4-fix4a/tests/chunk-NN.mjs from 80, r4-fix4b from 110, r4-fix4c from 150, r4-fix4d from 170).
//   node plans/r4-fix4a/tests/chunk-NN.mjs [game dir]      (in the game folder; exit 0 = pass)
//
// A step test has two halves, and both must pass:
//   1. the step's own check     run(NN, { ... }, async (t) => { ... })   on a fresh page of the game, with real keys
//   2. the game's own test suite, the tests the step is about and a short regression:
//        must: [ids]   tests that must PASS now (also the ones the suite still lists as expected failures)
//        also: [ids]   tests that must not get worse (they run; an expected failure may stay one)
//      plus CORE (the start screen, the menu, a shop, a battle, rounds 1-3 again), unless core: false.
//
// The suite is The Cinder King's own (tests/run.mjs: README.md there is the contract). It is found through the env CINDER_TESTS,
// or as projects/cinder-king/tests in a folder above this file or above the game, or as tests/ beside the game folder.
// `t` is the suite's test context (lib/harness.mjs): t.play() t.open() t.ev(js) t.A() t.B() t.START() t.arrow(dir) t.key(name)
// t.menu(entry) t.cursorTo(re) t.readAll() t.state() t.texts() t.lines() t.grab() t.share(box, fn) t.motion(box) t.signature()
// and in the page window.T (T.texts, T.lines, T.marked, T.sprites, T.state, T.go, T.standBy, T.shut, T.hookPress, T.hookPlay, ...).
// This file adds t.file(rel), t.json(rel), t.tags(), t.asset(name), t.newTag(name) and prints the PASS / FAIL lines.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';

const SELF = path.dirname(fileURLToPath(import.meta.url));
const MAIN = process.argv[1] ? path.dirname(path.resolve(process.argv[1])) : SELF;      // the tests folder of the round that runs
export const GAME = path.resolve(process.argv[2] || process.cwd());
export const ASSETS = path.join(MAIN, '..', 'assets');
export const CORE = ['engine.replay', 'engine.drawn', 'ui.title.new', 'ui.menu.pages', 'ui.shop.buy', 'ui.layout.battle', 'data.placed'];
// from step 136 people stand in the rooms of their trades: the suite's data.placed still wants every person on the map of their
// zone (the author's decision of 23 Nov, round-5 idea 2, changes that; the edit of the suite is proposed, not made). The steps
// from 136 run CORE without it (core: false, also: CORE_IN) and check the places themselves.
export const CORE_IN = CORE.filter((id) => id !== 'data.placed');
export const DATA_IN = ['data.zones', 'data.people', 'data.quests', 'data.quests.flow', 'data.quests.rewards', 'data.orphans', 'data.sprites', 'data.rest', 'data.notes', 'data.defeat', 'data.reachable'];

function findSuite() {
  const cands = [];
  if (process.env.CINDER_TESTS) cands.push(process.env.CINDER_TESTS);
  for (const from of [SELF, GAME]) for (let d = from, i = 0; i < 12; i++, d = path.dirname(d)) cands.push(path.join(d, 'projects', 'cinder-king', 'tests'));
  cands.push(path.join(GAME, '..', 'tests'), path.join(GAME, 'tests'), '/home/moralec/Work/localAI/projects/cinder-king/tests');
  return cands.find((d) => fs.existsSync(path.join(d, 'run.mjs')) && fs.existsSync(path.join(d, 'lib', 'harness.mjs'))) || null;
}
export const SUITE = findSuite();

export const file = (rel) => { const f = path.join(GAME, rel); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null; };
export const asset = (name) => fs.readFileSync(path.join(ASSETS, name), 'utf8');
export const tags = () => [...(file('index.html') || '').matchAll(/<script src="js\/([\w-]+)\.js">/g)].map((m) => m[1]);
/** data/world.json (or another JSON file) of the game, read from disk; a clear error when it is not JSON */
export function json(rel = 'data/world.json') {
  const raw = file(rel); if (raw == null) throw new Error(`${rel} is missing`);
  try { return JSON.parse(raw); } catch (e) { throw new Error(`${rel} is not valid JSON any more (${String(e.message).slice(0, 110)}): a comma is missing or left over near the line you changed. Check with: python3 -c "import json; json.load(open('${rel}'))"`); }
}
/** a new-file step: js/<name>.js exists, its tag is in index.html before js/title.js (which stays the last tag) and after `after` */
export function newTag(name, after = null) {
  const t = tags();
  if (file(`js/${name}.js`) == null) throw new Error(`js/${name}.js is missing`);
  if (!t.includes(name)) throw new Error(`index.html needs <script src="js/${name}.js"></script>, just before the tag of js/title.js`);
  if (t[t.length - 1] !== 'title') throw new Error(`index.html: js/title.js must stay the LAST script tag (the last one is js/${t[t.length - 1]}.js): put the new tag just before it`);
  if (t.filter((x) => x === name).length > 1) throw new Error(`index.html has the tag of js/${name}.js twice`);
  if (after && t.indexOf(name) < t.indexOf(after)) throw new Error(`index.html: the tag of js/${name}.js must come after the tag of js/${after}.js`);
}

/** run the game's suite: resolves { ok, summary, fails: [lines] } */
export function suite(only, must = [], extra = []) {
  return new Promise((resolve) => {
    const args = [path.join(SUITE, 'run.mjs'), GAME, '--only', only.join(',')]; if (must.length) args.push('--must', must.join(',')); args.push(...extra);
    const c = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'] }); let out = '';
    c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; });
    c.on('close', (code) => { const lines = out.split('\n'), sum = lines.find((l) => l.startsWith('SUMMARY ')); let summary = null; try { summary = JSON.parse(sum.slice(8)); } catch { /* no summary */ }
      const fails = []; lines.forEach((l, i) => { if (/^FAIL /.test(l)) fails.push((l.slice(0, 160) + ' :: ' + (lines[i + 1] || '').trim()).slice(0, 700)); });
      resolve({ ok: code === 0 && !!summary && summary.ok, code, summary, fails, tail: lines.slice(-6).join('\n').slice(-600) }); });
  });
}

/** the step test: run(NN, { must, also, core, fights, limitMs }, body) or run(NN, body) */
export async function run(n, opts, body) {
  if (typeof opts === 'function') { body = opts; opts = {}; }
  const tag = `chunk-${String(n).padStart(2, '0')}`, must = opts.must || [], also = opts.also || [];
  let failed = false;
  const fail = (msg) => { failed = true; console.log(`FAIL ${tag}: ${msg}`); };
  if (!SUITE) { fail('the game\'s test suite was not found (projects/cinder-king/tests/run.mjs): set the env CINDER_TESTS to its folder'); process.exit(1); }
  if (!fs.existsSync(path.join(GAME, 'index.html'))) { fail(`no index.html in ${GAME} (run this from the game folder)`); process.exit(1); }
  // 1. the step's own check
  if (body) {
    const { Session } = await import(pathToFileURL(path.join(SUITE, 'lib', 'harness.mjs')).href);
    const limit = Math.min(opts.limitMs || 120000, 120000);
    let s = null, timer;
    try {
      s = await Session.start(GAME); const t = s.t;
      Object.assign(t, { n, file, json, tags, asset, newTag, game: GAME });
      await Promise.race([(async () => { await body(t); })(), new Promise((_, rej) => { timer = setTimeout(() => rej(new Error(`the step's own check did not finish in ${limit / 1000} s`)), limit); })]);
      const errs = s.errors(); if (errs.length) throw new Error('console errors on the page: ' + [...new Set(errs)].slice(0, 3).join(' | ').slice(0, 500));
      console.log(`PASS ${tag}: the step's own check`);
    } catch (e) { fail(String((e && e.message) || e).split('\n').slice(0, 3).join(' ').slice(0, 900)); }
    finally { clearTimeout(timer); if (s) await s.close().catch(() => {}); }
  }
  // 2. the suite: the step's tests must pass, the regression must not fail (skipped when the own check failed: fix that first)
  if (!failed) {
    const only = [...new Set([...must, ...also, ...(opts.core === false ? [] : CORE)])];
    if (only.length) {
      const r = await suite(only, must, opts.fights ? ['--fights', String(opts.fights)] : []);
      if (r.ok) console.log(`PASS ${tag}: the game's suite (${r.summary.pass + r.summary.xpass} pass${must.length ? '; must: ' + must.join(' ') : ''})`);
      else { for (const f of r.fails.slice(0, 6)) console.log('  ' + f);
        fail(r.summary ? `${r.summary.fail} test(s) of the game's suite fail: ${r.summary.failed.join(' ')} (lines above). One alone: node ${path.join(SUITE, 'run.mjs')} . --only <id> --must <id>` : `the game's suite did not run: ${r.tail}`); }
    }
  }
  console.log(failed ? `FAIL ${tag}` : `PASS ${tag}`);
  process.exit(failed ? 1 : 0);
}
