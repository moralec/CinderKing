# Step 845: core/herd.js, animals that wander inside their area

Write a NEW file `core/herd.js` (it does not exist yet). Touch no other file. It is pure: no engine, no drawing.

The author wants the animals of Brindlemere to move (approved 25 Nov): they wander slowly inside their area, rest and eat, and hens
run away from Rowan. A kind's numbers are data (`data/animals.json` "kinds"), for example the hen:

```json
{"speed": 18, "step_ms": 120, "rest": [800, 3000], "eat": 0.6, "flee": 2, "flee_speed": 70, ...}
```

(speeds in map pixels a second; `rest` the shortest and longest rest in ms; `eat` the chance a rest is spent eating; `flee` (only some
kinds have it) how many cells near Rowan must come before it runs.)

## What to write

```js
import { makeRng } from './rng.js';
const T = 16;
export function makeHerd({ kind, count, area, ok, seed }) { ... return { animals, update }; }
```

- `area` is `[x0, y0, x1, y1]`, an inclusive box of cells. `ok(cx, cy)` says whether an animal may stand on that cell.
- `animals` is an array of plain objects `{x, y, facing, pose}`: `x, y` in MAP pixels (the animal's cell is `Math.floor(x / T)`,
  `Math.floor(y / T)`), `facing` 'left' or 'right', `pose` 'idle', 'step' or 'eat'. The SAME objects are changed by `update` (the
  caller keeps them).
- `update(ms, hero)`: `ms` the time since the last frame, `hero` `{x, y}` in map pixels or null.

## The rules, exactly

Let `rng = makeRng(seed)` (use only it for chance, never Math.random).

1. **Free cells.** Every cell of the area, row by row (y from y0 to y1, x from x0 to x1), where `ok(x, y)`: the list `free`. Shuffle
   it: for i from free.length - 1 down to 1, `j = rng.int(i + 1)`, swap free[i] and free[j].
2. `mid([cx, cy])` = `{x: cx * T + T / 2, y: cy * T + T / 2}` (a cell's middle).
3. `restMs()` = `kind.rest[0] + rng.int(kind.rest[1] - kind.rest[0] + 1)`; `restPose()` = `rng.next() < kind.eat ? 'eat' : 'idle'`.
4. **The animals**: the first `count` free cells (fewer if there are fewer): each `{...mid(cell), facing: rng.next() < 0.5 ? 'left' :
   'right', pose: 'idle'}`. Then, for each animal in order, its own state: `pose = restPose()`, and
   `{mode: 'rest', left: restMs(), goal: null, run: false, walked: 0}`.
5. `okAt(x, y)` (map pixels): its cell is inside the area AND `ok(cell)`.
6. `rest(a, s)`: `s.mode = 'rest'`, `s.left = restMs()`, `s.run = false`, `a.pose = restPose()`.
7. **update(ms, hero)**, for each animal `a` with its state `s`, in order:
   1. Run: if `kind.flee` and `hero` and not `s.run` and the distance from `a` to `hero` is less than `kind.flee * T`: pick 8 random
      free cells (`free[rng.int(free.length)]`), the goal is the `mid` of the one farthest from `hero` (the first of the farthest);
      `s.mode = 'go'`, `s.goal` that, `s.run = true`, `s.walked = 0`.
   2. Resting: if `s.mode === 'rest'`: `s.left -= ms`; if still `s.left > 0` this animal is done for this frame. Else
      `s.mode = 'go'`, `s.goal = mid(free[rng.int(free.length)])`, `s.run = false`, `s.walked = 0`, and go on.
   3. Going: `speed = s.run ? kind.flee_speed : kind.speed`; `dx, dy` from `a` to `s.goal`, `d` their length,
      `step = speed * ms / 1000`. If `d <= step` the new point is the goal (it arrives), else `a + (dx, dy) / d * step`.
   4. If `!okAt(new point)`: `rest(a, s)` and do not move. Done for this animal.
   5. Else move `a` there; `facing` 'right' if `dx > 0`, 'left' if `dx < 0` (unchanged if 0); `s.walked += ms`;
      `a.pose = Math.floor(s.walked / kind.step_ms) % 2 ? 'step' : 'idle'`. If it arrived: `rest(a, s)`.

## Test

`node plans/v2-animals/tests/step-845.mjs` (from the build folder). Exit 0 = pass.
