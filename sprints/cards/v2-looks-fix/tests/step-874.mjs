// step 874 (systems/talk.js: a layout with no talk.game draws a no-speaker page as before): node plans/v2-looks-fix/tests/step-874.mjs
// Self-contained (29 Nov: the runner's plans/ holds this card's folder only): the real game with talk.game taken out of the layouts;
// a no-speaker page and a no-speaker choice must draw and close, without a page error, in the plain box with text at text_x.
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-874: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-874: no answer in 120 s'); process.exit(1); }, 120000);
const g = await openReal();
try {
  const L = await g.ev(`const L = __main.engine.content.layouts.talk; delete L.game; return L;`);
  must(L && !L.game, 'set-up: talk.game removed');
  await g.ev(`const e = __main.engine; window.__rec = []; const w = e.text.write.bind(e.text);
    e.text.write = (layer, x, y, t, o) => { if (layer === 'box') __rec.push({ x, t }); return w(layer, x, y, t, o); }; return 1`);
  const run = async (call) => {
    await g.ev(`__rec.length = 0; window.__r = undefined; ${call}.then((r) => { window.__r = 'ok'; }, (e) => { window.__r = 'threw ' + e; }); return 1`);
    await g.wait(900);
    const rec = await g.ev('return __rec.slice()');
    for (let i = 0; i < 6 && (await g.ev('return window.__r')) === undefined; i++) { await g.press('Space'); await g.wait(400); }
    return { rec, r: await g.ev('return window.__r') };
  };
  let o = await run(`__main.engine.talk.say(['Rowan received [an old horseshoe].'])`);
  must(o.r === 'ok', `a no-speaker page closes without throwing (got ${o.r})`);
  must(o.rec.some((x) => /horseshoe/.test(x.t)), `its words are drawn (got ${JSON.stringify(o.rec.map((x) => x.t))})`);
  o = await run(`__main.engine.talk.choose(null, ['Yes', 'Not yet'])`);
  must(o.r === 'ok', `a no-speaker choice closes without throwing (got ${o.r})`);
  must(o.rec.some((x) => /Not yet/.test(x.t)), 'its replies are drawn');
  must(g.errors.length === 0, `no page errors (${g.errors.slice(0, 2).join('; ')})`);
} catch (x) { must(false, `threw: ${x && x.stack || x}`); }
clearTimeout(dog); await g.close();
console.log(failed ? 'FAIL step-874' : 'PASS step-874'); process.exit(failed ? 1 : 0);
