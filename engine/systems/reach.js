// systems/reach.js — what Rowan can reach from where he stands (step 890): the one target the yellow arrow points at (systems/hint.js)
// and A acts on (systems/walk.js). The author, 29 Nov: "if the yellow arrow appears you should be able to interact with things from
// that location".
// reachTarget(engine), in order: the faced cell (a person, a thing with something to say now, or a counter with no one on it); then
// for each distance d = 1 .. near (layouts.hint.near, 1 when not given), counted in steps (|dx| + |dy|): first a person (not Rowan) or a
// thing with something to say now at distance d, then a door into a room at distance d. At d = 1 the cells go up, right, down, left
// (for a door, the faced cell first); further out, row by row from the top, left to right.
// Returns {kind: 'person' | 'thing' | 'counter' | 'door', x, y, id (person, thing), name (door)} or null.
// facingToward(from, x, y): the way Rowan turns to face a cell: the larger axis; on a diagonal he keeps his facing when it points
// along one of the two, else up or down. Named exports only. Pure engine code: reads the engine object only.
import { counterAt, doorAt } from '../core/tiled.js';
import { entryFor } from '../core/story.js';
import { STEP } from '../core/dirs.js';


// the cells d steps from Rowan: at 1, up, right, down, left; further out, row by row from the top, left to right
function ring(d) {
  if (d === 1) return [STEP.up, STEP.right, STEP.down, STEP.left];   // clockwise from up
  const out = [];
  for (let dy = -d; dy <= d; dy++) {
    const r = d - Math.abs(dy);
    for (const dx of r ? [-r, r] : [0]) out.push([dx, dy]);
  }
  return out;
}

/** The one thing the hero can reach now, or null. */
export function reachTarget(engine) {
  // the hero's id (step 919): the cast's, never a game's name
  const heroId = engine.content.cast.hero.id;
  const p = engine.actors.where(heroId);
  const m = engine.map.current();
  if (!p || !m) return null;
  const C = engine.content;
  const pack = C.pack || {};
  const live = (x, y) => {
    const o = engine.actors.at(x, y);
    if (o && o.kind === 'person' && o.id !== heroId) return { kind: 'person', id: o.id, x, y };
    if (o && o.kind === 'thing') {
      const t = (pack.things || []).find((k) => k.id === o.id);
      if (t && entryFor(t, engine.state, pack.quests)) return { kind: 'thing', id: o.id, x, y };
    }
    return null;
  };
  const rooms = (C.game && C.game.maps) || [];
  const door = (x, y) => {
    const name = doorAt(m, x, y);   // the map's door table (core/tiled.js, engine audit F4)
    const d = name && m.doors[name];
    return d && d.to && rooms.includes(d.to.split('#')[0]) ? { kind: 'door', name, x, y } : null;
  };
  const [fdx, fdy] = STEP[p.facing] || [0, 0];
  const fx = p.x + fdx, fy = p.y + fdy;
  const faced = live(fx, fy);
  if (faced) return faced;
  if (!engine.actors.at(fx, fy) && counterAt(m, fx, fy)) return { kind: 'counter', x: fx, y: fy };
  const near = (C.layouts && C.layouts.hint && C.layouts.hint.near) || 1;
  for (let d = 1; d <= near; d++) {
    const cells = ring(d);
    for (const [dx, dy] of cells) {
      const t = live(p.x + dx, p.y + dy);
      if (t) return t;
    }
    for (const [dx, dy] of d === 1 ? [[fdx, fdy], ...cells] : cells) {
      const t = door(p.x + dx, p.y + dy);
      if (t) return t;
    }
  }
  return null;
}

/** The way to face the cell x, y from `from` ({x, y, facing}). */
export function facingToward(from, x, y) {
  const dx = x - from.x, dy = y - from.y;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  if (Math.abs(dy) > Math.abs(dx)) return dy > 0 ? 'down' : 'up';
  if (dx === 0) return from.facing;
  const h = dx > 0 ? 'right' : 'left', v = dy > 0 ? 'down' : 'up';
  return from.facing === h || from.facing === v ? from.facing : v;
}
