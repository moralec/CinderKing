// dev/walk.js - TEMPORARY: wires what main.js part 2 will (card V2TB, steps 605-606), so the new engine can be walked tonight.
// Replaced by main.js part 2 (card V2TB); delete this folder then. Not game code: no card writes it, nothing imports it.
// start() from main.js, then loadContent, newState(game.start), createMap, createActors, createWalk, createHud, enter the start
// place. Stand-ins for what is not built yet: runner (a lock or gate line shows in a plain panel for a moment), fx.overlay (a tint).
import { start } from '../main.js';
import { loadContent } from '../core/content.js';
import { newState } from '../core/state.js';
import { createMap } from '../systems/map.js';
import { createActors } from '../systems/actors.js';
import { createWalk } from '../systems/walk.js';
import { createHud } from '../pages/hud.js';
import { group, panel, label } from '../pages/parts.js';
import { colour } from '../core/colour.js';

const DEV = window.__dev = { ready: false, error: null, lines: [] };

// Break a line into rows of at most `cols` letters.
function rows(text, cols) {
  const out = []; let row = '';
  for (const word of text.split(' ')) {
    if (row && (row + ' ' + word).length > cols) { out.push(row); row = word; } else row = row ? row + ' ' + word : word;
  }
  if (row) out.push(row);
  return out;
}

try {
  const engine = await start();
  engine.content = await loadContent((p) => engine.screen.getJson(p));
  engine.state = newState(engine.content.game, engine.content.srd.rules);

  // Stand-in: the light overlay (fx part 2 is a later card) - a plain tint on the light layer.
  let tint = null;
  engine.fx.overlay = (def) => {
    if (tint) { tint.destroy(); tint = null; }
    if (def) tint = engine.draw.rect('light', 0, 0, engine.screen.w, engine.screen.h, colour(def.tint));
    if (tint) tint.alpha(def.alpha);
  };

  // Stand-in: the runner (card V2TB). Only `say` steps come from walking (locks, gates, houses with no room).
  engine.runner = {
    running: () => false,
    async run(steps) {
      for (const s of steps) for (const page of s.say || []) {
        const text = typeof page === 'string' ? page : page.text;
        DEV.lines.push(text);
        const r = rows(text, 36), h = 12 + r.length * 11, y = 236 - h, g = group();
        g.add(panel(engine, [4, y, 312, h], { layer: 'box' }));
        r.forEach((t, i) => g.add(label(engine, [12, y + 7 + i * 11], t, { ink: '#f8f8e8', layer: 'box' })));
        await engine.clock.after(1600);
        g.destroy();
      }
    },
  };

  engine.map = createMap(engine);
  engine.actors = createActors(engine);
  engine.walk = createWalk(engine);
  engine.hud = createHud(engine);

  // The walking mode replaces main part 1's empty one; busy() lets window.__game.idle see a step in progress.
  engine.input.pop(engine.input.top());
  engine.input.push({ name: 'walk', press: engine.walk.mode.press, busy: engine.walk.busy });

  await engine.walk.enter(engine.content.game.start.at, null);
  await engine.hud.refresh();

  // The HUD shows the place's name: redraw it when a door changes the map (main part 2 does this in its enter).
  let shown = engine.map.current().id;
  (async function watch() {
    for (;;) {
      await engine.clock.after(100);
      const now = engine.map.current() && engine.map.current().id;
      if (now && now !== shown) { shown = now; await engine.hud.refresh(); }
    }
  })();

  DEV.engine = engine;
  DEV.ready = true;
} catch (e) {
  DEV.error = String((e && e.stack) || e);
  console.error(e);
}
