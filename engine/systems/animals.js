import { makeHerd } from '../core/herd.js';
import { kindAt } from '../core/tiled.js';

export function createAnimals(engine, data) {
  let herds = [];
  let lastId = null;
  let last = 0;

  // engine audit D6: the sheets load together and behind the title; until they are in, no herd is built (update waits)
  let loaded = false;
  async function load() {
    await Promise.all(Object.entries(data.kinds).map(([k, K]) => engine.screen.loadSheet('animal:' + k, K.sheet, K.w, K.h)));
    loaded = true;
  }

  // Draw all herd animals
  function draw() {
    for (const herd of herds) {
      for (let i = 0; i < herd.herd.animals.length; i++) {
        const a = herd.herd.animals[i];
        const K = herd.K;
        const sprite = herd.sprites[i];
        const s = engine.map.toScreen(a.x, a.y);
        sprite.move(Math.round(s.x - Math.floor(K.w / 2)), Math.round(s.y + 4 - K.feet));
        sprite.frame(K.frames[a.facing][a.pose]);
        sprite.depth(a.y + 4);
      }
    }
  }

  function update() {
    if (!loaded) return;
    const m = engine.map.current();
    const id = m ? m.id : null;
    const now = engine.clock.now();

    // Map changed (or first time): destroy old sprites, build new herds
    if (id !== lastId) {
      // Destroy every animal sprite
      for (const herd of herds) {
        for (const sprite of herd.sprites) {
          sprite.destroy();
        }
      }
      herds = [];
      lastId = id;
      last = now;

      if (m) {
        for (const h of data.herds) {
          if (h.map !== id) continue;
          const K = data.kinds[h.kind];
          const ok = K.on === 'water'
            ? (x, y) => kindAt(m, x, y) === 'water'
            : (x, y) => kindAt(m, x, y) === 'walk';
          const herd = makeHerd({ kind: K, count: h.count, area: h.area, ok, seed: h.seed, tile: engine.config.TILE });
          const sprites = [];
          for (const a of herd.animals) {
            const sprite = engine.draw.sprite('actors', 'animal:' + h.kind, K.frames[a.facing][a.pose], 0, 0);
            sprites.push(sprite);
          }
          herds.push({ h, K, herd, sprites });
        }
      }
      // Draw and stop for this frame
      draw();
      return;
    }

    // Same map: update and draw
    const dt = Math.min(100, now - last);
    last = now;

    const p = engine.actors.where(engine.content.cast.hero.id);
    const hero = p ? { x: p.x * engine.config.TILE + engine.config.TILE / 2, y: p.y * engine.config.TILE + engine.config.TILE / 2 } : null;

    for (const herd of herds) {
      herd.herd.update(dt, hero);
    }

    draw();
  }

  return { load, update };
}
