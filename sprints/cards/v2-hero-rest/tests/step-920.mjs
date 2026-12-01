// step 920 (systems/hint.js, systems/gains.js: the hero by the cast's id): node plans/v2-hero-rest/tests/step-920.mjs (build folder)
// Engine rework, Phase 1.1, row 1.1.3 (docs/designs/engine-rework/design.md; approved 30 Nov): CinderKing's names leave the engine.
// The yellow arrow (hint) and the gain pop-ups (gains) find the hero by content.cast.hero.id, never 'rowan'. On the sample game
// (test/sample-game/: hero `tamsin`, the chest `sample-chest` at sample-yard 12,3), from New game: the arrow is drawn over the chest in
// front of him, and a gain pop-up is drawn at his cell.
import { openSample, rowanIn } from './_sample.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-920: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-920: no answer in 120 s'); process.exit(1); }, 120000);
const J = (x) => JSON.stringify(x);
for (const f of ['systems/hint.js', 'systems/gains.js']) { const left = rowanIn(f); must(left.length === 0, `${f} still names rowan outside its comments: ${J(left.slice(0, 3))}`); }
let g = null;
try {
  g = await openSample();
  await g.ev(`const e = __main.engine; e.walk.encounters(false); await e.walk.enter({map: 'sample-yard', x: 12, y: 4, facing: 'up'}, null); return 1`);
  await g.waitFor('window.__game.idle && window.__game.mode === "walk"', 4000); await g.wait(500);
  const p = await g.ev(`return __main.engine.actors.where('tamsin')`);
  must(p && p.x === 12 && p.y === 4 && p.facing === 'up', `set-up: tamsin below the chest, facing it (got ${J(p)})`);
  // 1. the arrow: its first dark row (layouts.hint rows[0]) over the chest's cell, at the thing's height (thing_dy above the cell's top)
  const a = await g.ev(`const e = __main.engine, L = e.content.layouts.hint, T = e.config.TILE;
    const r = e.draw.drawn().filter((x) => x.layer === L.layer && x.kind === 'rect' && x.h === 1 && x.w === L.rows[0][1]);
    const s = e.map.toScreen(12 * T + T / 2, 3 * T + L.thing_dy);
    return {rects: r.map((x) => [x.x, x.y]), want: [s.x + L.rows[0][0], s.y], bob: L.bob}`);
  must(a.rects.length === 1, `one arrow is drawn (got ${a.rects.length} first rows: ${J(a.rects)})`);
  if (a.rects.length === 1) must(a.rects[0][0] === a.want[0] && Math.abs(a.rects[0][1] - a.want[1]) <= a.bob,
    `the arrow is over the chest in front of him (first row at ${J(a.want)}, give or take the bob; got ${J(a.rects[0])})`);
  // 2. a gain pop-up at his cell: "+5 XP" beside the top middle of his cell (layouts.gains.xp dx, dy), once it has slid in
  const L = await g.ev(`return __main.engine.content.layouts.gains`);
  await g.ev(`__main.engine.gains.show([{kind: 'xp', n: 5}]); return 1`);
  await g.wait(L.slide + 150);
  const t = await g.ev(`const e = __main.engine, T = e.config.TILE, L = e.content.layouts.gains;
    const at = e.map.toScreen(12 * T + T / 2, 4 * T); const t = e.text.drawn().find((x) => x.layer === L.layer && x.text === '+5 XP');
    return {t: t ? {x: t.x, y: t.y, w: t.w} : null, at, P: L.xp}`);
  must(t.t, 'the pop-up "+5 XP" is drawn');
  if (t.t) {
    must(Math.abs(t.t.y - (t.at.y + t.P.dy)) <= 2, `at his cell's height: y ${t.at.y + t.P.dy} (his cell's top ${t.at.y} + dy ${t.P.dy}), got ${t.t.y}`);
    const left = t.t.x, right = t.t.x + t.t.w, want = t.at.x + t.P.dx;
    must(Math.abs((t.P.right ? right : left) - want) <= 2, `beside his cell: x ${want} (his cell's middle ${t.at.x} + dx ${t.P.dx}), got ${t.P.right ? right : left}`);
  }
  must(g.errors.length === 0, `no errors on the page (got ${J(g.errors.slice(0, 3))})`);
} catch (x) { failed++; console.log(`FAIL step-920: ${x && x.message}`); }
if (g) await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-920' : 'PASS step-920'); process.exit(failed ? 1 : 0);
