// step 873 (pages/title.js: a Controls entry on the title): node plans/v2-controls/tests/step-873.mjs
// The author, 29 Nov: on the opening menu, show what START, A and B are, so the whole game can say A, B and START.
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-873: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-873: no answer in 120 s'); process.exit(1); }, 120000);
const g = await openReal({ newGame: false });
const J = (x) => JSON.stringify(x);
try {
  const shown = () => g.ev(`return __main.engine.text.drawn().filter((t) => t.layer === 'page' && t.text).map((t) => t.text.trim())`);
  const T = await g.ev(`return __main.engine.content.texts`);
  must(T.title.controls === 'Controls' && Array.isArray(T.controls), 'set-up: texts.title.controls and texts.controls');
  const top = () => g.ev(`return __main.engine.input.top() && __main.engine.input.top().name`);
  must(await top() === 'title', `the title is up (top mode ${await top()})`);
  let s = await shown();
  const at = (w) => s.findIndex((x) => x.endsWith(w));
  must(at('New game') >= 0 && at('Controls') === at('New game') + 1 && at('Credits') === at('Controls') + 1,
    `the entries read New game, Controls, Credits (got ${J(s)})`);
  await g.press('ArrowDown'); await g.wait(200); await g.press('Space'); await g.wait(600);
  must(await top() === 'page:controls', `Controls opens the page (top mode ${await top()})`);
  s = await shown();
  for (const row of T.controls.filter((r) => r.trim()).slice(0, 8)) must(s.includes(row.trim()), `the page shows "${row.trim()}"`);
  must(!s.some((x) => x.includes('System Reference')), 'it is not the credits');
  await g.press('Escape'); await g.wait(500);
  must(await top() === 'title', `B goes back to the title (top mode ${await top()})`);
  s = await shown();
  must(s.some((x) => x.endsWith('Controls')), 'the title is drawn again');
  await g.press('ArrowDown'); await g.wait(200); await g.press('Space'); await g.wait(600);
  must(await top() === 'page:credits', `Credits still opens the credits (top mode ${await top()})`);
  must((await shown()).some((x) => x.includes('System Reference')), 'the credits rows');
  await g.press('Space'); await g.wait(500);
  must(await top() === 'title', 'A closes the credits');
  must(g.errors.length === 0, `no page errors (${g.errors.slice(0, 2).join('; ')})`);
} catch (x) { failed++; console.log(`FAIL step-873: ${x && x.stack || x}`); }
clearTimeout(dog); await g.close();
console.log(failed ? 'FAIL step-873' : 'PASS step-873'); process.exit(failed ? 1 : 0);
