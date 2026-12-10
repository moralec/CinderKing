// step 962 (main.js: the arena in the frame list): node plans/v2-arena-screen/tests/step-962.mjs   (in the build folder; exit 0 = pass)
// Design action-battle, "Fixed steps, the frame loop and the tests": main.js makes engine.arena (systems/arena.js createArena) when the
// game has the arena's look (layouts.json arena) and puts its update in the frame list, with the frame's time from the clock
// (clock.now() since the last frame; 0 on the first). main.js starts Phaser, so it is read, not run; the frame function is then run.
import path from 'node:path'; import fs from 'node:fs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-962: ${msg}`); } };
try {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'main.js'), 'utf8');
  must(/import\s*\{\s*createArena\s*\}\s*from\s*'\.\/systems\/arena\.js'/.test(src), 'main.js imports createArena from ./systems/arena.js');
  const i = src.indexOf('engine.arena = createArena(engine)');
  must(i > 0, 'main.js sets engine.arena = createArena(engine)');
  const before = src.slice(Math.max(0, i - 200), i);
  must(/if\s*\(\s*engine\.content\.layouts\s*&&\s*engine\.content\.layouts\.arena\s*\)\s*\{\s*$/.test(before.trimEnd() + ' '), 'only when the game has layouts.arena (`if (engine.content.layouts && engine.content.layouts.arena) {`)');
  must(src.indexOf('engine.arena = createArena(engine)') > src.indexOf('engine.battle = createBattle(engine)'), 'engine.arena is made after engine.battle');
  // the frame function: taken from the source and run on a clock moved by hand
  const m = src.slice(i).match(/let lastFrame = null;\s*everyFrame\.push\(\(\) => \{([\s\S]*?)\n\s*\}\);/);
  must(m, 'a frame function follows: `let lastFrame = null; everyFrame.push(() => { ... });`');
  if (m) {
    let now = 1000; const got = [];
    const run = new Function('clock', 'engine', 'let lastFrame = null; return () => {' + m[1] + '\n};');
    const f = run({ now: () => now }, { arena: { update: (ms) => got.push(ms) } });
    f(); now += 16.5; f(); now += 33.25; f(); f();
    must(JSON.stringify(got) === JSON.stringify([0, 16.5, 33.25, 0]), `each frame gives update(ms) the clock's time since the last frame, 0 the first time (got ${JSON.stringify(got)})`);
  }
} catch (x) { failed++; console.log(`FAIL step-962: ${x && x.stack || x}`); }
console.log(failed ? 'FAIL step-962' : 'PASS step-962'); process.exit(failed ? 1 : 0);
