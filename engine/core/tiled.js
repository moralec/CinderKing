/** core/tiled.js – read a Tiled map file into the engine's map object. */

import { parse as parseCond } from './cond.js';

/**
 * Parse a Tiled JSON map into a GameMap.
 * @param {object} tmj – parsed .tmj JSON.
 * @returns {{id:string,name:string,w:number,h:number,tile:number,ground:string,over:string|null,walk:Uint8Array,doors:object,exits:object,blocks:object,zones:object,spots:object,counters:Array<{x:number,y:number}>}}
 * A door, an exit or a block also gets `until` (a list of conditions) and `shut` (a line id), and an exit `to` (a place "map#name"),
 * each only when the map gives it, so a map without them parses as before. Step 936, design door-conditions D1: the way is open while
 * every condition of `until` holds.
 */
export function parseMap(tmj) {
  // Every error names the map (card 520), so a broken export is found without opening the file.
  const props = Object.fromEntries(
    ((tmj && tmj.properties) || []).map((p) => [p.name, p.value])
  );
  const id = props.id;
  const fail = (what) => { throw new Error(`map "${id ?? '?'}": ${what}`); };
  if (!tmj || tmj.type !== 'map') fail(`not a map (type "${tmj && tmj.type}")`);
  if (id === undefined) fail('no id property');
  const name = props.name ?? id;

  const w = tmj.width;
  const h = tmj.height;
  const tile = tmj.tilewidth;

  // -- image layers: ground / over ----------------------------------------
  const groundLayer = tmj.layers.find(
    (l) => l.type === 'imagelayer' && l.name === 'ground'
  );
  if (!groundLayer) fail('no ground layer');
  const overLayer = tmj.layers.find(
    (l) => l.type === 'imagelayer' && l.name === 'over'
  );

  // -- tile layer: walk ---------------------------------------------------
  const walkLayer = tmj.layers.find(
    (l) => l.type === 'tilelayer' && l.name === 'walk'
  );
  if (!walkLayer) fail('no walk layer');
  const walkData = walkLayer.data;
  if (!Array.isArray(walkData) || walkData.length !== w * h)
    fail(`walk layer has ${walkData && walkData.length} cells, not ${w} x ${h}`);
  walkData.forEach((v, i) => {
    if (v !== 1 && v !== 2 && v !== 3 && v !== 4) fail(`walk layer holds ${JSON.stringify(v)} at cell ${i % w},${Math.floor(i / w)}, not 1 to 4`);
  });
  const walk = new Uint8Array(walkData);

  // -- object groups ------------------------------------------------------
  const objectGroups = tmj.layers.filter((l) => l.type === 'objectgroup');
  const doors = {};
  const exits = {};
  const blocks = {};
  const zones = {};
  const spots = {};
  const counters = []; // solid cells a person is talked to across (A2 amendment, 27 Nov)

  // A way's own condition and line (step 936, design door-conditions D1, after Solarus's door `opening_condition` and
  // `cannot_open_dialog`): `until` is open while true, conditions joined by commas must all hold; `shut` names a line of
  // data/texts.json `shut`. Each condition is checked here, so a misspelt one stops the load naming the map and the object.
  const way = (type, name, p) => {
    const out = {};
    if (p.until !== undefined) {
      const until = String(p.until).split(',').map((c) => c.trim()).filter((c) => c !== '');
      if (until.length === 0) fail(`${type} "${name}" has an empty until`);
      for (const c of until) {
        try { parseCond(c); } catch (e) { fail(`${type} "${name}" has until "${p.until}": unknown condition "${c}"`); }
      }
      out.until = until;
    }
    if (p.shut !== undefined) {
      if (typeof p.shut !== 'string' || p.shut.trim() === '') fail(`${type} "${name}" has shut ${JSON.stringify(p.shut)}, not a line id`);
      out.shut = p.shut.trim();
    }
    return out;
  };
  const propsOf = (obj) => Object.fromEntries((obj.properties || []).map((q) => [q.name, q.value]));

  for (const og of objectGroups) {
    for (const obj of og.objects) {
      const type = obj.type;
      const name = obj.name;

      // duplicate check (zones can have multiple entries)
      if (
        (type === 'door' && doors[name]) ||
        (type === 'exit' && exits[name]) ||
        (type === 'block' && blocks[name]) ||
        (type === 'spot' && spots[name])
      ) {
        fail(`two ${type}s called "${name}"`);
      }

      // pixel -> cell
      const cx = Math.floor(obj.x / tile);
      const cy = Math.floor(obj.y / tile);

      switch (type) {
        case 'door': {
          const p = Object.fromEntries(
            (obj.properties || []).map((p) => [p.name, p.value])
          );
          if (p.out === undefined) fail(`door "${name}" has no out property`);
          // "43,33": two whole numbers; anything else would give NaN cells and a door into nowhere
          const m = /^\s*(\d+)\s*,\s*(\d+)\s*$/.exec(String(p.out));
          if (!m) fail(`door "${name}" has out "${p.out}", not "x,y"`);
          const outX = Number(m[1]), outY = Number(m[2]);
          const dir = p.dir !== undefined ? p.dir : null;
          if (dir !== null && !DIRS.includes(dir)) fail(`door "${name}" has dir "${dir}", not up, down, left or right`);
          const to = p.to ?? null;
          doors[name] = { x: cx, y: cy, out: { x: outX, y: outY }, to, dir, ...way(type, name, p) };
          break;
        }
        case 'exit': {
          const cells = rectCells(cx, cy, obj.width, obj.height, tile);
          const p = propsOf(obj);
          exits[name] = { cells, ...(p.to !== undefined ? { to: p.to } : {}), ...way(type, name, p) };
          break;
        }
        case 'block': {
          const cells = rectCells(cx, cy, obj.width, obj.height, tile);
          blocks[name] = { cells, ...way(type, name, propsOf(obj)) };
          break;
        }
        case 'zone': {
          const x0 = cx;
          const y0 = cy;
          const x1 = Math.floor((obj.x + obj.width) / tile) - 1;
          const y1 = Math.floor((obj.y + obj.height) / tile) - 1;
          if (!zones[name]) zones[name] = [];
          zones[name].push({ x0, y0, x1, y1 });
          break;
        }
        case 'spot': {
          spots[name] = { x: cx, y: cy };
          break;
        }
        case 'counter': {
          // several objects may share a name, like zones; the walk layer keeps the cells solid
          counters.push(...rectCells(cx, cy, obj.width, obj.height, tile));
          break;
        }
        default:
          fail(`object "${name}" has unknown type "${type}"`);
      }
    }
  }

  return {
    id,
    name,
    w,
    h,
    tile,
    ground: groundLayer.image,
    over: overLayer ? overLayer.image : null,
    walk,
    doors,
    exits,
    blocks,
    zones,
    spots,
    counters,
  };
}

const KIND = { 1: 'walk', 2: 'solid', 3: 'water', 4: 'door' };
const DIRS = ['up', 'down', 'left', 'right'];

/** Cell kind from walk value; outside the map is 'solid'. */
export function kindAt(map, x, y) {
  if (x < 0 || y < 0 || x >= map.w || y >= map.h) return 'solid';
  return KIND[map.walk[y * map.w + x]];
}

// Each map's doors, exits and counters by cell, built once per map object (engine audit F4, 14 Dec: a walk of every door and exit
// for every cell asked, many times a frame). The first of a cell wins, as the walk through them did. A map's lists are read once,
// when the map is first asked about: they are not changed after loading.
const cellTables = new WeakMap();
function cells(map) {
  let t = cellTables.get(map);
  if (t) return t;
  t = { doors: new Map(), exits: new Map(), counters: new Set() };
  for (const [name, door] of Object.entries(map.doors || {})) { const k = door.x + ',' + door.y; if (!t.doors.has(k)) t.doors.set(k, name); }
  for (const [name, exit] of Object.entries(map.exits || {})) for (const c of exit.cells) { const k = c.x + ',' + c.y; if (!t.exits.has(k)) t.exits.set(k, name); }
  for (const c of map.counters || []) t.counters.add(c.x + ',' + c.y);
  cellTables.set(map, t);
  return t;
}

/** Door name on that cell, or null. */
export function doorAt(map, x, y) {
  return cells(map).doors.get(x + ',' + y) ?? null;
}

/** Exit name whose cells include that cell, or null. */
export function exitAt(map, x, y) {
  return cells(map).exits.get(x + ',' + y) ?? null;
}

/** Whether that cell is a counter cell (A facing it talks to the person on its far side). */
export function counterAt(map, x, y) {
  return cells(map).counters.has(x + ',' + y);
}

/** Zone names whose rectangles hold the cell, each once, in map.zones order. */
export function zonesAt(map, x, y) {
  const result = [];
  for (const name of Object.keys(map.zones)) {
    for (const z of map.zones[name]) {
      if (z.x0 <= x && x <= z.x1 && z.y0 <= y && y <= z.y1) {
        result.push(name);
        break;
      }
    }
  }
  return result;
}

/** Where a named place is: {x, y, facing}. */
export function placeOf(map, name) {
  const door = map.doors[name];
  if (door) {
    const { x: dx, y: dy } = door;
    const { x: ox, y: oy } = door.out;
    const facing = oy > dy ? 'down' : oy < dy ? 'up' : ox > dx ? 'right' : 'left';
    return { x: ox, y: oy, facing };
  }
  const spot = map.spots[name];
  if (spot) return { x: spot.x, y: spot.y, facing: 'down' };
  throw new Error(`map "${map.id}" has no place "${name}"`);
}

/** Return every cell in the rectangle [x0,y0) to [x0+ox,tile*y0+oy). */
function rectCells(cx, cy, ox, oy, tile) {
  const cols = Math.floor(ox / tile);
  const rows = Math.floor(oy / tile);
  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push({ x: cx + c, y: cy + r });
    }
  }
  return cells;
}
