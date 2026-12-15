// Review 117 (engine audit H5e, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): dead and doubled code in the walk, the
// actors and the animals. The four directions' steps and opposites were written about nine times (reach, people, worldmap, converse,
// arena, actors twice, walk twice, Gear); core/dirs.js has them once. A person's `pose` was carried from the story to the actors and
// drawn by nothing; it goes (schema, story, main, people, actors, the compiler). setOutfit kept an unread oldOutfit; the walk reset
// `fought` on the free-cell path though only a fight sets it, after the reset. Node: one table each, no pose, no leftovers. Run from
// the build folder.
import fs from 'node:fs'; import path from 'node:path'; import {load, harness} from './_lib.mjs';
const T = harness('r117-dead-walk-code');
const src = (f) => fs.readFileSync(path.resolve(f), 'utf8');
let D = null; try { D = await load('core/dirs.js'); } catch (e) { D = null; }
T.must(D && D.STEP && D.STEP.up[1] === -1 && D.STEP.right[0] === 1 && D.OPPOSITE.left === 'right' && D.DIRS.length === 4, 'core/dirs.js gives STEP, OPPOSITE and DIRS');
const files = ['systems/reach.js', 'systems/people.js', 'pages/worldmap.js', 'systems/converse.js', 'systems/arena.js', 'systems/actors.js', 'systems/walk.js', 'pages/gear.js'];
const table = /up: \[0, -1\]|up: 'down', down: 'up'|\{ left: -1, right: 1, up: 0, down: 0 \}|=== 'left' \? -1 : (dir|action) === 'right'|dir === 'up' \? -1 : dir === 'down'/;
for (const f of files) T.must(!table.test(src(f)), `${f} keeps no direction table of its own`);
T.must(!/\bpose\b/.test(src('systems/actors.js').replace(/\/\/.*$/gm, '')), 'actors.js carries no pose');
T.must(!/\bpose\b/.test(src('systems/people.js').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')), 'people.js carries no pose');
T.must(!/pose: p\.pose/.test(src('core/story.js')) && !/step\.pose/.test(src('systems/handlers.js')), 'story.js and the place command (systems/handlers.js) carry no pose');
const schema = JSON.parse(src('core/schema.json'));
T.must(!JSON.stringify(schema).includes('"may":["facing","pose"]'), 'the schema\'s place step has no pose');
T.must(!/oldOutfit/.test(src('systems/actors.js')), 'setOutfit keeps no oldOutfit');
T.must((src('systems/walk.js').match(/fought = false/g) || []).length === 1, 'the walk sets fought false once, at the press');
T.end();
