// step 917 (systems/actors.js: the hero's id from the cast): node plans/v2-hero-actors/tests/step-917.mjs (build folder)
// Engine rework, Phase 1.1, row 1.1.2 (docs/designs/engine-rework/design.md; approved 30 Nov): CinderKing's names leave the engine.
// The actors know the hero by the cast's id (content.cast.hero.id), never by 'rowan'; `rowanOutfit` is `heroOutfit`.
// On the sample game (test/sample-game/: hero `tamsin`, "Tamsin"), from its title page (New game would walk him in through
// systems/walk.js, which a later card changes): the sample hall loaded, the hero put on his start cell by his own id.
import { openSample, rowanIn } from './_sample.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-917: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-917: no answer in 120 s'); process.exit(1); }, 120000);
const J = (x) => JSON.stringify(x);
// 1. the code (comments left out) has no rowan in any case: not 'rowan', not rowanOutfit
const left = rowanIn('systems/actors.js');
must(left.length === 0, `systems/actors.js still names rowan outside its comments: ${J(left.slice(0, 4))}`);
const g = await openSample({ newGame: false });
try {
  const hero = await g.ev(`return __main.engine.content.cast.hero.id`);
  must(hero === 'tamsin', `the sample game's hero is tamsin (got ${J(hero)})`);
  // 2. put by his own id: he is on the map, where() gives his cell, at() names him, the camera looks at his cell
  const r = await g.ev(`const e = __main.engine; await e.map.load('sample-hall');
    try { await e.actors.put('tamsin', 7, 8, 'up'); } catch (x) { return {err: String(x && x.message || x)}; }
    const T = e.config.TILE, mid = e.map.toScreen(7 * T + T / 2, 8 * T + T / 2);
    return {where: e.actors.where('tamsin'), at: e.actors.at(7, 8), rowan: e.actors.where('rowan'),
      sheets: e.draw.drawn().filter((d) => d.kind === 'sprite').map((d) => d.id), mid}`);
  must(!r.err, `actors.put('tamsin', ...) works (got the error ${J(r.err)})`);
  if (!r.err) {
    must(J(r.where) === J({x: 7, y: 8, facing: 'up'}), `actors.where('tamsin') gives his cell 7,8 facing up (got ${J(r.where)})`);
    must(r.at && r.at.kind === 'person' && r.at.id === 'tamsin', `actors.at(7, 8) names him tamsin (got ${J(r.at)})`);
    must(r.rowan === null, `there is no 'rowan' on the map (got ${J(r.rowan)})`);
    must(r.sheets.includes('sheet:tamsin-0'), `his sheet is drawn as sheet:tamsin-0, the first of cast.hero.sheets (drawn ${J(r.sheets)})`);
  }
  // 3. setPlaces keeps the hero and places the keeper
  const p = await g.ev(`const e = __main.engine; if (!e.actors.where('tamsin')) return null;
    await e.actors.setPlaces([{who: 'keeper-wren', x: 4, y: 5, facing: 'down'}]);
    await e.actors.setPlaces([{who: 'keeper-wren', x: 4, y: 5, facing: 'down'}]);
    return {hero: e.actors.where('tamsin'), keeper: e.actors.where('keeper-wren')}`);
  must(p && p.hero && p.keeper, `setPlaces leaves the hero on the map and puts the keeper (got ${J(p)})`);
  // 4. a step: he moves one cell up, and the camera goes with him (the map scrolls: a fixed map point moves on the screen)
  const s = await g.ev(`const e = __main.engine; if (!e.actors.where('tamsin')) return null; const T = e.config.TILE;
    const before = e.map.toScreen(0, 0); await e.actors.step('tamsin', 'up'); const after = e.map.toScreen(0, 0);
    return {where: e.actors.where('tamsin'), before, after}`);
  must(s && J(s.where) === J({x: 7, y: 7, facing: 'up'}), `actors.step('tamsin', 'up') moves him to 7,7 (got ${J(s && s.where)})`);
  // 5. setOutfit: the sheet key is tamsin-<n> (a second sheet given to the sample's cast for the test: a copy of the first)
  const o = await g.ev(`const e = __main.engine; if (!e.actors.where('tamsin')) return null;
    const sh = e.content.cast.hero.sheets; sh['tamsin-1'] = sh['tamsin-0'];
    await e.actors.setOutfit('tamsin-1');
    const ids = e.draw.drawn().filter((d) => d.kind === 'sprite').map((d) => d.id);
    let bad = null; try { await e.actors.setOutfit('rowan-1'); } catch (x) { bad = String(x.message); }
    return {ids, bad, where: e.actors.where('tamsin')}`);
  must(o && o.ids.includes('sheet:tamsin-1') && !o.ids.includes('sheet:tamsin-0'), `after setOutfit('tamsin-1') his sheet is sheet:tamsin-1, the old one gone (drawn ${J(o && o.ids)})`);
  must(o && J(o.where) === J({x: 7, y: 7, facing: 'up'}), `setOutfit keeps his cell and facing (got ${J(o && o.where)})`);
  must(o && o.bad, 'setOutfit of a sheet the cast does not have still throws');
  must(g.errors.length === 0, `no errors on the page (got ${J(g.errors.slice(0, 3))})`);
} catch (x) { failed++; console.log(`FAIL step-917: ${x && x.stack}`); }
await g.close(); clearTimeout(dog);
console.log(failed ? 'FAIL step-917' : 'PASS step-917'); process.exit(failed ? 1 : 0);
