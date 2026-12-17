import { makeRng } from './rng.js';
export function makeHerd({ kind, count, area, ok, seed, tile }) {
  const T = tile;   // the map's cell size in px (engine audit H5d: was a fixed 16)
  if (!(T > 0)) throw new Error('makeHerd: no tile size');
  const rng = makeRng(seed);
  const [x0, y0, x1, y1] = area;

  // 1. Free cells: row by row (y from y0 to y1, x from x0 to x1)
  const free = [];
  for (let cy = y0; cy <= y1; cy++) {
    for (let cx = x0; cx <= x1; cx++) {
      if (ok(cx, cy)) free.push([cx, cy]);
    }
  }

  // Shuffle free cells (Fisher-Yates)
  for (let i = free.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    const tmp = free[i];
    free[i] = free[j];
    free[j] = tmp;
  }

  // 2. mid
  const mid = ([cx, cy]) => ({ x: cx * T + T / 2, y: cy * T + T / 2 });

  // 3. restMs and restPose
  const restMs = () => kind.rest[0] + rng.int(kind.rest[1] - kind.rest[0] + 1);
  const restPose = () => (rng.next() < kind.eat ? 'eat' : 'idle');

  // 4. The animals
  const numAnimals = Math.min(count, free.length);
  const animals = [];
  const states = [];
  for (let i = 0; i < numAnimals; i++) {
    const cell = free[i];
    const a = { ...mid(cell), facing: rng.next() < 0.5 ? 'left' : 'right', pose: 'idle' };
    animals.push(a);
    a.pose = restPose();
    states.push({ mode: 'rest', left: restMs(), goal: null, run: false, walked: 0 });
  }

  // 5. okAt (map pixels)
  const okAt = (x, y) => {
    const cx = Math.floor(x / T);
    const cy = Math.floor(y / T);
    return cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1 && ok(cx, cy);
  };

  // 6. rest helper
  const rest = (a, s) => {
    s.mode = 'rest';
    s.left = restMs();
    s.run = false;
    a.pose = restPose();
  };

  // 7. update(ms, hero)
  const update = (ms, hero) => {
    for (let i = 0; i < numAnimals; i++) {
      const a = animals[i];
      const s = states[i];

      // 7.1 Run from hero
      if (kind.flee && hero && !s.run) {
        const dx = a.x - hero.x;
        const dy = a.y - hero.y;
        const dist = Math.hypot(dx, dy);
        if (dist < kind.flee * T) {
          // Pick 8 random free cells, goal is the mid of the one farthest from hero
          let bestGoal = null;
          let bestDist = -1;
          for (let r = 0; r < 8; r++) {
            const fc = free[rng.int(free.length)];
            const gm = mid(fc);
            const d = Math.hypot(gm.x - hero.x, gm.y - hero.y);
            if (d > bestDist) {
              bestDist = d;
              bestGoal = gm;
            }
          }
          s.mode = 'go';
          s.goal = bestGoal;
          s.run = true;
          s.walked = 0;
        }
      }

      // 7.2 Resting
      if (s.mode === 'rest') {
        s.left -= ms;
        if (s.left > 0) continue;
        s.mode = 'go';
        s.goal = mid(free[rng.int(free.length)]);
        s.run = false;
        s.walked = 0;
      }

      // 7.3 Going
      const speed = s.run ? kind.flee_speed : kind.speed;
      const dx = s.goal.x - a.x;
      const dy = s.goal.y - a.y;
      const d = Math.hypot(dx, dy);
      const step = speed * ms / 1000;

      let nx, ny;
      if (d <= step) {
        nx = s.goal.x;
        ny = s.goal.y;
      } else {
        nx = a.x + (dx / d) * step;
        ny = a.y + (dy / d) * step;
      }

      // 7.4 If not ok, rest and don't move
      if (!okAt(nx, ny)) {
        rest(a, s);
        continue;
      }

      // 7.5 Move
      a.x = nx;
      a.y = ny;
      if (dx > 0) a.facing = 'right';
      else if (dx < 0) a.facing = 'left';
      s.walked += ms;
      a.pose = Math.floor(s.walked / kind.step_ms) % 2 ? 'step' : 'idle';

      // If arrived, rest
      if (d <= step) {
        rest(a, s);
      }
    }
  };

  return { animals, update };
}
