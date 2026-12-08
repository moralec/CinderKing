// step 955 (main.js, systems/gains.js: the looks dice): node plans/v2-looks-dice/tests/step-955.mjs   (in the build folder; exit 0 = pass)
// Design action-battle, "Looks dice": the screen flashes (fx's overlay loop) and the gain specks draw from their own looks dice,
// engine.looks, made at boot from Math.random and never saved. With specks shown, the world's dice (engine.rng) do not move, so a
// seeded play-through repeats however many pop-ups or flashes a fight or a storm brings.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-955: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-955: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
const here = path.dirname(new URL(import.meta.url).pathname);
const read = (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-955: ${rel} is missing`); process.exit(1); } return fs.readFileSync(f, 'utf8'); };
try {
  const main = read('main.js'), gains = read('systems/gains.js');
  // main.js (it starts Phaser, so it is read, not run): the looks dice are made in the engine object from Math.random, never from
  // the world's dice, and fx's flash loop is given them
  must(/\blooks:\s*makeRng\(\s*Math\.floor\(\s*Math\.random\(\)\s*\*\s*2147483647\s*\)\s*\)/.test(main), 'main.js: the engine object has `looks: makeRng(Math.floor(Math.random() * 2147483647))`');
  must(/random:\s*\(\)\s*=>\s*engine\.looks\.next\(\)/.test(main), 'main.js: fx is given `random: () => engine.looks.next()`');
  must(!/random:\s*\(\)\s*=>\s*engine\.rng/.test(main), 'main.js: fx is no longer given the world\'s dice (engine.rng)');
  must(!/engine\.rng/.test(gains), 'systems/gains.js no longer names engine.rng');
  // systems/gains.js, run on a small engine: specks for magic, HP and XP, with every draw on both dice counted
  const F = await import(pathToFileURL(path.join(here, 'fakes.mjs')).href);
  const { makeRng } = await import(pathToFileURL(path.resolve(process.cwd(), 'core/rng.js')).href);
  const { createGains } = await import(pathToFileURL(path.resolve(process.cwd(), 'systems/gains.js')).href);
  const data = JSON.parse(fs.readFileSync(path.join(here, '../assets/gains.json'), 'utf8'));
  const count = (d) => { const c = { n: 0, d: {} }; for (const k of Object.keys(d)) c.d[k] = (...a) => { if (k !== 'seed') c.n++; return d[k](...a); }; return c; };
  const world = count(makeRng(7)), looks = count(makeRng(11)), seed0 = world.d.seed();
  let now = 0;
  const e = { config: { TILE: 16 }, content: { layouts: { gains: data.layouts.gains }, texts: { gains: data.texts.gains }, items: {}, cast: { hero: { id: 'rowan' } } },
    rng: world.d, looks: looks.d, draw: F.fakeDraw(), text: F.fakeText(), clock: { now: () => now },
    screen: { loadImage: async () => {} }, actors: { where: () => ({ x: 10, y: 8 }) }, map: { toScreen: (x, y) => ({ x, y }) } };
  const G = createGains(e);
  for (let i = 0; i < 3; i++) G.show([{ kind: 'magic' }, { kind: 'hp', n: 5 }, { kind: 'xp', n: 9 }]);
  for (let i = 0; i < 10; i++) { now += 50; G.update(); await F.flush(); }
  const dots = e.draw.all.filter((h) => h.kind === 'rect' && h.w === 1 && h.h === 1).length;
  must(dots > 0, `set-up: specks were drawn (got ${dots})`);
  must(looks.n >= 2 * dots, `each speck's place came from the looks dice, two draws a speck (${dots} specks, ${looks.n} draws)`);
  must(world.n === 0, `with specks shown, the world's dice (engine.rng) were drawn ${world.n} times; they must not move`);
  must(world.d.seed() === seed0, 'the world\'s dice are where they were (seed() unchanged)');
} catch (x) { failed++; console.log(`FAIL step-955: ${x && x.stack || x}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-955' : 'PASS step-955'); process.exit(failed ? 1 : 0);
