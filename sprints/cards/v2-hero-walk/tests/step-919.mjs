// step 919 (systems/reach.js: the hero's id from the cast): node plans/v2-hero-walk/tests/step-919.mjs (build folder)
// Engine rework, Phase 1.1, row 1.1.1 (docs/designs/engine-rework/design.md; approved 30 Nov): what the hero can reach is worked out
// from the cast's hero (content.cast.hero.id), never 'rowan'. On the sample game (test/sample-game/:
// hero `tamsin`, the keeper `keeper-wren` at sample-hall 4,5), from New game: A beside the keeper opens the talk box.
import { openSample, rowanIn, arrow, walkTo } from './_sample.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-919: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-919: no answer in 150 s'); process.exit(1); }, 150000);
const J = (x) => JSON.stringify(x);
const left = rowanIn('systems/reach.js');
must(left.length === 0, `systems/reach.js still names rowan outside its comments: ${J(left.slice(0, 4))}`);
let g = null;
try {
  g = await openSample();
  const reach = () => g.ev(`const R = await import('/systems/reach.js'); return R.reachTarget(__main.engine)`);
  // 1. two cells below the keeper (near is 2 in the sample's layouts.hint): she is what he reaches
  await walkTo(g, 4, 7);
  let r = await reach();
  must(r && r.kind === 'person' && r.id === 'keeper-wren', `two cells below keeper-wren, reachTarget gives her (got ${J(r)})`);
  // 2. beside her, facing her: reachTarget gives her
  await walkTo(g, 4, 6); await arrow(g, 'up');
  const p = await g.ev(`return __main.engine.actors.where('tamsin')`);
  must(p && p.x === 4 && p.y === 6 && p.facing === 'up', `tamsin stands below the keeper facing her (got ${J(p)})`);
  r = await reach();
  must(r && r.kind === 'person' && r.id === 'keeper-wren' && r.x === 4 && r.y === 5, `beside her, reachTarget gives keeper-wren at 4,5 (got ${J(r)})`);
  // 3. A opens the talk box
  await g.press('Space');
  const open = await g.waitFor('!!window.__game.dialogueOpen', 4000);
  must(open, 'A beside keeper-wren opens the talk box');
  must(g.errors.length === 0, `no errors on the page (got ${J(g.errors.slice(0, 3))})`);
} catch (x) { failed++; console.log(`FAIL step-919: ${x && x.message}`); }
if (g) await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-919' : 'PASS step-919'); process.exit(failed ? 1 : 0);
