// pages/worldmap.js — the map on X, in two zooms (design map-screen, approved 8 Dec 2026).
// Copies The Legend of Zelda: A Link to the Past's map screen (the game holds still; one press shows where you are, the world is a
// painting with your mark blinking) and Solarus's pause-menu map (pause_submenu map: a world picture, the hero's place from the map's
// place in the world). Draws only through the engine object it receives.
import { group, label } from './parts.js';
import { loadMap } from '../core/content.js';

/** The scales the area page may shrink a map by, largest first: the largest that fits the map box is used. */
const SCALES = [2, 1.5, 1, 0.5, 0.25, 0.125];

/**
 * openWorldMap(engine) — the map page. The first view is the area Rowan is in (its outdoor map shrunk to fit, his place blinking, the
 * neighbours' names at its roads; in a room, the area's map with the mark at the room's door, or the room itself when world.json says
 * "self"); a map in no area opens on the world. `map` (the X button) steps area -> world -> closed; B closes; A does nothing.
 * Pushing mode 'page:worldmap' (its view(): {view, cursor}); resolves when closed.
 */
export async function openWorldMap(engine) {
  const C = engine.content, W = C.world, L = C.layouts.worldmap, S = engine.config.SCREEN, T = engine.config.TILE;
  const hex = (h) => parseInt(String(h).slice(1), 16);
  const width = (s) => engine.text.width(s);
  const at = engine.state.at, here = at.map;
  const startMap = C.game.start.at.split('#')[0];
  const visited = new Set([...(Array.isArray(engine.state.visited) ? engine.state.visited : []), startMap]);
  const [GW, GH] = W.grid, [CW, CH] = W.cell;

  // the areas by id, and by cell; where a map belongs
  const areas = Object.entries(W.areas).map(([id, a]) => ({ id, ...a }));
  const byCell = new Map(areas.map((a) => [a.at.join(','), a]));
  const areaOf = (m) => areas.find((a) => a.map === m || (a.rooms && m in a.rooms)) || null;
  const mine = areaOf(here);
  const seen = (a) => a.map !== undefined && visited.has(a.map) || Object.keys(a.rooms || {}).some((m) => visited.has(m));

  let view = null, open = true, switching = false;
  let cursor = (mine || areaOf(startMap) || areas.find((a) => a.at[0] === 0 && a.at[1] === 0)).at.slice();
  let page = group(), keys = [], blinker = null, nameLabel = null, cursorRects = null;

  const rect = (x, y, w, h, ink, alpha = 1) => page.add(engine.draw.rect('page', x, y, w, h, hex(ink), alpha));
  const write = (x, y, text, ink, opts = {}) => page.add(label(engine, [x, y], text, { ink, ...opts }));
  const centred = (cx, y, text, ink) => write(Math.round(cx - width(text) / 2), y, text, ink);
  const frame = (x, y, w, h, ink) => [rect(x, y, w, 1, ink), rect(x, y + h - 1, w, 1, ink), rect(x, y, 1, h, ink), rect(x + w - 1, y, 1, h, ink)];
  // engine audit E5: `keep` pictures (the world's) stay loaded after the page closes, the others are freed with it
  const load = async (key, url, sheet, keep = false) => {
    if (keep && engine.screen.has(key)) return;
    if (sheet) await engine.screen.loadSheet(key, url, CW, CH); else await engine.screen.loadImage(key, url);
    if (!keep && !keys.includes(key)) keys.push(key);
  };

  // a mark that blinks every L.area.blink seconds while its view is up (a later view stops it)
  function blink(handles) {
    const mine = blinker = {};
    let on = true;
    (async () => {
      while (open && blinker === mine) {
        await engine.clock.after(L.area.blink * 1000);
        if (!open || blinker !== mine) return;
        on = !on;
        for (const h of handles) h.show(on);
      }
    })();
  }

  function clear() {
    blinker = null; nameLabel = null; cursorRects = null;
    page.destroy(); page = group();
    rect(0, 0, S.W, S.H, L.veil);
  }

  // ---- the area page ----
  async function showArea() {
    const A = L.area;
    const self = mine.rooms && mine.rooms[here] === 'self';
    const shown = self || here === mine.map ? here : mine.map;
    const map = await loadMap(C, shown, (p) => engine.screen.getJson(p));
    // engine audit E5: the map Rowan walks is already loaded by the walk (systems/map.js 'map:<id>'): drawn from there, not loaded
    // and uploaded again (about 1.4 MB for Brindlemere) and never freed here
    const walks = shown === here && engine.screen.has('map:' + shown);
    const groundKey = walks ? 'map:' + shown : 'worldmap:' + shown;
    const overKey = walks ? 'map:' + shown + ':over' : 'worldmap-over:' + shown;
    if (!walks) {
      await load(groundKey, map.ground);
      if (map.over) await load(overKey, map.over);
    }
    if (!open) return;
    clear();
    view = 'area';
    const [bx, by, bw, bh] = A.box, pw = map.w * T, ph = map.h * T;
    const k = SCALES.find((s) => pw * s <= bw && ph * s <= bh) || SCALES[SCALES.length - 1];
    const mw = Math.round(pw * k), mh = Math.round(ph * k);
    const x0 = bx + Math.round((bw - mw) / 2), y0 = by + Math.round((bh - mh) / 2);
    page.add(engine.draw.image('page', groundKey, x0, y0, { scale: k }));
    if (map.over && engine.screen.has(overKey)) page.add(engine.draw.image('page', overKey, x0, y0, { scale: k }));
    centred(L.title[0], L.title[1], self ? map.name : mine.name, L.title_ink);
    // the mark: Rowan's cell on his own map, else the room's door (or spot) on the area's map, its own cell
    let cell = { x: at.x, y: at.y };
    if (shown !== here) cell = map.doors[mine.rooms[here]] || map.spots[mine.rooms[here]];
    if (cell && Number.isInteger(cell.x) && Number.isInteger(cell.y)) {
      const m = A.mark, cx = x0 + Math.round((cell.x * T + T / 2) * k), cy = y0 + Math.round((cell.y * T + T / 2) * k);
      blink([rect(cx - Math.floor(m / 2), cy - Math.floor(m / 2), m, m, A.mark_ink)]);
    }
    // the roads: each side an exit touches, once, named after the grid's neighbour on that side (none at the grid's edge);
    // layouts.worldmap.area.roads false: none (play notes 8 Dec: the names take too much space)
    if (shown === mine.map && A.roads !== false) {
      const sides = new Map();
      for (const ex of Object.values(map.exits || {})) {
        const cs = ex.cells || [];
        if (!cs.length) continue;
        const side = cs.some((c) => c.x === 0) ? 'west' : cs.some((c) => c.x === map.w - 1) ? 'east'
          : cs.some((c) => c.y === 0) ? 'north' : cs.some((c) => c.y === map.h - 1) ? 'south' : null;
        if (side && !sides.has(side)) sides.set(side, cs[Math.floor(cs.length / 2)]);
      }
      const STEP = { west: [-1, 0], east: [1, 0], north: [0, -1], south: [0, 1] };
      for (const [side, c] of sides) {
        const n = byCell.get([mine.at[0] + STEP[side][0], mine.at[1] + STEP[side][1]].join(','));
        if (!n) continue;
        const tw = width(n.name), cx = x0 + Math.round((c.x * T + T / 2) * k), cy = y0 + Math.round((c.y * T + T / 2) * k);
        let x = side === 'west' ? x0 + 2 : side === 'east' ? x0 + mw - 2 - tw : cx - Math.round(tw / 2);
        let y = side === 'north' ? y0 + 2 : side === 'south' ? y0 + mh - 10 : cy - 4;
        x = Math.max(2, Math.min(S.W - 2 - tw, x)); y = Math.max(2, Math.min(S.H - 10, y));
        rect(x - 2, y - 1, tw + 4, 10, A.edge_back, 0.75);
        write(x, y, n.name, A.edge_ink);
      }
    }
  }

  // ---- the world page ----
  async function showWorld() {
    const Wd = L.world;
    await Promise.all([load('worldmap:grey', W.grey, false, true), load('worldmap:colour', W.picture, true, true)]);
    if (!open) return;
    clear();
    view = 'world';
    const [wx, wy] = Wd.at;
    centred(L.title[0], L.title[1], W.name, L.title_ink);
    page.add(engine.draw.image('page', 'worldmap:grey', wx, wy));
    for (const a of areas) if (seen(a)) page.add(engine.draw.sprite('page', 'worldmap:colour', a.at[1] * GW + a.at[0], wx + a.at[0] * CW, wy + a.at[1] * CH));
    // the frame on Rowan's area (on a map in no area, the start's area), and his mark only when he is in one
    const home = mine || areaOf(startMap);
    if (home) {
      const x = wx + home.at[0] * CW, y = wy + home.at[1] * CH, m = L.area.mark;
      frame(x, y, CW, CH, Wd.frame_ink);
      if (mine) blink([rect(x + Math.floor(CW / 2) - Math.floor(m / 2), y + Math.floor(CH / 2) - Math.floor(m / 2), m, m, L.area.mark_ink)]);
    }
    drawCursor();
  }

  function drawCursor() {
    const Wd = L.world, [wx, wy] = Wd.at;
    if (cursorRects) for (const h of cursorRects) h.destroy();
    if (nameLabel) nameLabel.destroy();
    cursorRects = frame(wx + cursor[0] * CW + 1, wy + cursor[1] * CH + 1, CW - 2, CH - 2, Wd.cursor_ink);
    const a = byCell.get(cursor.join(','));
    const name = a ? a.name : '';
    nameLabel = write(Math.round(Wd.name[0] - width(name) / 2), Wd.name[1], name, Wd.name_ink);
  }

  async function step(to) {
    switching = true;
    try { if (to === 'world') await showWorld(); else await showArea(); } finally { switching = false; }
  }

  function close() {
    if (!open) return;
    open = false; blinker = null;
    page.destroy();
    for (const k of keys) engine.screen.free(k);
    engine.input.pop(mode);
    if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) engine.hud.show(true);
    resolveClosed();
  }

  const mode = {
    name: 'page:worldmap',
    view: () => ({ view, cursor: view === 'world' ? cursor.slice() : null }),
    press(action) {
      if (!open) return;
      // engine audit E5: B closes even while a view loads (the load sees `open` false and draws nothing)
      if (action === 'b') { close(); return; }
      if (switching) return;
      if (action === 'map') {
        if (view === 'area') step('world').catch((e) => console.warn('the map: the world did not load: ' + (e && e.message)));
        else close();
        return;
      }
      if (view !== 'world') return;
      const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[action];
      if (!d) return;
      const nx = Math.max(0, Math.min(GW - 1, cursor[0] + d[0])), ny = Math.max(0, Math.min(GH - 1, cursor[1] + d[1]));
      if (nx === cursor[0] && ny === cursor[1]) return;
      cursor = [nx, ny];
      drawCursor();
    },
  };

  let resolveClosed;
  const closed = new Promise((resolve) => { resolveClosed = resolve; });
  if (engine.hud) engine.hud.show(false);
  engine.input.push(mode);
  // engine audit E5: a first view that fails closes the page (its mode was left on top with nothing drawn)
  try { await step(mine ? 'area' : 'world'); } catch (e) { console.warn('the map did not open: ' + (e && e.message)); close(); }
  return closed;
}
