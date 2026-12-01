// step 939 (systems/walk.js: doors, exits and blocks answer through core/passage.js): node plans/v2-door-until/tests/step-939.mjs (build folder; exit 0 = pass)
// Design docs/designs/door-conditions/DESIGN.md D2, D3, D12 (approved 1 Dec). The walk asks core/passage.js whether a way is shut:
// walking into a door, A on a door, walking into the wall beside a door, walking into an exit or a block. A shut way says its line
// (the story's first, then the map's `shut`) and the hero stays; shut with no line, nothing is said; once its `until` holds he goes
// through. An exit with its own `to` and no gate is travelled. The blocks set on entering are the story's and the map's.
// In Node, on the sample game (test/sample-game) with the map "ways" of tests/_ways.mjs, and stand-ins for the screen.
import fs from 'node:fs'; import path from 'node:path';
import { waysEngine, LINES } from './_ways.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-939: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-939: no answer in 60 s'); process.exit(1); }, 60000);
const J = (x) => JSON.stringify(x);
try {
  const src = fs.readFileSync(path.resolve('systems/walk.js'), 'utf8');
  must(/from\s+'\.\.\/core\/passage\.js'/.test(src), "systems/walk.js imports from '../core/passage.js'");
  must(!/\b(lockFor|gateAt|closedBlocks)\b/.test(src), 'systems/walk.js no longer calls lockFor, gateAt or closedBlocks itself (core/passage.js does)');
  must(!/\b(Phaser|window|document)\b/.test(src) && !/export\s+default/.test(src), 'systems/walk.js: named exports only, no Phaser, window or document');
  const e = await waysEngine();
  const said = () => e.log.filter((l) => l.startsWith('run ')).join(' | ');
  const where = () => `${e.map.current().id} ${e.hero().x},${e.hero().y}`;
  const flag = (f) => { if (!e.state.flags.includes(f)) e.state.flags.push(f); };

  // ---- entering: the map's closed block is set
  await e.walk.enter('ways#start', null);
  must(e.log.includes('blocks fence'), `entering "ways": the closed blocks are the map's fence (log: ${e.log.filter((l) => l.startsWith('blocks')).join(' | ')})`);
  must(where() === 'ways 3,2', `set-up: the hero starts at ways#start, 3,2 (at ${where()})`);

  // ---- a shut door with a line: walking into it, A on it, the wall beside it
  await e.at(2, 1, 'up'); await e.press('up');
  must(said().includes(LINES['hut-shut']) && where() === 'ways 2,1', `walking into the shut hut door: its shut line, and the hero stays (said "${said()}", at ${where()})`);
  await e.at(2, 1, 'up'); await e.press('a');
  must(said().includes(LINES['hut-shut']) && where() === 'ways 2,1', `A on the shut hut door: its shut line, the hero stays (said "${said()}", at ${where()})`);
  await e.at(3, 1, 'up'); await e.press('up');
  must(said().includes(LINES['hut-shut']) && where() === 'ways 3,1', `walking into the wall beside the hut door: its shut line (said "${said()}", at ${where()})`);
  // ---- a shut door with no line: nothing said, the hero stays
  await e.at(5, 1, 'up'); await e.press('up');
  must(said() === '' && where() === 'ways 5,1', `walking into the shut shed door (no shut line): nothing is said, the hero stays (said "${said()}", at ${where()})`);
  // ---- open once its until holds
  flag('flag-hut'); await e.at(2, 1, 'up'); await e.press('up');
  must(e.map.current().id === 'sample-hall', `with flag-hut set, walking into the hut door goes in, to sample-hall (at ${where()})`);
  await e.at(2, 1, 'up'); await e.press('a');
  must(e.map.current().id === 'sample-hall', `with flag-hut set, A on the hut door goes in (at ${where()})`);

  // ---- exits
  await e.at(6, 2, 'right'); await e.press('right');
  must(said().includes(LINES['east-shut']) && where() === 'ways 6,2', `walking into the shut east exit: its line, the hero stays (said "${said()}", at ${where()})`);
  flag('flag-east'); await e.at(6, 2, 'right'); await e.press('right');
  must(e.map.current().id === 'sample-yard', `with flag-east set, the east exit is travelled to its own to, sample-yard (at ${where()})`);
  await e.at(1, 2, 'left'); await e.press('left');
  must(e.map.current().id === 'sample-yard', `the west exit (its own to, no until, no gate) is travelled (at ${where()})`);

  // ---- blocks
  await e.at(4, 2, 'down'); await e.press('down');
  must(said().includes(LINES['fence-shut']) && where() === 'ways 4,2', `walking into the shut fence block: its line, the hero stays (said "${said()}", at ${where()})`);
  flag('flag-fence'); await e.walk.refresh();
  must(e.log.includes('blocks '), `with flag-fence set, the blocks worked out again hold no fence (log: ${e.log.filter((l) => l.startsWith('blocks')).join(' | ')})`);
  e.log.length = 0; await e.press('down');
  must(where() === 'ways 4,3', `and the hero walks onto its cell (at ${where()})`);

  // ---- the story's locks and gates answer first
  e.state.flags = e.state.flags.filter((f) => f !== 'flag-hut');
  e.content.pack.locks = [{ door: 'ways#hut', when: 'test-storm', line: 'The story keeps it shut. (test lock)' }];
  flag('test-storm'); await e.at(2, 1, 'up'); await e.press('up');
  must(said().includes('test lock') && !said().includes(LINES['hut-shut']), `a story lock on the same door: its line, not the map's (said "${said()}")`);
  e.content.pack.gates = [{ map: 'ways', exit: 'east', until: 'test-never', line: 'The story\'s gate. (test gate)' }];
  await e.at(6, 2, 'right'); await e.press('right');
  must(said().includes('test gate') && where() === 'ways 6,2', `a closed story gate on an open map exit: the gate's line, the hero stays (said "${said()}")`);
  e.content.pack.gates = [{ map: 'ways', exit: 'east', until: 'test-never' }];
  await e.at(6, 2, 'right'); await e.press('right');
  must(e.map.current().id === 'sample-yard', `a closed story gate with neither line nor do, on an open map exit: the hero goes through (D12) (at ${where()})`);
  e.content.pack.gates = [{ map: 'ways', exit: 'east', until: 'test-done', do: [{ 'set-flag': 'test-done' }] }];
  await e.at(6, 2, 'right'); await e.press('right');
  must(said().includes('set-flag') && e.log.some((l) => l.startsWith('blocks')), `a closed story gate with a do: the do runs, and the blocks are worked out again (log: ${e.log.join(' | ').slice(0, 300)})`);
} catch (x) { failed++; console.log(`FAIL step-939: threw ${x && x.stack ? x.stack.split('\n').slice(0, 3).join(' ') : x}`); }
clearTimeout(dog);
console.log(failed ? `step-939: ${failed} check(s) failed` : 'step-939: all checks pass');
process.exit(failed ? 1 : 0);
