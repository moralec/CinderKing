// Review 90 (engine audit F1, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): the Catacombs' darkness is kept, not
// rebuilt. systems/walk.js sets the light overlay on every refresh (after every talk, look and chest), and gfx/fx.js overlay() threw
// the light map away and baked it again each time (960x624 with its lights: 20-24 ms on this PC, more on the handheld; the storm's
// rain restarted). The same overlay on the same map is now kept; another map, or none in between, builds it again. The real game.
// Run from the build folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r90-darkness-kept');
const g = await openReal();
try {
  await g.ev(`const d = __main.engine.draw; window.__r90 = {built: 0, rects: 0};
    for (const k of ['lightfield', 'lightmap']) { const f = d[k].bind(d); d[k] = (...a) => { __r90.built++; return f(...a); }; }
    const r = d.rect.bind(d); d.rect = (layer, ...a) => { if (layer === 'light') __r90.rects++; return r(layer, ...a); };
    return true;`);
  const set = (id) => g.ev(`__main.engine.fx.overlay(${id === null ? 'null' : `__main.engine.content.overlays['${id}']`}); await new Promise((r) => setTimeout(r, 50)); return __r90;`);
  const reset = () => g.ev(`__r90.built = 0; __r90.rects = 0; return true;`);
  // the crypt's moving light (its map's own torches and Rowan's lamp)
  await set(null); await reset();
  let r = await set('crypt');
  T.must(r.built === 1, `the crypt's light is built once (${r.built})`);
  r = await set('crypt');
  T.must(r.built === 1, `the same overlay on the same map again: kept, not built again (built ${r.built})`);
  // another map: built again
  await g.ev(`const fx = __main.engine.fx; window.__r90map = 'other'; const m = __main.engine.map; const cur = m.current.bind(m); m.current = () => { const c = cur(); return c && window.__r90map ? {...c, id: window.__r90map} : c; }; return true;`);
  r = await set('crypt');
  T.must(r.built === 2, `the same overlay on another map is built again (built ${r.built})`);
  await g.ev(`window.__r90map = null; return true;`);
  // the still light of a room at night
  await set(null); await reset();
  r = await set('night-room'); const once = r.built;
  T.must(once === 1, `a room's still light is built once (${once})`);
  r = await set('night-room');
  T.must(r.built === 1, `and kept when set again (built ${r.built})`);
  // the storm's rain is kept, not restarted
  await set(null); await reset();
  r = await set('storm'); const drops = r.rects;
  T.must(drops > 0, `the storm draws its rain (${drops} drops)`);
  r = await set('storm');
  T.must(r.rects === drops, `the same storm again keeps its rain (${r.rects} drawn in all)`);
  // none in between: built again
  await set(null); r = await set('storm');
  T.must(r.rects === 2 * drops, `after no light, the storm is set up again (${r.rects})`);
  T.must(g.errors.length === 0, `no page errors (${g.errors.slice(0, 2).join(' | ')})`);
} finally { await g.close(); }
T.end();
