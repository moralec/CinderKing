// step 945 (main.js: engine.people, made before the walk): node plans/v2-people/tests/step-945.mjs (build folder; exit 0 = pass)
// Design docs/designs/behaviour-pieces/DESIGN.md D7 (approved 1 Dec). start() makes engine.people with createPeople(engine), after the
// actors and the runner and before the walk, whose refresh hands it the places. In Node: main.js still imports (so its module graph,
// systems/people.js, systems/converse.js and core/wander.js with it, loads), its source makes the people in that order. When the build
// folder has esbuild (node_modules/.bin/esbuild or $ESBUILD), the sample game's bundle is built too and must hold them; a folder without
// it (a bare checkout) skips that part and says so.
// (The boot in a browser is the laid-out run's: the review tests that open the real game, and the suite after landing.)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { use } from './_people.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-945: ${msg}`); } };
try {
  const main = await use('main.js');
  must(typeof main.start === 'function' && typeof main.buildHandlers === 'function' && typeof main.newGame === 'function', 'main.js still imports in Node and exports start, buildHandlers, newGame');
  const src = fs.readFileSync(path.resolve('main.js'), 'utf8');
  must(/import\s*\{\s*createPeople\s*\}\s*from\s+'\.\/systems\/people\.js'/.test(src), "main.js imports createPeople from './systems/people.js'");
  const at = (re) => { const m = re.exec(src); return m ? m.index : -1; };
  const people = at(/engine\.people\s*=\s*createPeople\(\s*engine\s*\)/), walk = at(/engine\.walk\s*=\s*createWalk\(\s*engine\s*\)/);
  const actors = at(/engine\.actors\s*=\s*createActors\(\s*engine\s*\)/), runner = at(/engine\.runner\s*=\s*createRunner\(/);
  must(people > 0, 'start() sets engine.people = createPeople(engine)');
  must(people > actors && people > runner && people < walk, `engine.people is made after the actors and the runner and before the walk (at ${people}; actors ${actors}, runner ${runner}, walk ${walk})`);
  must((src.match(/createPeople\(/g) || []).length === 1, 'the people are made once');
  // its module graph: the three new files load from main.js's own imports
  const [P, C, W] = await Promise.all([use('systems/people.js'), use('systems/converse.js'), use('core/wander.js')]);
  must(typeof P.createPeople === 'function' && typeof C.talkTo === 'function' && typeof W.seedFor === 'function', 'systems/people.js, systems/converse.js and core/wander.js load and export createPeople, talkTo, seedFor');
  // the bundle builds with the people inside (only where the folder has esbuild)
  const hasEsbuild = [process.env.ESBUILD, path.resolve('node_modules', '.bin', 'esbuild')].some((x) => x && fs.existsSync(x));
  if (!hasEsbuild) console.log('step-945: no esbuild in this folder: the bundle check is skipped (main.js imported in Node above)');
  else {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'step-945-'));
    const r = spawnSync(process.execPath, ['build.mjs', '--content', 'test/sample-game', '--bundle-only', '--out', out], { encoding: 'utf8' });
    must(r.status === 0, `build.mjs --bundle-only fails: ${(r.stderr || r.stdout || '').split('\n').slice(0, 3).join(' | ')}`);
    const js = path.join(out, 'dist', 'game.js');
    const body = fs.existsSync(js) ? fs.readFileSync(js, 'utf8') : '';
    must(/createPeople/.test(body) && /talkTo/.test(body) && /seedFor/.test(body), 'dist/game.js holds createPeople, talkTo and seedFor (systems/people.js, systems/converse.js, core/wander.js)');
    fs.rmSync(out, { recursive: true, force: true });
  }
} catch (e) { failed++; console.log(`FAIL step-945: threw ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' ') : e}`); }
console.log(failed ? `step-945: ${failed} check(s) failed` : 'step-945: all checks pass');
process.exit(failed ? 1 : 0);
