// step 922 (pages/gear.js: the hero at layouts.gear.hero): node plans/v2-hero-rest/tests/step-922.mjs (build folder)
// Engine rework, Phase 1.1, row 1.1.3 (docs/designs/engine-rework/design.md; approved 30 Nov): CinderKing's names leave the engine.
// The Gear page draws the hero at layouts.gear.hero, scaled by layouts.gear.hero_scale (they were `rowan` and `rowan_scale`; Claude
// takes the old keys out of the data after this card, row 1.1.4). On the sample game (test/sample-game/: hero `tamsin`), from New
// game: the page opened, his sheet tamsin-0 is drawn at gear.hero. For the test, gear.hero is moved off the old gear.rowan.
import { openSample, rowanIn } from './_sample.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-922: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-922: no answer in 120 s'); process.exit(1); }, 120000);
const J = (x) => JSON.stringify(x);
{ const left = rowanIn('pages/gear.js'); must(left.length === 0, `pages/gear.js still names rowan outside its comments: ${J(left.slice(0, 3))}`); }
let g = null;
try {
  g = await openSample();
  const HERO = [40, 50];
  // the hero's place apart from the old one, and a scale of 2: if the page still read gear.rowan the sheet would be at [34, 44]
  await g.ev(`const L = __main.engine.content.layouts.gear; L.rowan = [34, 44]; L.rowan_scale = 1; L.hero = ${J(HERO)}; L.hero_scale = 2; return 1`);
  await g.ev(`window.__GR = 'open'; import('/pages/gear.js').then((m) => m.openGear(__main.engine)).then(() => { window.__GR = 'closed'; }, (x) => { window.__GR = 'threw ' + x.message; }); return 1`);
  await g.wait(1200);
  const top = await g.ev(`const t = __main.engine.input.top(); return t && t.name`);
  must(top === 'page:gear', `the Gear page is the top mode (got ${J(top)}, ${await g.ev('return window.__GR')})`);
  const sp = await g.ev(`return __main.engine.draw.drawn().filter((d) => d.kind === 'sprite' && d.layer === 'page').map((d) => ({id: d.id, x: d.x, y: d.y, w: d.w}))`);
  const man = sp.filter((d) => /tamsin-0\.png$/.test(d.id));
  must(man.length === 1, `one sheet of his is drawn on the page (got ${J(sp)})`);
  if (man.length === 1) {
    must(man[0].x === HERO[0] && man[0].y === HERO[1], `his sheet is drawn at layouts.gear.hero ${J(HERO)} (got ${J([man[0].x, man[0].y])})`);
    const fw = await g.ev('return __main.engine.content.cast.frame.w');
    must(man[0].w === fw * 2, `at layouts.gear.hero_scale 2: ${fw * 2} px wide (got ${man[0].w})`);
  }
  must(g.errors.length === 0, `no errors on the page (got ${J(g.errors.slice(0, 3))})`);
} catch (x) { failed++; console.log(`FAIL step-922: ${x && x.message}`); }
if (g) await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-922' : 'PASS step-922'); process.exit(failed ? 1 : 0);
