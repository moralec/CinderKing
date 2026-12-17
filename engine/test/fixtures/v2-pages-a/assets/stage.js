// stage.js - the card's test stage: the real drawing layer and input of the build folder (pages D31-D35: config.js, gfx/screen.js,
// gfx/text.js, gfx/draw.js, input.js) and the real core files, on the card's little game tree (assets/game/, the page's <base>), with
// an Engine object (D0) whose pages and systems the step tests open through window.__stage:
//   const P = await __stage.use('pages/menu.js'); P.openMenu(__stage.engine);  then real keys through the driver.
// The parts of the Engine no step of this card writes are stand-ins that record what they were asked: talk (pages said, choices
// answered with the first reply unless __stage.answers holds others), hud (show/refresh), fx; the storage is kept in memory (engine.storage). Never used by game code.
const S = window.__stage = { ready: false, error: null, said: [], asked: [], answers: [], hud: [], fades: [] };
try {
  const config = await import('/config.js');
  const { boot } = await import('/gfx/screen.js');
  const { createText } = await import('/gfx/text.js');
  const { createDraw } = await import('/gfx/draw.js');
  const { createInput } = await import('/input.js');
  const { makeClock } = await import('/core/clock.js');
  const { makeRng } = await import('/core/rng.js');
  const { newState } = await import('/core/state.js');
  const clock = makeClock(); let input = null;
  const screen = await boot(config, () => { clock.tick(); if (input) input.poll(); });
  input = createInput(config);
  const getJson = (p) => screen.getJson(p);
  const game = await getJson('data/game.json');
  const content = { game, maps: {}, srd: {} };
  for (const [k, p] of Object.entries(game.files)) if (k !== 'srd') content[k] = await getJson(p);
  for (const [k, p] of Object.entries(game.files.srd || {})) content.srd[k] = await getJson(p);
  content.pack = game.packs && game.packs[0] ? await getJson(game.packs[0].file) : null;
  // the engine reads the SRD's items and the story's items as one table, id -> item (what main.js part 2 builds)
  const table = {}; for (const it of (content.srd.items && content.srd.items.items) || []) table[it.id] = it;
  for (const it of (content.items && content.items.list) || []) table[it.id] = it; content.items = table;
  let black = false;
  const store = new Map();
  const storage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); }, removeItem: (k) => { store.delete(k); } };
  const engine = { config, content, state: newState(game, content.srd.rules), clock, rng: makeRng(7), screen, input, storage,
    text: createText(screen), draw: createDraw(screen),
    talk: { say: async (pages, who, mood) => { S.said.push({ pages, who: who ?? null, mood: mood ?? null }); },
            choose: async (ask, replies) => { S.asked.push({ ask, replies }); return S.answers.length ? S.answers.shift() : 0; },
            hint: async () => {}, open: () => false },
    hud: { show: async (on) => { S.hud.push(on ? 'show' : 'hide'); }, refresh: async () => { S.hud.push('refresh'); } },
    fx: { fade: async (dir) => { S.fades.push(dir); black = dir === 'out'; }, overlay: () => {}, flash: async () => {}, isBlack: () => black, fading: () => false },
    pages: {}, map: null, actors: null, walk: null, battle: null, defeat: null, triggers: { fire() {}, drain: async () => {}, waiting: () => 0 } };
  input.push({ name: 'walk', press: (a) => { (S.walkKeys = S.walkKeys || []).push(a); } });
  S.engine = engine;
  S.use = (rel) => import('/' + rel);
  S.top = () => { const t = input.top(); return t ? t.name : null; };
  S.ready = true;
} catch (e) { S.error = String(e && e.stack || e); }
