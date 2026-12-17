// Review 89 (engine audit E5, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): the map on X uses what is loaded.
// pages/worldmap.js loaded the area's map pictures as 'worldmap:<id>' though the walk already holds them as 'map:<id>' (about
// 1.4 MB decoded and uploaded again on each X outdoors) and freed them on close; the world's pictures were loaded and freed on every
// open; keys were ignored while it loaded (B too); a first view that failed to load left the page's mode pushed with nothing drawn.
// The real game, from New game in Brindlemere. Run from the build folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r89-worldmap-loaded');
const g = await openReal();
try {
  // count the pictures asked for and freed
  await g.ev(`const s = __main.engine.screen; window.__r89 = {loads: [], frees: []};
    const li = s.loadImage.bind(s), ls = s.loadSheet.bind(s), fr = s.free.bind(s);
    s.loadImage = (k, u) => { __r89.loads.push(k); return li(k, u); }; s.loadSheet = (k, u, w, h) => { __r89.loads.push(k); return ls(k, u, w, h); };
    s.free = (k) => { __r89.frees.push(k); return fr(k); }; return true;`);
  const top = () => g.ev(`return __main.engine.input.top().name;`);
  const press = (a) => g.ev(`__main.engine.input.press('${a}'); return true;`);
  const view = () => g.ev(`const t = __main.engine.input.top(); return t.view ? t.view().view : null;`);
  // first open: the area, then the world, then closed
  await press('map'); await g.waitFor(`__main.engine.input.top().name === 'page:worldmap' && __main.engine.input.top().view().view === 'area'`, 8000);
  await press('map'); await g.waitFor(`__main.engine.input.top().view && __main.engine.input.top().view().view === 'world'`, 8000);
  await press('map'); await g.waitFor(`__main.engine.input.top().name === 'walk'`, 5000);
  let r = await g.ev(`return __r89;`);
  T.must(!r.loads.some((k) => /^worldmap:(?!grey|colour)/.test(k) || /^worldmap-over:/.test(k)), `the area page draws the walk's own map pictures, none loaded again (${JSON.stringify(r.loads)})`);
  T.must(!r.frees.some((k) => /^map:/.test(k)), `closing frees none of the walk's pictures (${JSON.stringify(r.frees)})`);
  // second open: nothing loaded at all
  await g.ev(`__r89.loads = []; __r89.frees = []; return true;`);
  await press('map'); await g.waitFor(`__main.engine.input.top().name === 'page:worldmap' && __main.engine.input.top().view().view === 'area'`, 8000);
  await press('map'); await g.waitFor(`__main.engine.input.top().view && __main.engine.input.top().view().view === 'world'`, 8000);
  await press('b'); await g.waitFor(`__main.engine.input.top().name === 'walk'`, 5000);
  r = await g.ev(`return __r89;`);
  T.must(!r.loads.some((k) => /^(worldmap|map)/.test(k)), `the second open loads no map picture (${JSON.stringify(r.loads)})`);
  // B while the world loads closes it
  await g.ev(`const s = __main.engine.screen; window.__hold = []; const li = s.loadImage; s.loadImage = (k, u) => new Promise((res) => __hold.push(() => li(k, u).then(res)));
    const ls = s.loadSheet; s.loadSheet = (k, u, w, h) => new Promise((res) => __hold.push(() => ls(k, u, w, h).then(res)));
    s.free('worldmap:grey'); s.free('worldmap:colour'); return true;`);
  await press('map'); await g.waitFor(`__main.engine.input.top().name === 'page:worldmap'`, 8000);
  await press('map'); await g.wait(200);
  await press('b'); await g.wait(200);
  T.must(await top() === 'walk', `B while the world's pictures load closes the map (top ${await top()})`);
  await g.ev(`while (__hold.length) __hold.shift()(); return true;`); await g.wait(500);
  T.must(await top() === 'walk', 'and nothing comes back when they arrive');
  // a first view that fails to load: the page closes, the walk answers
  await g.ev(`const s = __main.engine.screen; s.getJson0 = s.getJson; s.getJson = (p) => (/maps\\//.test(p) ? Promise.reject(new Error('404 ' + p)) : s.getJson0(p));
    s.loadImage = () => Promise.reject(new Error('404')); s.loadSheet = () => Promise.reject(new Error('404')); s.free('worldmap:grey'); s.free('worldmap:colour'); return true;`);
  await g.ev(`__main.engine.content.maps = {}; return true;`).catch(() => {});
  await press('map'); await g.wait(800);
  T.must(await top() === 'walk', `a map page whose first view fails closes itself (top ${await top()})`);
} finally { await g.close(); }
T.end();
