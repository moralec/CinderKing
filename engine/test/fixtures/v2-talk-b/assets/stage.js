// stage.js - the card's test stage: the real drawing layer, fades and input of the build folder (pages D31-D35) on the card's little
// game tree (assets/game/, the page's <base>), with an Engine object (D0) whose systems the step tests create one by one:
//   const X = await __stage.use('gfx/fx.js'); __stage.engine.fx = X.createFx(__stage.engine.screen, __stage.engine.draw, __stage.engine.clock);
// Never used by game code.
const S = window.__stage = { ready: false, error: null };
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
  const game = await getJson('data/game.json'), f = game.files;
  const content = { game, cast: await getJson(f.cast), items: {}, texts: await getJson(f.texts), layouts: await getJson(f.layouts),
    overlays: await getJson(f.overlays), srd: { rules: await getJson(f.srd.rules) }, pack: await getJson(game.packs[0].file), maps: {} };
  const engine = { config, content, state: newState(game, content.srd.rules), clock, screen, input,
    text: createText(screen), draw: createDraw(screen), fx: null, map: null, actors: null, talk: null, runner: null, triggers: null, walk: null, hud: null, pages: {} };
  S.engine = engine;
  S.use = (rel) => import('/' + rel);
  S.ready = true;
} catch (e) { S.error = String(e && e.stack || e); }
