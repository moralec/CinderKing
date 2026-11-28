# Step 840: systems/hint.js, the arrow over what A would use

Write a NEW file `systems/hint.js` (it does not exist yet). Touch no other file.

The author wants a small gold arrow to appear over the thing Rowan can use with A, when he stands next to it facing it (the
picture is board mockup B: a little arrow pointing down, bobbing). Its look is already data: `engine.content.layouts.hint` in
`data/layouts.json`:

```json
"hint": {"layer": "hud", "ink": "#203020", "fill": "#f8e070",
         "rows": [[-5,11,0],[-4,9,1],[-3,7,1],[-2,5,1],[-1,3,1],[0,1,0]],
         "thing_dy": -10, "person_dy": -50, "bob": 1, "bob_ms": 400}
```

## What to write

```js
import { counterAt } from '../core/tiled.js';
export function createHint(engine) { ... return { update }; }
```

`update()` is called every frame. Each call:

1. If `engine.walk` is missing, or `engine.input.top() !== engine.walk.mode`, or `engine.walk.busy()` is true: hide the arrow, stop.
2. `const p = engine.actors.where('rowan')` gives `{x, y, facing}` (cells), or null: if null, hide, stop.
3. The faced cell: `tx, ty` = p.x, p.y plus one step in `p.facing` (up: y-1, down: y+1, left: x-1, right: x+1).
4. `const o = engine.actors.at(tx, ty)` gives `{kind, id}` or null. The arrow's top `top` in MAP pixels (T = `engine.config.TILE`):
   - a person (`o.kind === 'person'` and `o.id !== 'rowan'`): `top = ty * T + T + L.person_dy` (above the head),
   - a thing (`o.kind === 'thing'`), or no one but `counterAt(engine.map.current(), tx, ty)` is true: `top = ty * T + L.thing_dy`,
   - otherwise: hide, stop.
5. Bob: `const bob = Math.floor(engine.clock.now() / L.bob_ms) % 2 ? L.bob : 0;`
6. On screen: `const s = engine.map.toScreen(tx * T + T / 2, top + bob);` (`s.x` is the arrow's middle, `s.y` its top row).
7. Draw it with 1 px high rects, one or two per row `r` (0 to 5) of `L.rows`, each row `[dx, w, gold]`:
   - the dark edge: `engine.draw.rect(L.layer, s.x + dx, s.y + r, w, 1, ink, 1)` with `ink = parseInt(L.ink.slice(1), 16)`;
   - if `gold` is 1, AFTER it (so it is drawn over it): the gold middle `engine.draw.rect(L.layer, s.x + dx + 1, s.y + r, w - 2, 1, fill, 1)`
     with `fill = parseInt(L.fill.slice(1), 16)`.

Make the rects ONCE (the first time the arrow is needed) and keep their handles; on later frames only `handle.move(x, y)` and
`handle.show(true)`. To hide: `handle.show(false)` on each (if they were made). Never make new rects every frame.

## Test

`node plans/v2-hint-arrow/tests/step-840.mjs` (from the build folder). Exit 0 = pass.
