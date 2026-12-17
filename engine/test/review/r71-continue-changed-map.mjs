// Review 71 (engine audit B8, 13 Dec; the author, page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): Continue survives a changed
// map. (a) store.js readSave resets a map the game no longer has to the start's {map, spot, x: null, y: null}; continueGame (and
// the hook's load) passed that to walk.enter, which threw "not a place": the player was stuck after the title. Now the walk enters
// `map#spot` when the save has no cell. (b) A saved cell that is no longer walkable (the map redrawn) falls back to the start spot.
// The real game (_game.mjs): a save is written, edited in storage, then loaded with the title's Continue (main.js continueGame)
// and with the hook's load.
import { openReal } from './_game.mjs';
const g = await openReal();
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const edit = (js) => g.ev(`const e = __main.engine; __game.actions.save();
  const k = Object.keys(localStorage).find((k) => { try { return !!JSON.parse(localStorage.getItem(k)).save; } catch (x) { return false; } });
  const r = JSON.parse(localStorage.getItem(k)); ${js}; localStorage.setItem(k, JSON.stringify(r)); return k;`);
const where = () => g.ev(`const e = __main.engine; const h = e.actors.where(e.content.cast.hero.id); const m = e.map.current();
  return JSON.stringify({ map: m.id, x: h && h.x, y: h && h.y, solid: h ? e.map.solid(h.x, h.y) : null, black: e.fx.isBlack() });`);
const start = JSON.parse(await g.ev(`const e = __main.engine; const [map, spot] = e.content.game.start.at.split('#');
  return JSON.stringify({ map, spot });`));

// (a) a save on a map the game no longer has, through the title's Continue
await edit(`r.at = { map: 'r71-gone', x: 5, y: 5, facing: 'down' }`);
const c = await g.ev(`const { continueGame } = await import('/main.js');
  return await continueGame(__main.engine).then(() => 'ok', (x) => 'threw: ' + x.message);`);
await g.wait(1500);
let w = JSON.parse(await where());
must(c === 'ok', 'Continue on a dropped map does not throw (' + c + ')');
must(w.map === start.map && !w.black, 'he is at the start, the screen not black (' + JSON.stringify(w) + ')');
await g.ev(`__main.engine.input.pop(__main.engine.walk.mode); return 1;`);   // continueGame pushed a second walk

// (a') the same through the hook's load
await edit(`r.at = { map: 'r71-gone', x: 5, y: 5, facing: 'down' }`);
const l = await g.ev(`return await __game.actions.load().then((x) => 'ok:' + x, (x) => 'threw: ' + x.message);`);
must(l === 'ok:true', "the hook's load on a dropped map does not throw (" + l + ')');

// (b) a save on a cell that is now solid
const cell = JSON.parse(await g.ev(`const e = __main.engine; const m = e.map.current();
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (e.map.solid(x, y)) return JSON.stringify({ map: m.id, x, y });
  return 'null';`));
await edit(`r.at = { map: '${cell.map}', x: ${cell.x}, y: ${cell.y}, facing: 'down' }`);
const c2 = await g.ev(`return await __game.actions.load().then(() => 'ok', (x) => 'threw: ' + x.message);`);
await g.wait(1500);
w = JSON.parse(await where());
must(c2 === 'ok', 'loading a save on a solid cell does not throw (' + c2 + ')');
must(!w.solid, 'he does not stand in a wall (' + JSON.stringify(w) + ', saved at ' + JSON.stringify(cell) + ')');
must(w.map === start.map, 'he is at the start spot');
must(g.errors.length === 0, 'no page errors: ' + g.errors.join(' | '));
await g.close();
console.log(ok ? 'PASS r71-continue-changed-map' : 'FAIL r71-continue-changed-map');
process.exit(ok ? 0 : 1);
