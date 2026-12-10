// step 969 (systems/arena.js: opening, and the panels' ink): node plans/v2-arena-fix/tests/step-969.mjs   (in the build folder)
// Found on the first arena build (7 Dec): the game's frames call update() while open() still waits for its pictures to load,
// and draw() then reads sprites not made yet (TypeError on the first frame); and the panels' words took the pages' dark ink,
// the same colour as the arena's panels. Now nothing steps until open() has drawn the fight (update does nothing, stepN throws),
// and the panels' words are written in layouts.arena.inks.text when it is given.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-969: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-969: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
const here = path.dirname(new URL(import.meta.url).pathname);
try {
  const { F, stage, spec } = await import(pathToFileURL(path.join(here, '_stage.mjs')).href);
  const Ar = await import(pathToFileURL(path.resolve(process.cwd(), 'systems/arena.js')).href);
  const PANELS = { hero: { panel: [4, 4, 150, 24], name: [10, 8], hp: [148, 8] }, foe: { panel: [166, 4, 150, 24], name: [172, 8] } };
  // 1. the picture loads slowly, as on a real screen: frames come while open() waits
  const e = await stage();
  Object.assign(e.content.layouts.arena, { panels: PANELS }); e.content.layouts.arena.inks.text = '#f8f8e8';
  let release; const slow = new Promise((r) => { release = r; });
  const load = e.screen.loadImage; e.screen.loadImage = (k, u) => { load(k, u); return slow; };
  const ar = Ar.createArena(e);
  ar.open(spec(e, 'rat', { backdrop: 'cellar' }));
  await F.flush();
  let threw = null;
  try { for (let i = 0; i < 5; i++) ar.update(1000 / 60); } catch (x) { threw = x; }
  must(!threw, `update() while the fight is still opening does nothing (got ${threw && threw.message})`);
  must(ar.view() && ar.view().steps === 0, `no step is taken while it opens (got ${ar.view() && ar.view().steps})`);
  let t2 = null; try { ar.stepN(1); } catch (x) { t2 = x; }
  must(t2 && /opening/.test(t2.message), `stepN() while it opens throws, saying so (got ${t2 ? t2.message : 'no error'})`);
  release(); for (let i = 0; i < 10; i++) await F.flush();
  for (let i = 0; i < 3; i++) ar.update(1000 / 60);
  must(ar.view().steps === 3, `once drawn, frames step it (3 frames of 1/60 s: 3 steps; got ${ar.view().steps})`);
  // 2. the panels' words in inks.text
  const words = e.text.live().filter((t) => t.y === 8);
  must(words.length === 3 && words.every((t) => t.opts.ink === '#f8f8e8'), `the names and Rowan's HP in inks.text (got ${JSON.stringify(words.map((t) => [t.str, t.opts.ink]))})`);
  ar.close();
  // 3. without inks.text, the pages' own ink, as before
  const e2 = await stage(); Object.assign(e2.content.layouts.arena, { panels: PANELS }); delete e2.content.layouts.arena.inks.text;
  const a2 = Ar.createArena(e2); a2.open(spec(e2, 'rat')); for (let i = 0; i < 10; i++) await F.flush();
  const w2 = e2.text.live().filter((t) => t.y === 8);
  must(w2.length === 3 && w2.every((t) => t.opts.ink === e2.content.layouts.parts.ink), `no inks.text: the pages' ink (got ${JSON.stringify(w2.map((t) => t.opts.ink))})`);
} catch (x) { failed++; console.log(`FAIL step-969: ${x && x.stack || x}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-969' : 'PASS step-969'); process.exit(failed ? 1 : 0);
