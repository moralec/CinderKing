/** core/tiled.js – read a Tiled map file into the engine's map object. */

/**
 * Parse a Tiled JSON map into a GameMap.
 * @param {object} tmj – parsed .tmj JSON.
 * @returns {{id:string,name:string,w:number,h:number,tile:number,ground:string,over:string|null,walk:Uint8Array,doors:object,exits:object,blocks:object,zones:object,spots:object}}
 */
export function parseMap(tmj) {
  if (tmj.type !== 'map') throw new Error(`not a map`);

  // -- id / name from properties ------------------------------------------
  const props = Object.fromEntries(
    (tmj.properties || []).map((p) => [p.name, p.value])
  );
  const id = props.id;
  if (id === undefined) throw new Error(`no id property`);
  const name = props.name ?? id;

  const w = tmj.width;
  const h = tmj.height;
  const tile = tmj.tilewidth;

  // -- image layers: ground / over ----------------------------------------
  const groundLayer = tmj.layers.find(
    (l) => l.type === 'imagelayer' && l.name === 'ground'
  );
  if (!groundLayer) throw new Error(`no ground layer`);
  const overLayer = tmj.layers.find(
    (l) => l.type === 'imagelayer' && l.name === 'over'
  );

  // -- tile layer: walk ---------------------------------------------------
  const walkLayer = tmj.layers.find(
    (l) => l.type === 'tilelayer' && l.name === 'walk'
  );
  if (!walkLayer) throw new Error(`map "${id}": no walk layer`);
  const walkData = walkLayer.data;
  if (walkData.length !== w * h)
    throw new Error(`walk data length ${walkData.length} != ${w}*${h}`);
  for (const v of walkData) {
    if (v < 1 || v > 4) throw new Error(`walk value ${v} not in 1..4`);
  }
  const walk = new Uint8Array(walkData);

  // -- object groups ------------------------------------------------------
  const objectGroups = tmj.layers.filter((l) => l.type === 'objectgroup');
  const doors = {};
  const exits = {};
  const blocks = {};
  const zones = {};
  const spots = {};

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
        throw new Error(`duplicate ${type} "${name}"`);
      }

      // pixel -> cell
      const cx = Math.floor(obj.x / tile);
      const cy = Math.floor(obj.y / tile);

      switch (type) {
        case 'door': {
          const p = Object.fromEntries(
            (obj.properties || []).map((p) => [p.name, p.value])
          );
          if (p.out === undefined)
            throw new Error(`door "${name}" has no out property`);
          const [outX, outY] = p.out.split(',').map(Number);
          const dir = p.dir !== undefined ? p.dir : null;
          const to = p.to ?? null;
          doors[name] = { x: cx, y: cy, out: { x: outX, y: outY }, to, dir };
          break;
        }
        case 'exit': {
          const cells = rectCells(cx, cy, obj.width, obj.height, tile);
          exits[name] = { cells };
          break;
        }
        case 'block': {
          const cells = rectCells(cx, cy, obj.width, obj.height, tile);
          blocks[name] = { cells };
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
        default:
          throw new Error(`unknown object "${name}"`);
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
  };
}

const KIND = { 1: 'walk', 2: 'solid', 3: 'water', 4: 'door' };

/** Cell kind from walk value; outside the map is 'solid'. */
export function kindAt(map, x, y) {
  if (x < 0 || y < 0 || x >= map.w || y >= map.h) return 'solid';
  return KIND[map.walk[y * map.w + x]];
}

/** Door name on that cell, or null. */
export function doorAt(map, x, y) {
  for (const [name, door] of Object.entries(map.doors)) {
    if (door.x === x && door.y === y) return name;
  }
  return null;
}

/** Exit name whose cells include that cell, or null. */
export function exitAt(map, x, y) {
  for (const [name, exit] of Object.entries(map.exits)) {
    for (const cell of exit.cells) {
      if (cell.x === x && cell.y === y) return name;
    }
  }
  return null;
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
