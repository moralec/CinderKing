// systems/actors.js part 1: people, the hero and things on the map (createActors)
// Draws the hero, the people and the things. Never decides what anyone says or steps.
// Uses only engine.map, engine.screen, engine.draw, engine.content.cast, engine.config.TILE.

import { zonesAt } from '../core/tiled.js';

export function createActors(engine) {
  const cast = engine.content.cast;
  const TILE = engine.config.TILE;
  const frame = cast.frame;

  // People: id -> {x, y, facing, pose, sprite}
  const people = new Map();
  // Things: id -> {x, y, sprite, solid, handle}
  const things = new Map();

  // The hero's id (step 917): the cast's, never a game's name
  const heroId = cast.hero.id;

  // The hero's current outfit key (first key of cast.hero.sheets until setOutfit)
  let heroOutfit = Object.keys(cast.hero.sheets)[0];

  function getStandingFrame(facing) {
    return cast.frame.stand[facing] ?? cast.frame.stand.down;
  }

  function getSheetKey(who) {
    if (who === heroId) {
      return 'sheet:' + heroOutfit;
    }
    return 'sheet:' + who;
  }

  function getSheetUrl(who) {
    if (who === heroId) {
      return cast.hero.sheets[heroOutfit];
    }
    return cast.people[who].sheet;
  }

  function isPersonInCast(who) {
    if (who === heroId) return true;
    return !!cast.people[who];
  }

  // Sprite top-left for a person on cell x, y, drawn ox, oy pixels away from it (part way through a step)
  function personSpritePos(x, y, ox = 0, oy = 0) {
    const feetX = x * TILE + TILE / 2 + ox;
    const feetY = y * TILE + TILE + oy;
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

  // Tall grass (game.json tall_grass, 12 Dec; Pokémon's tall grass): while the hero's feet are in one of its zones, the bottom of
  // his sprite is cut off and the grass painted on the ground shows where his legs would be. A fixed over layer cannot do it: grass
  // over one square's legs would cover the head of the hero standing in the square below.
  const tall = (engine.content.game || {}).tall_grass || null;
  let cropped = false;
  function grassAt(x, y) {
    if (!tall) return false;
    const m = engine.map.current && engine.map.current();
    if (!m || !m.zones) return false;
    return zonesAt(m, x, y).some((z) => tall.zones.includes(z));
  }
  function legsIn(sprite, on) {
    if (on === cropped) return;
    cropped = on;
    sprite.crop(0, 0, frame.w, on ? frame.feet - tall.hide : frame.h);
  }

  // Reposition all sprites and things on screen
  function repositionAll() {
    for (const [id, p] of people) {
      const pos = personSpritePos(p.x, p.y, p.ox, p.oy);
      p.sprite.move(pos.x, pos.y);
      p.sprite.depth(pos.depth);
    }
    // things stand still: they move only when the camera did or the things were set again (engine audit F5, 14 Dec)
    const o = engine.map.toScreen(0, 0), cam = o.x + ',' + o.y + ',' + ver;
    if (cam === thingsAt) return;
    thingsAt = cam;
    for (const [id, t] of things) {
      if (t.handle) {
        const pos = thingSpritePos(t.x, t.y);
        t.handle.move(pos.x, pos.y);
        t.handle.depth(pos.depth);
      }
    }
  }
  let thingsAt = null;

  // a count that changes whenever anyone or anything is put, taken off, turned or steps (systems/hint.js: engine audit F4)
  let ver = 0;

  // Put who on cell x, y (or x===null to remove)
  async function put(who, x, y, facing, pose) {
    if (x === null) {
      if (people.has(who)) {
        people.get(who).sprite.destroy();
        people.delete(who);
        ver++;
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
    const sheet = getSheetKey(who);
    await engine.screen.loadSheet(sheet, getSheetUrl(who), frame.w, frame.h);

    const pos = personSpritePos(x, y);
    const standingFrame = getStandingFrame(facing);
    const was = people.get(who);
    let sprite;
    if (was && was.sheet === sheet) {
      // the same sheet: the sprite is kept, moved and turned (engine audit F5, 14 Dec: every refresh made them all again)
      sprite = was.sprite;
      sprite.move(pos.x, pos.y);
      sprite.frame(standingFrame);
      sprite.depth(pos.depth);
    } else {
      sprite = engine.draw.sprite('actors', sheet, standingFrame, pos.x, pos.y);
      sprite.depth(pos.depth);
      // Replace existing sprite if already on the map
      if (was) was.sprite.destroy();
      if (who === heroId) cropped = false;
    }

    people.set(who, { x, y, facing, pose, sprite, sheet, ox: 0, oy: 0 });
    ver++;
    if (who === heroId) legsIn(sprite, grassAt(x, y));

    // When the hero is put or moves, look at his tile centre then reposition all
    if (who === heroId) {
      engine.map.lookAt(x * TILE + TILE / 2, y * TILE + TILE / 2);
      repositionAll();
    }
  }

  // The sheets of these people and these things' pictures, asked for together so they load in one batch (engine audit F7, 14 Dec);
  // a file that fails is left to put or setThings to report, as before.
  function preload(whos, sprites) {
    const jobs = [];
    for (const who of new Set(whos)) if (isPersonInCast(who)) jobs.push(engine.screen.loadSheet(getSheetKey(who), getSheetUrl(who), frame.w, frame.h));
    for (const sp of new Set(sprites)) if (sp) jobs.push(engine.screen.loadImage(sp, thingPath(sp)));
    return Promise.all(jobs.map((j) => j.catch(() => {})));
  }

  // Set places for a list of people; others leave (except the hero)
  async function setPlaces(list) {
    // Remove people not in the list (except the hero)
    for (const [id, p] of people) {
      if (id === heroId) continue;
      const inList = list.some((e) => e.who === id);
      if (!inList) {
        p.sprite.destroy();
        people.delete(id);
        ver++;
      }
    }

    // their sheets asked for together, one loader batch (engine audit F7, 14 Dec), then each person put; a sheet that fails is put's
    // own error, as before
    await Promise.all(list.filter((e) => isPersonInCast(e.who)).map((e) => engine.screen.loadSheet(getSheetKey(e.who), getSheetUrl(e.who), frame.w, frame.h).catch(() => {})));
    // Put each person in the list
    for (const entry of list) {
      await put(entry.who, entry.x, entry.y, entry.facing, entry.pose);
    }
  }

  // Replace all things; old handles destroyed. The pictures are loaded first and the swap is done with no wait in between, so two
  // calls close together (a refresh right after an enter) cannot both draw and leave a picture nobody can destroy.
  async function setThings(list) {
    // the pictures asked for together, one loader batch (engine audit F7); a picture that fails still throws, as before
    await Promise.all(list.filter((e) => e.sprite).map((e) => engine.screen.loadImage(e.sprite, thingPath(e.sprite))));
    // a thing on the same cell with the same picture keeps it (engine audit F5, 14 Dec); the rest are destroyed and made, in the
    // list's order, with no wait in between
    const old = new Map(things);
    things.clear();
    for (const entry of list) {
      const was = old.get(entry.id);
      let handle = null;
      if (was && was.handle && was.x === entry.x && was.y === entry.y && was.sprite === (entry.sprite || null)) {
        handle = was.handle;
        old.delete(entry.id);
      } else if (entry.sprite) {
        const pos = thingSpritePos(entry.x, entry.y);
        handle = engine.draw.image('actors', entry.sprite, pos.x, pos.y);
        handle.depth(pos.depth);
      }
      things.set(entry.id, { x: entry.x, y: entry.y, sprite: entry.sprite || null, solid: entry.solid, handle });
    }
    for (const [, t] of old) if (t.handle) t.handle.destroy();
    ver++;
  }

  // "folder:name" -> assets/folder/name.png
  function thingPath(sprite) {
    const colon = sprite.indexOf(':');
    if (colon < 0) throw new Error('thing sprite must be "folder:name", got "' + sprite + '"');
    return 'assets/' + sprite.slice(0, colon) + '/' + sprite.slice(colon + 1) + '.png';
  }

  // Turn who to face dir
  function face(who, dir) {
    if (!people.has(who)) return;
    const p = people.get(who);
    p.facing = dir;
    ver++;
    p.sprite.frame(getStandingFrame(dir));
  }

  // Who's step counter — one per person, tracks walking frames
  const steps = new Map();

  // One step of one tile in dir, by the clock. Returns a promise.
  // The sprite is always drawn from the map position (cell plus the part of the step still to go), never from where it was on the
  // screen: when Rowan walks the camera moves, so every screen point changes each frame, his own and everyone else's.
  async function step(who, dir, ms) {
    if (!people.has(who)) {
      throw new Error(who + ' is not on the map');
    }
    let stepMs = engine.config.WALK_MS;
    if (ms !== undefined && ms !== null) {
      if (typeof ms === 'number' && !isNaN(ms) && ms > 0) {
        stepMs = ms;
      } else {
        throw new Error('bad step time: ' + ms);
      }
    }
    const walkFrames = cast.frame.walk[dir] ?? cast.frame.walk.down;
    const p = people.get(who);
    const ux = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
    const uy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
    p.x += ux; p.y += uy; p.facing = dir;
    ver++;
    // the offset goes with the cell (r92, 14 Dec): until the first frame below he was a whole cell ahead to anyone who read him
    p.ox = -ux * TILE; p.oy = -uy * TILE;
    steps.set(who, (steps.get(who) || 0) + 1);
    const t0 = engine.clock.now();
    const WALK_MS = stepMs;
    // Draw at whole pixels so Rowan and the camera move together and he never shivers a pixel against the map.
    const drawAt = (k) => {
      const back = Math.round(k * TILE) - TILE;
      p.ox = ux * back; p.oy = uy * back;
      // his feet count as in the square he is mostly on: the one he left until half way, then the new one
      if (who === heroId && tall) legsIn(p.sprite, grassAt(k < 0.5 ? p.x - ux : p.x, k < 0.5 ? p.y - uy : p.y));
      if (who === heroId) {
        engine.map.lookAt(p.x * TILE + TILE / 2 + p.ox, p.y * TILE + TILE / 2 + p.oy);
        repositionAll();
      } else {
        const pos = personSpritePos(p.x, p.y, p.ox, p.oy);
        p.sprite.move(pos.x, pos.y);
        p.sprite.depth(pos.depth);
      }
    };
    while (true) {
      await engine.clock.after(1);
      const k = Math.min(1, (engine.clock.now() - t0) / WALK_MS);
      drawAt(k);
      const n = steps.get(who);
      p.sprite.frame(k < 0.5 ? walkFrames[n % walkFrames.length] : getStandingFrame(dir));
      if (k >= 1) break;
    }
  }

  // What is on cell x, y?
  function at(x, y) {
    // Check people first
    for (const [id, p] of people) {
      if (p.x === x && p.y === y) {
        return { kind: 'person', id: id, solid: true };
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

  // Where who is drawn now, in map pixels (the centre of their cell, part way through a step): a carried light follows it (the crypt)
  function pixelOf(who) {
    if (!people.has(who)) return null;
    const p = people.get(who);
    return { x: p.x * TILE + TILE / 2 + (p.ox || 0), y: p.y * TILE + TILE / 2 + (p.oy || 0) };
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
    return walkUntil(who, (cx, cy) => cx === x && cy === y, x + ',' + y);
  }

  // Walk who to the nearest free cell beside `other` (up, down, left or right of them), then both turn to face each other: a Pokémon
  // trainer's approach (they walk until next to the player), Tuxemon's char_move then char_face_char. Already beside: only the turn.
  async function walkBeside(who, other) {
    const o = people.get(other);
    if (!o) throw new Error(other + ' is not on the map');
    const beside = (cx, cy) => Math.abs(cx - o.x) + Math.abs(cy - o.y) === 1;
    await walkUntil(who, beside, 'beside ' + other);
    const p = people.get(who);
    const way = p.x < o.x ? 'right' : p.x > o.x ? 'left' : p.y < o.y ? 'down' : 'up';
    face(who, way);
    face(other, { up: 'down', down: 'up', left: 'right', right: 'left' }[way]);
  }

  // Walk who by the shortest path (BFS) to the first cell where goal(x, y) holds, one step at a time.
  async function walkUntil(who, goal, name) {
    if (!people.has(who)) {
      throw new Error(who + ' is not on the map');
    }
    const p = people.get(who);
    if (goal(p.x, p.y)) {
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
    let end = null;
    while (queue.length > 0) {
      const cur = queue.shift();
      if (goal(cur.x, cur.y)) {
        found = true;
        end = cur;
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
      throw new Error('no path for "' + who + '" to ' + name);
    }

    // Reconstruct path
    const path = [];
    let cur = { x: end.x, y: end.y };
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

  // Change the hero's outfit
  async function setOutfit(key) {
    if (!cast.hero.sheets[key]) {
      throw new Error(key + ' is not a valid outfit');
    }
    const oldOutfit = heroOutfit;
    heroOutfit = key;

    if (people.has(heroId)) {
      const p = people.get(heroId);
      // Load new sheet
      await engine.screen.loadSheet(getSheetKey(heroId), getSheetUrl(heroId), frame.w, frame.h);
      // Destroy old sprite
      p.sprite.destroy();
      // Create new sprite at same position and facing
      const pos = personSpritePos(p.x, p.y, p.ox, p.oy);
      const standingFrame = getStandingFrame(p.facing);
      p.sprite = engine.draw.sprite('actors', getSheetKey(heroId), standingFrame, pos.x, pos.y);
      p.sprite.depth(pos.depth);
      cropped = false; if (grassAt(p.x, p.y)) legsIn(p.sprite, true);
    }
  }

  return {
    version: () => ver,
    preload,
    pixelOf,
    setPlaces,
    setThings,
    put,
    face,
    at,
    where,
    setOutfit,
    step,
    walkTo,
    walkBeside
  };
}
