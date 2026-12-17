// stage.js - the card's test stage: the real drawing layer and input of the build folder (pages D31-D35) on the card's little game
// tree (assets/game/, the page's <base>: its cast, layouts, portraits and font), with an Engine object (D0) whose systems the step
// tests create:   __stage.engine.talk = (await __stage.use('systems/talk.js')).createTalk(__stage.engine);
// The map, people and story are not here: the talk box is drawn over black. Never used by game code.
const S = window.__stage = { ready: false, error: null };
try {
  const config = await import('/config.js');
  const { boot } = await import('/gfx/screen.js');
  const { createText } = await import('/gfx/text.js');
  const { createDraw } = await import('/gfx/draw.js');
  const { createInput } = await import('/input.js');
  const { makeClock } = await import('/core/clock.js');
  const clock = makeClock(); let input = null;
  const screen = await boot(config, () => { clock.tick(); if (input) input.poll(); });
  input = createInput(config);
  const game = await screen.getJson('data/game.json');
  const content = { game, cast: await screen.getJson(game.files.cast), layouts: await screen.getJson(game.files.layouts) };
  const engine = { config, content, clock, screen, input, text: createText(screen), draw: createDraw(screen), talk: null, runner: null };
  input.push({ name: 'walk', press: (a) => { (S.walkKeys = S.walkKeys || []).push(a); } });
  S.engine = engine;
  S.use = (rel) => import('/' + rel);
  S.ready = true;
} catch (e) { S.error = String(e && e.stack || e); }
