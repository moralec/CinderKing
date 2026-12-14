// stage.js - the card's test stage: the real drawing layer of the build folder (pages D31-D38) on the card's little game tree
// (assets/game/, the page's <base>), with an Engine object (D0) whose systems the step tests create one by one:
//   const M = await __stage.use('systems/map.js'); __stage.engine.map = M.createMap(__stage.engine);
// The parts of the Engine no step of this card writes are stand-ins that record what they were asked: fx (fades, overlays) and
// runner (the lines a lock or gate would say). Never used by game code.
const S = window.__stage = { ready: false, error: null, lines: [], fades: [], overlays: [] };
try {
  const config = await import('/config.js');
  const { boot } = await import('/gfx/screen.js');
  const { createText } = await import('/gfx/text.js');
  const { createDraw } = await import('/gfx/draw.js');
  const { createInput } = await import('/input.js');
  const { makeClock } = await import('/core/clock.js');
  const { newState } = await import('/core/state.js');
  const clock = makeClock(); let input = null;
  const screen = await boot(config, () => { clock.tick(); if (input) input.poll(); });
  input = createInput(config);
  const getJson = (p) => screen.getJson(p);
  const game = await getJson('data/game.json');
  const content = { game, cast: await getJson(game.files.cast), layouts: await getJson(game.files.layouts),
    overlays: await getJson(game.files.overlays), items: {}, srd: { rules: await getJson(game.files.srd.rules) },
    pack: await getJson(game.packs[0].file), maps: {} };
  let black = false;
  const engine = { config, content, state: newState(game, content.srd.rules), clock, screen, input,
    text: createText(screen), draw: createDraw(screen),
    fx: { fade: async (dir) => { S.fades.push(dir); black = dir === 'out'; }, overlay: (def) => { S.overlays.push(def); }, flash: async () => {}, isBlack: () => black },
    runner: { run: async (steps) => { S.lines.push(...steps.flatMap((s) => s.say || [])); }, running: () => false },
    map: null, actors: null, walk: null, hud: null, pages: {} };
  S.engine = engine;
  S.use = (rel) => import('/' + rel);
  S.ready = true;
} catch (e) { S.error = String(e && e.stack || e); }
