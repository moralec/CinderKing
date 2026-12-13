// Review 72 (engine audit C1, 13 Dec; the author, page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): the balance simulator sees every
// kind of player. arenaInput is pure and lives in core/arena-input.js (systems/arena.js re-exports it), so tools/arena/sim.mjs no
// longer imports the screen; the simulator has the `mash` and `mash9` players and `--gear` (the Chapter 1 kit), and `--table`.
// Node only, on the repo (CINDER_ROOT, else this machine's working copy): the files, then a short run of the simulator.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url';
const ROOT = process.env.CINDER_ROOT || '/home/moralec/Work/CinderKing';
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const core = path.join(ROOT, 'engine/core/arena-input.js');
must(fs.existsSync(core), 'core/arena-input.js exists');
if (fs.existsSync(core)) {
  const src = fs.readFileSync(core, 'utf8');
  must(!/from '\.\.\/systems\//.test(src) && !/engine\.|screen/.test(src.replace(/^\s*\/\/.*$/gm, '')), 'core/arena-input.js imports no system and reads no engine or screen');
  const { arenaInput } = await import(pathToFileURL(core).href);
  must(typeof arenaInput === 'function', 'core/arena-input.js exports arenaInput');
}
const sim = fs.readFileSync(path.join(ROOT, 'tools/arena/sim.mjs'), 'utf8');
must(!/systems\/arena\.js/.test(sim.replace(/^\s*\/\/.*$/gm, '')), 'the simulator does not import systems/arena.js');
let out = '';
try {
  out = execFileSync('node', ['tools/arena/sim.mjs', '--n', '20', '--level', '3', '--foes', 'giant-rat,wolf', '--bots', 'stand,mash,mash9', '--gear'], { cwd: ROOT, encoding: 'utf8' });
} catch (e) { out = 'threw: ' + (e.stderr || e.message); }
must(/the Chapter 1 kit/.test(out), '--gear runs with the Chapter 1 kit (' + out.split('\n')[0] + ')');
must(/giant-rat.*stand\s+\d+%.*mash\s+\d+%.*mash9\s+\d+%/.test(out), 'mash and mash9 are players (' + out.replace(/\n/g, ' | ').slice(0, 200) + ')');
// gear makes him stronger: the kit's stand rate against a wolf at level 1 is not below the unarmed one
const rateOf = (args) => { const o = execFileSync('node', ['tools/arena/sim.mjs', '--n', '60', '--level', '1', '--foes', 'wolf', '--bots', 'stand', ...args], { cwd: ROOT, encoding: 'utf8' }); return Number((o.match(/stand\s+(\d+)%/) || [])[1]); };
let bare = NaN, kit = NaN;
try { bare = rateOf([]); kit = rateOf(['--gear']); } catch (e) { /* the old simulator: no --gear, caught above */ }
must(kit > bare, 'the kit wins more than bare hands against a wolf at level 1 (' + bare + '% -> ' + kit + '%)');
console.log(ok ? 'PASS r72-sim-every-player' : 'FAIL r72-sim-every-player');
process.exit(ok ? 0 : 1);
