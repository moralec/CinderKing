// The author (27 Nov): "Location titles do not update immediately when entering a new area". walk.enter refreshed the HUD only
// after a script; now the place's name is on the HUD as soon as the new map is up, before any talk. Real game, headless Chromium.
// Run from game-v2/: node test/review/r38-hud-on-enter.mjs
import { harness } from './_lib.mjs';
import { openReal } from './_game.mjs';
const T = harness('review-r38-hud-on-enter');
const dog = setTimeout(() => { console.log('FAIL review-r38-hud-on-enter: no answer in 90 s'); process.exit(1); }, 90000);
const g = await openReal();
try {
  for (const [to, name] of [['rowan-house#door', null], ['brindlemere#rowan', 'Brindlemere'], ['brass-kettle#door', null]]) {
    const got = await g.ev(`const e = __main.engine; await e.walk.enter('${to}', e.map.current().id);
      return {name: e.map.current().name, hud: e.text.drawn().filter((t) => t.layer === 'hud').map((t) => t.text)};`);
    T.must(got.hud.includes(got.name), `entering ${to}: the HUD names "${got.name}" at once (HUD texts ${JSON.stringify(got.hud)})`);
    if (name) T.must(got.name === name, `back in ${name}`);
  }
} catch (x) { T.must(false, 'threw: ' + (x && x.stack || x)); }
clearTimeout(dog); await g.close(); T.end();
