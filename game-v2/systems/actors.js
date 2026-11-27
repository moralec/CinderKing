// systems/actors.js part 1: people, Rowan and things on the map (createActors)
// Draws Rowan, the people and the things. Never decides what anyone says or steps.
// Uses only engine.map, engine.screen, engine.draw, engine.content.cast, engine.config.TILE.

export function createActors(engine) {
  const cast = engine.content.cast;
  const TILE = engine.config.TILE;
  const frame = cast.frame;

  // People: id -> {x, y, facing, pose, sprite}
  const people = new Map();
  // Things: id -> {x, y, sprite, solid, handle}
  const things = new Map();

  // Rowan's current outfit key (first key of cast.hero.sheets until setOutfit)
  let rowanOutfit = Object.keys(cast.hero.sheets)[0];

  function getStandingFrame(facing) {
    return cast.frame.stand[facing] ?? cast.frame.stand.down;
  }

  function getSheetKey(who) {
    if (who === 'rowan') {
      return 'sheet:' + rowanOutfit;
    }
    return 'sheet:' + who;
  }

  function getSheetUrl(who) {
    if (who === 'rowan') {
      return cast.hero.sheets[rowanOutfit];
    }
    return cast.people[who].sheet;
  }

  function isPersonInCast(who) {
    if (who === 'rowan') return true;
    return !!cast.people[who];
  }

  // Sprite top-left for a person on cell x, y
  function personSpritePos(x, y) {
    const feetX = x * TILE + TILE / 2;
    const feetY = y * TILE + TILE;
    const screen = engine.map.toScreen(feetX, feetY);
    return {
      x: screen.x - frame.w / 2,
      y: screen.y - frame.feet,
      depth: feetY
    };
  }

  // Sprite top-left for a thing on cell x, y
  function thingSpritePos(x, y) {
    const screen = engine.map.toScreen(x * TILE, y * TILE);
    return {
      x: screen.x,
      y: screen.y,
      depth: y * TILE + TILE
    };
  }

  // Reposition all sprites and things on screen
  function repositionAll() {
    for (const [id, p] of people) {
      const pos = personSpritePos(p.x, p.y);
      p.sprite.move(pos.x, pos.y);
      p.sprite.depth(pos.depth);
    }
    for (const [id, t] of things) {
      if (t.handle) {
        const pos = thingSpritePos(t.x, t.y);
        t.handle.move(pos.x, pos.y);
        t.handle.depth(pos.depth);
      }
    }
  }

  // Put who on cell x, y (or x===null to remove)
  async function put(who, x, y, facing, pose) {
    if (x === null) {
      if (people.has(who)) {
        people.get(who).sprite.destroy();
        people.delete(who);
      }
      return;
    }

    if (!isPersonInCast(who)) {
      throw new Error(who + ' is not in the cast');
    }

    if (facing === undefined) {
      facing = people.has(who) ? people.get(who).facing : 'down';
    }
    if (pose === undefined) pose = null;

    // Load the sheet first
    await engine.screen.loadSheet(getSheetKey(who), getSheetUrl(who), frame.w, frame.h);

    const pos = personSpritePos(x, y);
    const standingFrame = getStandingFrame(facing);
    const sprite = engine.draw.sprite('actors', getSheetKey(who), standingFrame, pos.x, pos.y);
    sprite.depth(pos.depth);

    // Replace existing sprite if already on the map
    if (people.has(who)) {
      people.get(who).sprite.destroy();
    }

    people.set(who, { x, y, facing, pose, sprite });

    // When Rowan is put or moves, look at his tile centre then reposition all
    if (who === 'rowan') {
      engine.map.lookAt(x * TILE + TILE / 2, y * TILE + TILE / 2);
      repositionAll();
    }
  }

  // Set places for a list of people; others leave (except Rowan)
  async function setPlaces(list) {
    // Remove people not in the list (except Rowan)
    for (const [id, p] of people) {
      if (id === 'rowan') continue;
      const inList = list.some((e) => e.who === id);
      if (!inList) {
        p.sprite.destroy();
        people.delete(id);
      }
    }

    // Put each person in the list
    for (const entry of list) {
      await put(entry.who, entry.x, entry.y, entry.facing, entry.pose);
    }
  }

  // Replace all things; old handles destroyed
  async function setThings(list) {
    // Destroy old thing handles
    for (const [id, t] of things) {
      if (t.handle) t.handle.destroy();
    }
    things.clear();

    // Add new things
    for (const entry of list) {
      if (entry.sprite) {
        // "folder:name" -> assets/folder/name.png, key = "folder:name"
        const parts = entry.sprite.split(':');
        await engine.screen.loadImage(entry.sprite, 'assets/' + parts[0] + '/' + parts[1] + '.png');
        const pos = thingSpritePos(entry.x, entry.y);
        const handle = engine.draw.image('actors', entry.sprite, pos.x, pos.y);
        handle.depth(pos.depth);
        things.set(entry.id, { x: entry.x, y: entry.y, sprite: entry.sprite, solid: entry.solid, handle });
      } else {
        things.set(entry.id, { x: entry.x, y: entry.y, sprite: null, solid: entry.solid, handle: null });
      }
    }
  }

  // Turn who to face dir
  function face(who, dir) {
    if (!people.has(who)) return;
    const p = people.get(who);
    p.facing = dir;
    p.sprite.frame(getStandingFrame(dir));
  }

  // Who's step counter — one per person, tracks walking frames
  const steps = new Map();

  // One step of one tile in dir, by the clock. Returns a promise.
  async function step(who, dir) {
    if (!people.has(who)) {
      throw new Error(who + ' is not on the map');
    }
    const walkFrames = cast.frame.walk[dir] ?? cast.frame.walk.down;
    const p = people.get(who);
    const oldX = p.x, oldY = p.y;
    const newX = oldX + (dir === 'left' ? -1 : dir === 'right' ? 1 : 0);
    const newY = oldY + (dir === 'up' ? -1 : dir === 'down' ? 1 : 0);
    p.x = newX; p.y = newY; p.facing = dir;
    steps.set(who, (steps.get(who) || 0) + 1);
    const t0 = engine.clock.now();
    const WALK_MS = engine.config.WALK_MS;
    // sprite's current position (start of animation)
    const startX = p.sprite.x;
    const startY = p.sprite.y;
    while (true) {
      await engine.clock.after(1);
      const now = engine.clock.now();
      const k = Math.min(1, (now - t0) / WALK_MS);
      const feetX = (oldX + k * (newX - oldX)) * TILE + TILE / 2;
      const feetY = (oldY + k * (newY - oldY)) * TILE + TILE;
      const depth = feetY;
      // move sprite from start to end by fraction k of one tile
      const dx = dir === 'left' ? -k * TILE : dir === 'right' ? k * TILE : 0;
      const dy = dir === 'up' ? -k * TILE : dir === 'down' ? k * TILE : 0;
      p.sprite.move(startX + dx, startY + dy);
      p.sprite.depth(depth);
      const n = steps.get(who);
      if (k < 0.5) {
        p.sprite.frame(walkFrames[n % walkFrames.length]);
      } else {
        p.sprite.frame(cast.frame.stand[dir]);
      }
      if (who === 'rowan') {
        const cx = (oldX + k * (newX - oldX)) * TILE + TILE / 2;
        const cy = (oldY + k * (newY - oldY)) * TILE + TILE / 2;
        engine.map.lookAt(cx, cy);
      }
      if (k >= 1) break;
    }
    // final position: one tile away from start
    const fdx = dir === 'left' ? -TILE : dir === 'right' ? TILE : 0;
    const fdy = dir === 'up' ? -TILE : dir === 'down' ? TILE : 0;
    const finalFeetY = newY * TILE + TILE;
    p.sprite.move(startX + fdx, startY + fdy);
    p.sprite.depth(finalFeetY);
    p.sprite.frame(cast.frame.stand[dir]);
  }

  // What is on cell x, y?
  function at(x, y) {
    // Check people first
    for (const [id, p] of people) {
      if (p.x === x && p.y === y) {
        return { kind: 'person', id: id === 'rowan' ? 'rowan' : id, solid: true };
      }
    }
    // Check things
    for (const [id, t] of things) {
      if (t.x === x && t.y === y) {
        return { kind: 'thing', id, solid: t.solid };
      }
    }
    return null;
  }

  // Where is who?
  function where(who) {
    if (!people.has(who)) return null;
    const p = people.get(who);
    return { x: p.x, y: p.y, facing: p.facing };
  }

  // Is cell (nx, ny) free for movement?
  function isFree(nx, ny, by) {
    if (nx < 0 || ny < 0) return false;
    if (engine.map.solid(nx, ny)) return false;
    const a = at(nx, ny);
    return !a || a.id === by || !a.solid;
  }

  // Walk who to (x, y) via the shortest path (BFS), one step at a time.
  async function walkTo(who, x, y) {
    if (!people.has(who)) {
      throw new Error(who + ' is not on the map');
    }
    const p = people.get(who);
    if (p.x === x && p.y === y) {
      return Promise.resolve();
    }

    // BFS for shortest path
    const start = { x: p.x, y: p.y };
    const visited = new Set();
    visited.add(start.x + ',' + start.y);
    const queue = [start];
    const parent = new Map();
    parent.set(start.x + ',' + start.y, null);
    const dirs = [
      { dx: 0, dy: -1, name: 'up' },
      { dx: 0, dy: 1, name: 'down' },
      { dx: -1, dy: 0, name: 'left' },
      { dx: 1, dy: 0, name: 'right' }
    ];
    let found = false;
    while (queue.length > 0) {
      const cur = queue.shift();
      if (cur.x === x && cur.y === y) {
        found = true;
        break;
      }
      for (const d of dirs) {
        const nx = cur.x + d.dx, ny = cur.y + d.dy;
        const key = nx + ',' + ny;
        if (!visited.has(key) && isFree(nx, ny, who)) {
          visited.add(key);
          parent.set(key, cur);
          queue.push({ x: nx, y: ny });
        }
      }
    }
    if (!found) {
      throw new Error('no path for "' + who + '" to ' + x + ',' + y);
    }

    // Reconstruct path
    const path = [];
    let cur = { x, y };
    while (cur.x !== start.x || cur.y !== start.y) {
      const prev = parent.get(cur.x + ',' + cur.y);
      const dir = prev.x < cur.x ? 'right' : prev.x > cur.x ? 'left' : prev.y < cur.y ? 'down' : 'up';
      path.push(dir);
      cur = prev;
    }
    path.reverse();

    // Walk each step
    for (const dir of path) {
      await step(who, dir);
    }
  }

  // Change Rowan's outfit
  async function setOutfit(key) {
    if (!cast.hero.sheets[key]) {
      throw new Error(key + ' is not a valid outfit');
    }
    const oldOutfit = rowanOutfit;
    rowanOutfit = key;

    if (people.has('rowan')) {
      const p = people.get('rowan');
      // Load new sheet
      await engine.screen.loadSheet(getSheetKey('rowan'), getSheetUrl('rowan'), frame.w, frame.h);
      // Destroy old sprite
      p.sprite.destroy();
      // Create new sprite at same position and facing
      const pos = personSpritePos(p.x, p.y);
      const standingFrame = getStandingFrame(p.facing);
      p.sprite = engine.draw.sprite('actors', getSheetKey('rowan'), standingFrame, pos.x, pos.y);
      p.sprite.depth(pos.depth);
    }
  }

  return {
    setPlaces,
    setThings,
    put,
    face,
    at,
    where,
    setOutfit,
    step,
    walkTo
  };
}
