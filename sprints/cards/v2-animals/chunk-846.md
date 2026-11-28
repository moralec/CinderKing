# Step 846: systems/animals.js, the animals drawn on the map

Write a NEW file `systems/animals.js` (it does not exist yet). Touch no other file. `core/herd.js` (step 845) is done: use it.

`data/animals.json` holds `kinds` (each with `sheet` (a picture of 8 frames), `w`, `h` (the frame size), `feet` (the frame's row the
animal stands on), `frames` (`{right: {idle, step, eat}, left: {idle, step, eat}}` frame numbers), `on` ('walk' or 'water'), and the
numbers herd.js reads) and `herds` (`{map, kind, count, area, seed}`: how many of a kind live in which cell box of which map).

## What to write

```js
import { makeHerd } from '../core/herd.js';
import { kindAt } from '../core/tiled.js';
export function createAnimals(engine, data) { ... return { load, update }; }
```

- `async load()`: for each kind `k` of `data.kinds`: `await engine.screen.loadSheet('animal:' + k, K.sheet, K.w, K.h)`.
- `update()`, called every frame:
  1. `m = engine.map.current()` (a map `{id, w, h, walk}`, or null); `id = m ? m.id : null`; `now = engine.clock.now()`.
  2. If `id` is not the id of the last update (also the very first time): destroy every animal sprite (`handle.destroy()`), forget
     the herds; remember `id` and `last = now`. If `m`: for each herd `h` of `data.herds` with `h.map === id`, `K = data.kinds[h.kind]`:
     - `ok = K.on === 'water' ? (x, y) => kindAt(m, x, y) === 'water' : (x, y) => kindAt(m, x, y) === 'walk'`;
     - `herd = makeHerd({kind: K, count: h.count, area: h.area, ok, seed: h.seed})`;
     - one sprite per animal: `engine.draw.sprite('actors', 'animal:' + h.kind, K.frames[a.facing][a.pose], 0, 0)`.
     Then draw (point 4) and stop for this frame.
  3. Else: `dt = Math.min(100, now - last)`; `last = now`. `p = engine.actors.where('rowan')`; `hero = p ? {x: p.x * 16 + 8,
     y: p.y * 16 + 8} : null`. Each herd: `herd.update(dt, hero)`. Then draw.
  4. Draw: for each animal `a` of each herd, with its sprite and kind `K`: `s = engine.map.toScreen(a.x, a.y)`;
     `sprite.move(Math.round(s.x - Math.floor(K.w / 2)), Math.round(s.y + 4 - K.feet))`; `sprite.frame(K.frames[a.facing][a.pose])`;
     `sprite.depth(a.y + 4)`.

## Test

`node plans/v2-animals/tests/step-846.mjs` (from the build folder). Exit 0 = pass.
