/**
 * Content loader: read data/game.json and every file it lists,
 * check versions, merge SRD+story items into one table.
 */

/**
 * Create a ContentError. Works as both ContentError(...) and new ContentError(...).
 * @param {string} message
 * @param {string} file
 * @param {string|null} [field]
 * @returns {Error}
 */
function ContentError(message, file, field) {
  const err = new Error(message);
  err.name = 'ContentError';
  err.file = file;
  err.field = field ?? null;
  // A plain function, not a class (card 522), but `instanceof ContentError` still works for whoever catches it.
  Object.setPrototypeOf(err, ContentError.prototype);
  return err;
}
ContentError.prototype = Object.create(Error.prototype, { constructor: { value: ContentError, writable: true, configurable: true } });

// The files game.json lists, each read once; the version key each must carry (the rest have none, card 522).
const FILES = ['cast', 'items', 'shops', 'texts', 'layouts', 'audio', 'overlays', 'covers', 'backdrops', 'battle', 'defeat'];
const VERSIONED = ['cast', 'items', 'shops', 'texts', 'layouts', 'audio', 'overlays'];
const SRD = ['rules', 'items', 'monsters'];
const GAME = 'data/game.json';

/**
 * Load the game's content. getJson(path) returns a promise of the parsed JSON.
 * Every error is a ContentError whose message names the file and the field, so the author can find it.
 * With opts.schema (step 931, design schema-check D1), each pack is checked against the schema file before the merge
 * (core/schema-check.js): the warnings are content.warnings, and with opts.check 'error' the first one is thrown as a ContentError.
 * Without opts nothing is checked and content has no `warnings` key.
 * @param {function(string): Promise<*>} getJson
 * @param {{schema: Object, check: ('warn'|'error')}} [opts]
 * @returns {Promise<Object>}
 */
async function loadContent(getJson, opts) {
  // 1. Read the manifest
  const game = await _load(getJson, GAME);
  if (!game || game.game !== 1) {
    throw ContentError(`${GAME}: game is ${JSON.stringify(game && game.game)}, must be 1`, GAME, 'game');
  }

  // 2. Every path it lists must be there: a missing one would be read as "undefined"
  const f = game.files || {};
  const pathOf = (v, field) => {
    if (typeof v !== 'string' || !v) throw ContentError(`${GAME}: ${field} is missing`, GAME, field);
    return v;
  };
  for (const k of FILES) pathOf(f[k], 'files.' + k);
  for (const k of SRD) pathOf(f.srd && f.srd[k], 'files.srd.' + k);
  if (!Array.isArray(game.packs) || !game.packs[0]) throw ContentError(`${GAME}: packs is missing`, GAME, 'packs');
  for (let i = 0; i < game.packs.length; i++) {
    pathOf(game.packs[i].file, `packs.${i}.file`);
  }
  if (!Array.isArray(game.maps)) throw ContentError(`${GAME}: maps is missing`, GAME, 'maps');
  const at = game.start && game.start.at;
  if (typeof at !== 'string' || !at.includes('#')) throw ContentError(`${GAME}: start.at is ${JSON.stringify(at)}, not "map#place"`, GAME, 'start.at');
  // the name the save is stored under (step 924): each game its own, so two games never share a save
  if (typeof game.save_key !== 'string' || !game.save_key) throw ContentError(`${GAME}: save_key is missing or empty (the name the save is stored under)`, GAME, 'save_key');
  // engine audit D1: the save version is the store's; another made Continue show and the load throw
  if (game.save !== SAVE_VERSION) throw ContentError(`${GAME}: save is ${JSON.stringify(game.save)}, the engine's saves are version ${SAVE_VERSION}`, GAME, 'save');
  // engine audit D2: renames between versions (core/store.js applies them to old saves)
  const badR = badRenames(game.renames);
  if (badR) throw ContentError(`${GAME}: renames: ${badR}`, GAME, 'renames');

  // 3. Read the files, the SRD's three, and every pack
  // engine audit D6: all asked for together (each a request: in turn they were ~20 round trips before the title); the first that
  // fails still names its file
  const [gotList, srdList, packs] = await Promise.all([
    Promise.all(FILES.map((k) => _load(getJson, f[k]))),
    Promise.all(SRD.map((k) => _load(getJson, f.srd[k]))),
    Promise.all(game.packs.map((pk) => _load(getJson, pk.file))),
  ]);
  const got = {};
  FILES.forEach((k, i) => { got[k] = gotList[i]; });
  const srd = {};
  SRD.forEach((k, i) => { srd[k] = srdList[i]; });

  // 4. Version checks on files that have versions
  for (const k of VERSIONED) _checkVersion(got[k], f[k], k);
  for (let i = 0; i < packs.length; i++) {
    _checkVersion(packs[i], game.packs[i].file, 'pack');
  }

  // 4a. The arena's fields (design action-battle, step 956): game.json battle, battle.json arena and moves, backdrops.json arenas
  _checkArena(game, got.battle, f.battle, got.backdrops, f.backdrops);
  // the arena's place on the screen (addendum A, step 967): layouts.json arena at, zoom, picture_at and panels, when given
  _checkArenaLayout(got.layouts, f.layouts, got.audio, got.texts);
  // the overlays' flashes (design storm-light): old flashes and strikes, each field when it is there
  _checkOverlays(got.overlays, f.overlays, got.audio);
  // the chapter covers' narrator (play notes 9 Dec #1): voice a voice name, music a tune of audio.json, each when given
  _checkCovers(got.covers, f.covers, got.audio);

  // 4b. The schema check (step 931): each pack before the merge, so a warning names its pack file
  let warnings = null;
  if (opts && opts.schema) {
    warnings = [];
    for (let i = 0; i < packs.length; i++) warnings.push(...checkPack(packs[i], opts.schema, game.packs[i].file));
    if (opts.check === 'error' && warnings.length > 0) {
      const w = warnings[0];
      throw ContentError(`${w.file}: ${w.path}: ${w.what} (${warnings.length} problem(s) against core/schema.json)`, w.file, w.path);
    }
  }

  // 5. Merge every pack into one
  const pack = _mergePacks(packs, game.packs);
  // engine audit D4: chapter:<id> follows the packs' begins; the names the conditions read that nothing knows (for the data-check)
  setChapters(game.packs);
  const chapters = game.packs.map((p) => p.chapter);

  // 6. The start map must be one of the maps
  const startMap = at.split('#')[0];
  if (!game.maps.includes(startMap)) {
    throw ContentError(`${GAME}: start.at names the map "${startMap}", which is not in maps`, GAME, 'start.at');
  }

  // 7. Items as one table by id (A5): SRD items, then story items, story replaces SRD on the same id
  const items = {};
  _addItems(items, srd.items && srd.items.items, f.srd.items, 'items');
  _addItems(items, got.items.list, f.items, 'list');

  const content = {
    game,
    cast: got.cast,
    items,
    shops: got.shops,
    texts: got.texts,
    layouts: got.layouts,
    audio: got.audio,
    overlays: got.overlays,
    covers: got.covers,
    backdrops: got.backdrops,
    battle: got.battle,
    defeat: got.defeat,
    srd,
    pack,
    chapters,
    maps: {},
  };
  if (warnings) {
    content.warnings = warnings;
    content.unknownNames = unknownNames(pack, content.items, game);
  }
  return content;
}

/**
 * overlays.json's flashes (design storm-light, "Checks"): for each overlay with a flash, every [a, b] ms with a <= b; at a string
 * and box [x, y, w, h] whole numbers; either the old fields (ms more than 0, alpha 0 to 1, sound an audio.json sounds id) or strikes,
 * never both; light '#rrggbb'; fade ms 0 or more; glow {px: whole 1 to 16, alpha 0 to 1}; beam {length: whole more than 0, left and
 * right 0 or more}; each strike: weight more than 0, room 0 to 1 (window and beam 0 to 1 when given), flicker a list of [start, end] ms with
 * 0 <= start < end, each start after the end before it, sound an audio.json sounds id, delay_ms 0 or more when given, id a string
 * when given.
 * A file with no overlays (only its version key) passes.
 */
function _checkOverlays(overlays, file, audio) {
  if (!overlays || typeof overlays !== 'object') return;
  const have = (audio && audio.sounds) || {};
  const num = (v) => typeof v === 'number' && Number.isFinite(v);
  const whole = (v) => Number.isInteger(v);
  for (const [name, def] of Object.entries(overlays)) {
    if (!def || typeof def !== 'object' || Array.isArray(def) || !def.flash) continue;
    const F = def.flash, at = `${name}.flash`;
    const bad = (field, v, what) => ContentError(`${file}: ${at}.${field} is ${JSON.stringify(v)}, ${what}`, file, `${at}.${field}`);
    const unit = (v, field) => { if (!(num(v) && v >= 0 && v <= 1)) throw bad(field, v, 'must be a number from 0 to 1'); };
    const sound = (v, field) => { if (typeof v !== 'string' || !(v in have)) throw bad(field, v, 'must name a sound of audio.json sounds'); };
    if (typeof F !== 'object' || Array.isArray(F)) throw ContentError(`${file}: ${at} must be an object`, file, at);
    const E = F.every;
    if (!Array.isArray(E) || E.length !== 2 || !E.every((n) => num(n) && n >= 0) || E[0] > E[1]) throw bad('every', E, 'must be [a, b] ms, 0 or more, a <= b');
    if (F.at !== undefined) {
      if (typeof F.at !== 'string' || !F.at) throw bad('at', F.at, 'must be a spot name');
      if (F.box !== undefined && !(Array.isArray(F.box) && F.box.length === 4 && F.box.every(whole))) throw bad('box', F.box, 'must be [x, y, w, h], whole pixels');
    }
    if (F.light !== undefined && !(typeof F.light === 'string' && /^#[0-9a-fA-F]{6}$/.test(F.light))) throw bad('light', F.light, "must be '#rrggbb'");
    if (F.fade !== undefined && !(num(F.fade) && F.fade >= 0)) throw bad('fade', F.fade, 'must be ms, 0 or more');
    if (F.glow !== undefined) {
      const G = F.glow;
      if (!G || typeof G !== 'object' || !(whole(G.px) && G.px >= 1 && G.px <= 16)) throw bad('glow.px', G && G.px, 'must be a whole number from 1 to 16');
      unit(G.alpha, 'glow.alpha');
    }
    if (F.beam !== undefined) {
      const B = F.beam;
      if (!B || typeof B !== 'object' || !(whole(B.length) && B.length > 0)) throw bad('beam.length', B && B.length, 'must be a whole number of pixels, more than 0');
      for (const k of ['left', 'right']) if (!(num(B[k]) && B[k] >= 0)) throw bad(`beam.${k}`, B[k], 'must be pixels, 0 or more');
    }
    if (F.strikes === undefined) {
      if (F.ms !== undefined && !(num(F.ms) && F.ms > 0)) throw bad('ms', F.ms, 'must be ms, more than 0');
      if (F.alpha !== undefined) unit(F.alpha, 'alpha');
      if (F.sound !== undefined) sound(F.sound, 'sound');
      continue;
    }
    for (const k of ['ms', 'alpha', 'sound']) if (F[k] !== undefined) throw bad(k, F[k], 'cannot stand beside strikes (a strike has its own)');
    if (!Array.isArray(F.strikes) || F.strikes.length === 0) throw bad('strikes', F.strikes, 'must be a list of strikes');
    F.strikes.forEach((S, i) => {
      const s = `strikes.${i}`;
      if (!S || typeof S !== 'object' || Array.isArray(S)) throw bad(s, S, 'must be an object');
      if (!(num(S.weight) && S.weight > 0)) throw bad(`${s}.weight`, S.weight, 'must be a number more than 0');
      unit(S.room, `${s}.room`);
      for (const k of ['window', 'beam']) if (S[k] !== undefined) unit(S[k], `${s}.${k}`);
      const L = S.flicker;
      if (!Array.isArray(L) || L.length === 0) throw bad(`${s}.flicker`, L, 'must be a list of [start, end] ms');
      let end = -1;
      L.forEach((sp, j) => {
        if (!Array.isArray(sp) || sp.length !== 2 || !sp.every(num) || !(sp[0] >= 0 && sp[0] < sp[1]) || !(sp[0] > end)) {
          throw bad(`${s}.flicker.${j}`, sp, 'must be [start, end] ms with 0 <= start < end, after the span before it');
        }
        end = sp[1];
      });
      sound(S.sound, `${s}.sound`);
      if (S.delay_ms !== undefined && !(num(S.delay_ms) && S.delay_ms >= 0)) throw bad(`${s}.delay_ms`, S.delay_ms, 'must be ms, 0 or more');
      if (S.id !== undefined && typeof S.id !== 'string') throw bad(`${s}.id`, S.id, 'must be a string');
    });
  }
}

// The arena's numbers (design action-battle, "Data"): checked whenever they are there, required when game.json says
// "battle": "arena". Each failure is a ContentError naming the field. Lengths are pixels, times seconds, speeds pixels a second.
const ARENA_MIN_REACH = 24;   // the smallest reach: a hero pushed 8 px by a blow stays in reach of the foe that struck him (rule 10)

/**
 * layouts.json arena's placement (design action-battle, addendum A): each field is checked when it is there (none is required;
 * left out, the room is drawn at the screen's top left, 1 screen pixel a room pixel, the picture where the room is, no panels).
 * at, picture_at: [x, y] screen pixels; zoom: a whole number 1 to 4; panels.hero {panel, name, hp}, panels.foe {panel, name}.
 * Addendum B: lunge, room pixels a strike's picture slides forward, more than 0; hpbar {drain, flash}, seconds (drain more than 0,
 * flash 0 or more), with inks.chip and inks.flash as '#rrggbb'.
 * Addendum D: intro {flashes: 0 to 6, flash, bars: seconds}; sounds {moment: an audio.json sounds id}, the moments alert, swing,
 * foe, dice, hit, miss, crit, drink, win, reward, lose; win {blink, fade, pause, fanfare, gap, hold, out: seconds; rewards?: {dy: 0 to
 * 64, scale: 1 to 4, line: 8 to 64, rise: 0 to 32 pixels} with inks xp, gold, text, edge and texts battle.reward xp, gold ({n}) and
 * item ({name})}; roll {at: [dx, dy]
 * screen pixels from the target, scale: 1 to 4, face_scale?: 1 to 4, and picture {sheet, size [w, h], tumble, face, nat20?: frame
 * lists, face_at, nat20_at?: [x, y] inside it} or size: pixels 8 to 64} beats?: {land, bonus, total, word}: parts of the hold, in that order, below 1} with inks face, number, nat20, text, total, ac and texts battle.ac;
 * word {at: [x, y], scale: 1 to 8, life: seconds, grow: seconds} with inks edge, hit, miss, crit; shake {px: 1 to 8, time: seconds}.
 * Addendum E: sounds may name the moment cursor; menu {panel, list: rects, gap: whole 1 to 64, style?: a layouts.parts panel style
 * with fill and edge '#rrggbb', dim?: 0 to 1, bar?: {panel: rect, slots: 1 to 12, first, icon, count, name, more_left, more_right:
 * [x, y], slot: [w, h] 4 to 64, step: 1 to 128, line: 1 to 64, chosen_fill, frame_ink, slot_fill, slot_edge, what_ink: '#rrggbb'}
 * with texts battle.heals ({heal})}.
 */
function _checkArenaLayout(layouts, file, audio, texts) {
  const L = layouts && layouts.arena;
  if (L === undefined || L === null) return;
  const bad = (field, v, what) => ContentError(`${file}: ${field} is ${JSON.stringify(v)}, ${what}`, file, field);
  const spot = (v, field) => {
    if (!Array.isArray(v) || v.length !== 2 || !v.every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0)) throw bad(field, v, 'must be [x, y] in screen pixels, 0 or more');
  };
  const rect = (v, field) => {
    if (!Array.isArray(v) || v.length !== 4 || !v.every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0) || v[2] < 1 || v[3] < 1) throw bad(field, v, 'must be [x, y, w, h] in screen pixels, w and h at least 1');
  };
  if (L.at !== undefined) spot(L.at, 'arena.at');
  // the picture may sit partly above or left of the screen (10/12 review note 6: lifted 32 px over the dice tray)
  if (L.picture_at !== undefined && !(Array.isArray(L.picture_at) && L.picture_at.length === 2 && L.picture_at.every((n) => Number.isInteger(n) && n >= -240 && n <= 240))) throw bad('arena.picture_at', L.picture_at, 'must be [x, y], whole screen pixels from -240 to 240');
  if (L.zoom !== undefined && !(Number.isInteger(L.zoom) && L.zoom >= 1 && L.zoom <= 4)) throw bad('arena.zoom', L.zoom, 'must be a whole number from 1 to 4');
  if (L.lunge !== undefined && !(typeof L.lunge === 'number' && Number.isFinite(L.lunge) && L.lunge > 0)) throw bad('arena.lunge', L.lunge, 'must be a number of room pixels, more than 0');
  if (L.hpbar !== undefined) {
    const P = L.hpbar;
    if (!P || typeof P !== 'object' || Array.isArray(P)) throw bad('arena.hpbar', P, 'must be an object');
    if (!(typeof P.drain === 'number' && Number.isFinite(P.drain) && P.drain > 0)) throw bad('arena.hpbar.drain', P.drain, 'must be a number of seconds, more than 0');
    if (!(typeof P.flash === 'number' && Number.isFinite(P.flash) && P.flash >= 0)) throw bad('arena.hpbar.flash', P.flash, 'must be a number of seconds, 0 or more');
    for (const k of ['chip', 'flash']) {
      const v = L.inks && L.inks[k];
      if (typeof v !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(v)) throw bad('arena.inks.' + k, v, "must be a colour '#rrggbb' (arena.hpbar needs it)");
    }
  }
  // addendum D
  const secs = (v, field, lo) => {
    if (!(typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= 10)) throw bad(field, v, `must be a number of seconds, ${lo > 0 ? 'more than 0' : '0 or more'} and at most 10`);
  };
  const whole = (v, field, lo, hi) => {
    if (!(Number.isInteger(v) && v >= lo && v <= hi)) throw bad(field, v, `must be a whole number from ${lo} to ${hi}`);
  };
  const object = (v, field) => { if (!v || typeof v !== 'object' || Array.isArray(v)) throw bad(field, v, 'must be an object'); };
  const inks = (keys, why) => {
    for (const k of keys) {
      const v = L.inks && L.inks[k];
      if (typeof v !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(v)) throw bad('arena.inks.' + k, v, `must be a colour '#rrggbb' (arena.${why} needs it)`);
    }
  };
  if (L.intro !== undefined) {
    object(L.intro, 'arena.intro');
    whole(L.intro.flashes, 'arena.intro.flashes', 0, 6);
    secs(L.intro.flash, 'arena.intro.flash', 0.01);
    secs(L.intro.bars, 'arena.intro.bars', 0.01);
  }
  if (L.sounds !== undefined) {
    object(L.sounds, 'arena.sounds');
    const moments = ['alert', 'swing', 'foe', 'dice', 'hit', 'miss', 'crit', 'drink', 'win', 'reward', 'lose', 'cursor', 'dodge'];   // dodge: the roll (addendum F)
    const have = (audio && audio.sounds) || {};
    for (const [k, v] of Object.entries(L.sounds)) {
      if (k === 'note') continue;
      if (!moments.includes(k)) throw bad('arena.sounds.' + k, v, 'is not a moment of the arena: ' + moments.join(', '));
      if (typeof v !== 'string' || !Object.prototype.hasOwnProperty.call(have, v)) throw bad('arena.sounds.' + k, v, 'must name a sound in audio.json sounds');
    }
  }
  // addendum E: the B menu's box (a layouts.parts panel style, a dim) and the bar of things to use
  if (L.menu !== undefined) {
    const M = L.menu;
    object(M, 'arena.menu');
    rect(M.panel, 'arena.menu.panel');
    rect(M.list, 'arena.menu.list');
    whole(M.gap, 'arena.menu.gap', 1, 64);
    const colour = (v, field) => { if (typeof v !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(v)) throw bad(field, v, "must be a colour '#rrggbb'"); };
    if (M.style !== undefined) {
      const S = layouts.parts && layouts.parts[M.style];
      if (typeof M.style !== 'string' || !S || typeof S !== 'object' || Array.isArray(S)) throw bad('arena.menu.style', M.style, 'must name a panel style in layouts.parts');
      colour(S.fill, 'parts.' + M.style + '.fill');
      colour(S.edge, 'parts.' + M.style + '.edge');
    }
    if (M.dim !== undefined && !(typeof M.dim === 'number' && Number.isFinite(M.dim) && M.dim >= 0 && M.dim <= 1)) throw bad('arena.menu.dim', M.dim, 'must be a number from 0 to 1');
    if (M.bar !== undefined) {
      const B = M.bar;
      object(B, 'arena.menu.bar');
      rect(B.panel, 'arena.menu.bar.panel');
      whole(B.slots, 'arena.menu.bar.slots', 1, 12);
      for (const k of ['first', 'icon', 'count', 'name', 'more_left', 'more_right']) spot(B[k], 'arena.menu.bar.' + k);
      if (!Array.isArray(B.slot) || B.slot.length !== 2 || !B.slot.every((n) => Number.isInteger(n) && n >= 4 && n <= 64)) throw bad('arena.menu.bar.slot', B.slot, 'must be [w, h], whole numbers from 4 to 64');
      whole(B.step, 'arena.menu.bar.step', 1, 128);
      whole(B.line, 'arena.menu.bar.line', 1, 64);
      for (const k of ['chosen_fill', 'frame_ink', 'slot_fill', 'slot_edge', 'what_ink']) colour(B[k], 'arena.menu.bar.' + k);
      const heals = texts && texts.battle && texts.battle.heals;
      if (typeof heals !== 'string' || !heals.includes('{heal}')) throw bad('texts battle.heals', heals, 'must be words with {heal} in them (arena.menu.bar needs it)');
    }
  }
  if (L.win !== undefined) {
    object(L.win, 'arena.win');
    for (const k of ['blink', 'fade', 'pause', 'fanfare', 'gap', 'hold', 'out']) secs(L.win[k], 'arena.win.' + k, 0);
    const R = L.win.rewards;
    if (R !== undefined) {
      object(R, 'arena.win.rewards');
      whole(R.dy, 'arena.win.rewards.dy', 0, 64);
      whole(R.scale, 'arena.win.rewards.scale', 1, 4);
      whole(R.line, 'arena.win.rewards.line', 8, 64);
      whole(R.rise, 'arena.win.rewards.rise', 0, 32);
      inks(['xp', 'gold', 'text', 'edge'], 'win.rewards');
      const TR = texts && texts.battle && texts.battle.reward;
      for (const [k, slot] of [['xp', '{n}'], ['gold', '{n}'], ['item', '{name}']]) {
        const v = TR && TR[k];
        if (typeof v !== 'string' || !v.includes(slot)) throw bad('texts battle.reward.' + k, v, `must be words with ${slot} in them (arena.win.rewards needs it)`);
      }
    }
  }
  if (L.roll !== undefined) {
    object(L.roll, 'arena.roll');
    if (!Array.isArray(L.roll.at) || L.roll.at.length !== 2 || !L.roll.at.every((n) => typeof n === 'number' && Number.isFinite(n))) throw bad('arena.roll.at', L.roll.at, 'must be [dx, dy] in screen pixels');
    whole(L.roll.scale, 'arena.roll.scale', 1, 4);
    if (L.roll.face_scale !== undefined) whole(L.roll.face_scale, 'arena.roll.face_scale', 1, 4);
    const BT = L.roll.beats;
    if (BT !== undefined) {
      object(BT, 'arena.roll.beats');
      let last = 0;
      for (const k of ['land', 'bonus', 'total', 'word']) {
        const v = BT[k];
        if (typeof v !== 'number' || !(v >= last && v < 1)) throw bad('arena.roll.beats.' + k, v, `must be a part of the hold from ${last} to below 1, in the order land, bonus, total, word`);
        last = v;
      }
    }
    const P = L.roll.picture;
    if (P === undefined) whole(L.roll.size, 'arena.roll.size', 8, 64);
    else {
      object(P, 'arena.roll.picture');
      if (typeof P.sheet !== 'string' || !P.sheet) throw bad('arena.roll.picture.sheet', P.sheet, 'must be the path of a picture');
      if (!Array.isArray(P.size) || P.size.length !== 2 || !P.size.every((v) => Number.isInteger(v) && v >= 8 && v <= 96)) throw bad('arena.roll.picture.size', P.size, 'must be [w, h], whole pixels from 8 to 96');
      for (const f of ['tumble', 'face', 'nat20']) {
        const v = P[f];
        if (v === undefined && f === 'nat20') continue;
        if (!Array.isArray(v) || v.length === 0 || !v.every((i) => Number.isInteger(i) && i >= 0)) throw bad('arena.roll.picture.' + f, v, 'must be a list of frame numbers, 0 or more');
      }
      for (const f of ['face_at', 'nat20_at']) {
        const v = P[f];
        if (v === undefined && f === 'nat20_at') continue;
        if (!Array.isArray(v) || v.length !== 2 || !v.every((n) => Number.isInteger(n) && n >= 0) || v[0] > P.size[0] || v[1] > P.size[1]) throw bad('arena.roll.picture.' + f, v, `must be [x, y], whole pixels inside the picture (${P.size[0]} x ${P.size[1]})`);
      }
    }
    inks(['face', 'number', 'nat20', 'text', 'total', 'ac'], 'roll');
    const ac = texts && texts.battle && texts.battle.ac;
    if (typeof ac !== 'string' || !ac.includes('{ac}')) throw bad('texts battle.ac', ac, 'must be words with {ac} in them (arena.roll needs it)');
  }
  if (L.word !== undefined) {
    object(L.word, 'arena.word');
    spot(L.word.at, 'arena.word.at');
    whole(L.word.scale, 'arena.word.scale', 1, 8);
    secs(L.word.life, 'arena.word.life', 0.01);
    if (L.word.grow !== undefined) secs(L.word.grow, 'arena.word.grow', 0);
    inks(['edge', 'hit', 'miss', 'crit'], 'word');
  }
  if (L.shake !== undefined) {
    object(L.shake, 'arena.shake');
    whole(L.shake.px, 'arena.shake.px', 1, 8);
    secs(L.shake.time, 'arena.shake.time', 0.01);
  }
  if (L.panels !== undefined) {
    if (!L.panels || typeof L.panels !== 'object' || Array.isArray(L.panels)) throw bad('arena.panels', L.panels, 'must be an object');
    for (const side of ['hero', 'foe']) {
      const P = L.panels[side];
      if (P === undefined) continue;
      if (!P || typeof P !== 'object' || Array.isArray(P)) throw bad('arena.panels.' + side, P, 'must be an object');
      rect(P.panel, `arena.panels.${side}.panel`);
      spot(P.name, `arena.panels.${side}.name`);
      if (side === 'hero') spot(P.hp, 'arena.panels.hero.hp');
      else if (P.hp !== undefined) spot(P.hp, 'arena.panels.foe.hp');
      if (P.dmg !== undefined) spot(P.dmg, `arena.panels.${side}.dmg`);
    }
  }
  // play notes 9 Dec #8: the damage number under the panel of whoever is hit
  if (L.dmg !== undefined) {
    object(L.dmg, 'arena.dmg');
    whole(L.dmg.scale, 'arena.dmg.scale', 1, 4);
    secs(L.dmg.life, 'arena.dmg.life', 0.01);
    whole(L.dmg.drop, 'arena.dmg.drop', 0, 32);
    inks(['dmg', 'dmg_hero', 'crit', 'edge'], 'dmg');
    // the author's pick "Both" (9 Dec): bar, the number under the lost part; hold, seconds the lost part stays; count, the HP numbers roll
    for (const k of ['bar', 'count']) if (L.dmg[k] !== undefined && typeof L.dmg[k] !== 'boolean') throw bad('arena.dmg.' + k, L.dmg[k], 'must be true or false');
    if (L.dmg.hold !== undefined) secs(L.dmg.hold, 'arena.dmg.hold', 0);
    if ((L.dmg.bar || L.dmg.count || L.dmg.hold) && L.hpbar === undefined) throw bad('arena.dmg', L.dmg, 'bar, count and hold need arena.hpbar');
  }
  // the dice tray (10/12 review note 6): boxes [x, y, w, h, ink name]; plaque [x, y, h]; d20, needs, word, dmg [x, y]; step pixels;
  // dice {sheet with {d} and {c}, size, tumble, rest, faces {d4..d20: [x, y]}}; colours {hero, foe, types?}; beats in seconds;
  // inks; texts battle.needs with {n}
  if (L.tray !== undefined) {
    const R = L.tray, hex = (v, f) => { if (typeof v !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(v)) throw bad(f, v, "must be a colour '#rrggbb'"); };
    const xy = (v, f) => { if (!Array.isArray(v) || v.length !== 2 || !v.every((n) => Number.isInteger(n))) throw bad(f, v, 'must be [x, y], whole screen pixels'); };
    object(R, 'arena.tray'); object(R.inks, 'arena.tray.inks');
    for (const k of ['wood_dark', 'plaque_hero', 'plaque_foe', 'name_hero', 'name_foe', 'dim', 'text', 'num', 'nat20', 'num_edge', 'hit', 'miss', 'crit']) hex(R.inks[k], 'arena.tray.inks.' + k);
    if (!Array.isArray(R.boxes) || !R.boxes.length) throw bad('arena.tray.boxes', R.boxes, 'must be a list of [x, y, w, h, ink name]');
    R.boxes.forEach((b, i) => { if (!Array.isArray(b) || b.length !== 5 || !b.slice(0, 4).every(Number.isInteger) || !R.inks[b[4]]) throw bad('arena.tray.boxes[' + i + ']', b, 'must be [x, y, w, h, a name in tray.inks]'); hex(R.inks[b[4]], 'arena.tray.inks.' + b[4]); });
    if (!Array.isArray(R.plaque) || R.plaque.length !== 3 || !R.plaque.every(Number.isInteger)) throw bad('arena.tray.plaque', R.plaque, 'must be [x, y, h]');
    for (const k of ['d20', 'needs', 'word', 'dmg']) xy(R[k], 'arena.tray.' + k);
    whole(R.step, 'arena.tray.step', 1, 128);
    const D = R.dice; object(D, 'arena.tray.dice');
    if (typeof D.sheet !== 'string' || !D.sheet.includes('{d}') || !D.sheet.includes('{c}')) throw bad('arena.tray.dice.sheet', D.sheet, 'must be a path with {d} and {c} in it');
    whole(D.size, 'arena.tray.dice.size', 8, 64); whole(D.rest, 'arena.tray.dice.rest', 0, 63);
    if (!Array.isArray(D.tumble) || !D.tumble.length || !D.tumble.every((n) => Number.isInteger(n) && n >= 0)) throw bad('arena.tray.dice.tumble', D.tumble, 'must be a list of frames');
    object(D.faces, 'arena.tray.dice.faces');
    for (const d of ['d4', 'd6', 'd8', 'd10', 'd12', 'd20']) { const f = D.faces[d]; if (!Array.isArray(f) || f.length !== 2 || !f.every((n) => typeof n === 'number' && n >= 0 && n <= D.size)) throw bad('arena.tray.dice.faces.' + d, f, 'must be [x, y], the face\'s middle in the frame'); }
    object(R.colours, 'arena.tray.colours');
    for (const k of ['hero', 'foe']) if (typeof R.colours[k] !== 'string' || !R.colours[k]) throw bad('arena.tray.colours.' + k, R.colours[k], 'must be a colour name of the dice sheets');
    if (R.colours.types !== undefined) object(R.colours.types, 'arena.tray.colours.types');
    if (R.freeze !== undefined) {
      object(R.freeze, 'arena.tray.freeze');
      if (!Array.isArray(R.freeze.dim) || R.freeze.dim.length !== 4 || !R.freeze.dim.every(Number.isInteger)) throw bad('arena.tray.freeze.dim', R.freeze.dim, 'must be [x, y, w, h]');
      hex(R.freeze.ink, 'arena.tray.freeze.ink');
      if (!(typeof R.freeze.alpha === 'number' && R.freeze.alpha >= 0 && R.freeze.alpha <= 1)) throw bad('arena.tray.freeze.alpha', R.freeze.alpha, 'must be from 0 to 1');
      if (R.freeze.at !== undefined && !(typeof R.freeze.at === 'number' && R.freeze.at >= 0 && R.freeze.at <= 0.5)) throw bad('arena.tray.freeze.at', R.freeze.at, 'must be a part of the lunge from 0 to 0.5 (its peak)');
      if (R.freeze.pose !== undefined && !['wind', 'strike', 'stand'].includes(R.freeze.pose)) throw bad('arena.tray.freeze.pose', R.freeze.pose, 'must be wind, strike or stand');
    }
    object(R.beats, 'arena.tray.beats');
    for (const k of ['land', 'word', 'drop', 'next', 'rest']) secs(R.beats[k], 'arena.tray.beats.' + k, 0);
    // after (10 Dec): seconds the result stays (after the total on a hit, after the word on a miss); then the tray and the big word
    // clear together; left out, the tray stays until the next roll
    if (R.beats.after !== undefined) secs(R.beats.after, 'arena.tray.beats.after', 0);
    const needs = texts && texts.battle && texts.battle.needs;
    if (typeof needs !== 'string' || !needs.includes('{n}')) throw bad('texts battle.needs', needs, 'must be words with {n} in them (arena.tray needs it)');
    const tw = texts && texts.battle && texts.battle.tray;
    if (!tw || !['hit', 'miss', 'crit'].every((k) => typeof tw[k] === 'string' && tw[k])) throw bad('texts battle.tray', tw, 'must be {hit, miss, crit}: the tray\'s words');
    if (R.inks.nat1 !== undefined) hex(R.inks.nat1, 'arena.tray.inks.nat1');
  }
  // fight redesign step 1 (15 Dec; mock-up 1Ho6v1vtpeCuQgmeKrDvFJ): the blows' bands (core/blow.js), the blade trails and the impact
  const hexOf = (v, f) => { if (typeof v !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(v)) throw bad(f, v, "must be a colour '#rrggbb'"); };
  const n = (v, f, lo, hi) => { if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) throw bad(f, v, `must be a number from ${lo} to ${hi}`); };
  const obj2 = (v, f) => { if (!v || typeof v !== 'object' || Array.isArray(v)) throw bad(f, v, 'must be an object'); return v; };
  if (L.blows !== undefined) {
    const BL = obj2(L.blows, 'arena.blows');
    n(BL.near, 'arena.blows.near', 0, 19); n(BL.graze, 'arena.blows.graze', 0, 19);
    if (BL.heavy !== undefined) n(BL.heavy, 'arena.blows.heavy', 0, 1);
  }
  if (L.trails !== undefined) {
    const TR = obj2(L.trails, 'arena.trails');
    spot(TR.pivot, 'arena.trails.pivot'); n(TR.life, 'arena.trails.life', 0, 2); n(TR.over, 'arena.trails.over', -360, 360); n(TR.near_short, 'arena.trails.near_short', 0, 90);
    if (TR.raise_tip !== undefined) spot(TR.raise_tip, 'arena.trails.raise_tip');
    const C = obj2(TR.crit, 'arena.trails.crit');
    for (const k of ['chop', 'back']) if (!Array.isArray(C[k]) || C[k].length !== 2 || !C[k].every((v) => typeof v === 'number')) throw bad('arena.trails.crit.' + k, C[k], 'must be [from, to] in degrees');
    n(C.r, 'arena.trails.crit.r', -32, 32);
    const K = obj2(TR.kinds, 'arena.trails.kinds');
    if (!K.blade) throw bad('arena.trails.kinds.blade', K.blade, 'must be given: the trail of a weapon that names no kind');
    for (const [k, v] of Object.entries(K)) {
      obj2(v, 'arena.trails.kinds.' + k);
      for (const f of ['from', 'to', 'contact']) n(v[f], `arena.trails.kinds.${k}.${f}`, -360, 360);
      n(v.r, `arena.trails.kinds.${k}.r`, 1, 64); n(v.width, `arena.trails.kinds.${k}.width`, 1, 32); n(v.taper, `arena.trails.kinds.${k}.taper`, 0.1, 4); n(v.base, `arena.trails.kinds.${k}.base`, 0, 1);
    }
    const LK = obj2(TR.looks, 'arena.trails.looks');
    for (const k of ['air', 'miss', 'graze', 'hit', 'heavy', 'crit']) {
      const v = obj2(LK[k], 'arena.trails.looks.' + k);
      n(v.w, `arena.trails.looks.${k}.w`, 0.1, 4); n(v.alpha, `arena.trails.looks.${k}.alpha`, 0, 1); hexOf(v.edge, `arena.trails.looks.${k}.edge`); hexOf(v.core, `arena.trails.looks.${k}.core`);
    }
  }
  if (L.impact !== undefined) {
    const IM = obj2(L.impact, 'arena.impact');
    const SP = obj2(IM.spark, 'arena.impact.spark'); hexOf(SP.ink, 'arena.impact.spark.ink');
    n(SP.rays, 'arena.impact.spark.rays', 3, 16); for (const k of ['len', 'big', 'small']) n(SP[k], 'arena.impact.spark.' + k, 1, 64); n(SP.time, 'arena.impact.spark.time', 0.01, 2);
    const RG = obj2(IM.ring, 'arena.impact.ring'); hexOf(RG.ink, 'arena.impact.ring.ink'); n(RG.r, 'arena.impact.ring.r', 1, 64); n(RG.big, 'arena.impact.ring.big', 1, 64); n(RG.time, 'arena.impact.ring.time', 0.01, 2);
    const TH = obj2(IM.throw, 'arena.impact.throw'); for (const k of ['heavy', 'crit', 'lift']) n(TH[k], 'arena.impact.throw.' + k, 0, 64); n(TH.time, 'arena.impact.throw.time', 0.01, 2);
    const SS = obj2(IM.sidestep, 'arena.impact.sidestep'); n(SS.px, 'arena.impact.sidestep.px', 0, 64); n(SS.lift, 'arena.impact.sidestep.lift', 0, 64); n(SS.time, 'arena.impact.sidestep.time', 0.01, 2);
    const NU = obj2(IM.nudge, 'arena.impact.nudge'); n(NU.stumble, 'arena.impact.nudge.stumble', -32, 32); n(NU.near, 'arena.impact.nudge.near', -32, 32); n(NU.time, 'arena.impact.nudge.time', 0.01, 2);
    const SH = obj2(IM.shake, 'arena.impact.shake');
    for (const k of ['heavy', 'near', 'crit']) if (!Array.isArray(SH[k]) || SH[k].length !== 2 || !(SH[k][0] >= 0 && SH[k][0] <= 8) || !(SH[k][1] >= 0 && SH[k][1] <= 2)) throw bad('arena.impact.shake.' + k, SH[k], 'must be [px 0 to 8, seconds 0 to 2]');
    n(IM.flash, 'arena.impact.flash', 0, 1); hexOf(IM.white, 'arena.impact.white');
    if (L.trails === undefined) throw bad('arena.trails', L.trails, 'must be given with arena.impact');
  }
}

function _checkCovers(covers, file, audio) {
  const list = (covers && covers.covers) || [];
  list.forEach((c, i) => {
    if (c.voice !== undefined && !(typeof c.voice === 'string' && c.voice.length > 0)) {
      throw ContentError(`${file}: covers[${i}].voice is ${JSON.stringify(c.voice)}, must be a voice name (a string)`, file, `covers[${i}].voice`);
    }
    if (c.music !== undefined && !(typeof c.music === 'string' && audio && audio.music && c.music in audio.music)) {
      throw ContentError(`${file}: covers[${i}].music is ${JSON.stringify(c.music)}, must be a tune of audio.json music`, file, `covers[${i}].music`);
    }
  });
}

function _checkArena(game, battle, battlePath, backdrops, backdropsPath) {
  const mode = game.battle === undefined ? 'menu' : game.battle;
  if (mode !== 'menu' && mode !== 'arena') {
    throw ContentError(`${GAME}: battle is ${JSON.stringify(game.battle)}, must be "menu" or "arena"`, GAME, 'battle');
  }
  const need = mode === 'arena';
  const bad = (file, field, v, what) => ContentError(`${file}: ${field} is ${JSON.stringify(v)}, ${what}`, file, field);
  const obj = (v, file, field) => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw bad(file, field, v, 'must be an object');
    return v;
  };
  const num = (v, file, field, lo, hi, what) => {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) throw bad(file, field, v, what);
    return v;
  };
  // a set of frames in one sheet (addendum A; addendum C: the foe's strike and recoil, Rowan's own): sheet, size [w, h], the
  // lists `need` (each a non-empty list of frame numbers) and `may` (the same when there), faces "left" or "right" when there
  const frameSet = (v, at, need, may) => {
    const F = obj(v, battlePath, at);
    if (typeof F.sheet !== 'string' || !F.sheet) throw bad(battlePath, at + '.sheet', F.sheet, 'must be a picture path');
    if (!Array.isArray(F.size) || F.size.length !== 2 || !F.size.every((n) => Number.isInteger(n) && n > 0)) throw bad(battlePath, at + '.size', F.size, 'must be [w, h] in whole pixels');
    for (const k of [...need, ...may]) {
      const list = F[k];
      if (list === undefined && may.includes(k)) continue;
      if (!Array.isArray(list) || !list.length || !list.every((n) => Number.isInteger(n) && n >= 0)) throw bad(battlePath, `${at}.${k}`, list, 'must be a list of frame numbers');
    }
    // the way the frames are drawn: the arena mirrors them to face the other side (addendum A, step 967)
    if (F.faces !== undefined && F.faces !== 'left' && F.faces !== 'right') throw bad(battlePath, at + '.faces', F.faces, 'must be "left" or "right"');
  };
  const B = battle || {};

  // battle.json arena: the round, the chance to run, the room and the hero's moves
  if (B.arena === undefined) {
    if (need) throw ContentError(`${battlePath}: arena is missing (game.json says "battle": "arena")`, battlePath, 'arena');
  } else {
    const A = obj(B.arena, battlePath, 'arena');
    num(A.round, battlePath, 'arena.round', 1.2, 1.5, 'must be a number of seconds from 1.2 to 1.5');
    if (A.flee !== undefined) num(A.flee, battlePath, 'arena.flee', 0, 1, 'must be a number from 0 to 1');
    const R = obj(A.room, battlePath, 'arena.room');
    for (const k of ['w', 'h', 'wall']) num(R[k], battlePath, 'arena.room.' + k, 1, Infinity, 'must be a number of pixels, at least 1');
    for (const k of ['hero', 'foe']) {
      const p = R[k], field = 'arena.room.' + k;
      if (!Array.isArray(p) || p.length !== 2 || !p.every((n) => typeof n === 'number' && Number.isFinite(n))) throw bad(battlePath, field, p, 'must be [x, y] in pixels');
      if (p[0] < R.wall || p[0] > R.w - R.wall || p[1] < R.wall || p[1] > R.h - R.wall) throw bad(battlePath, field, p, 'is inside a wall');
    }
    const H = obj(A.hero, battlePath, 'arena.hero');
    // addendum G: the knobs of the numbers from the D&D stats; speed and reach, when written, win over them
    let K;
    try { K = statKnobs(A.from_stats); } catch (e) { throw ContentError(`${battlePath}: arena.from_stats: ${e.message}`, battlePath, 'arena.from_stats'); }
    if (H.speed !== undefined) num(H.speed, battlePath, 'arena.hero.speed', Number.MIN_VALUE, Infinity, 'must be a number of pixels a second, more than 0');
    if (H.reach !== undefined) num(H.reach, battlePath, 'arena.hero.reach', ARENA_MIN_REACH, Infinity, `must be a number of pixels, at least ${ARENA_MIN_REACH}`);
    const heroReach = H.reach !== undefined ? H.reach : Math.round(5 * K.px_ft);
    num(H.swing, battlePath, 'arena.hero.swing', Number.MIN_VALUE, Infinity, 'must be a number of seconds, more than 0');
    // 10/12 review: the part of his swing where it lands and the roll falls (left out, 1: its end)
    if (H.strike !== undefined) num(H.strike, battlePath, 'arena.hero.strike', Number.MIN_VALUE, 1, 'must be a part of the swing, more than 0 and at most 1');
    // addendum B: Rowan's speed rating (feet), which sets each foe's pace; the least distance between the two bodies
    if (H.feet !== undefined) num(H.feet, battlePath, 'arena.hero.feet', Number.MIN_VALUE, Infinity, 'must be a speed in feet, more than 0');
    // Rowan's own fight frames (addendum C): ready, walk, wind-up, slash, hurt, drink
    // fight redesign step 1 (15 Dec): raise, chop and back (a critical), over (a natural 1), stumble (after it, or a swing at the air)
    if (H.frames !== undefined) frameSet(H.frames, 'arena.hero.frames', ['stand', 'walk', 'wind', 'strike', 'hurt', 'drink'], ['roll', 'raise', 'chop', 'back', 'over', 'stumble']);
    // his frames by weapon kind (10 Dec): kinds {kind: sheet}, weapons {item id: a kind of kinds}
    if (H.frames !== undefined && (H.frames.kinds !== undefined || H.frames.weapons !== undefined)) {
      const KD = obj(H.frames.kinds, battlePath, 'arena.hero.frames.kinds'), WP = obj(H.frames.weapons, battlePath, 'arena.hero.frames.weapons');
      for (const [k, v] of Object.entries(KD)) if (typeof v !== 'string' || !/\.png$/.test(v)) throw bad(battlePath, 'arena.hero.frames.kinds.' + k, v, 'must be a picture path');
      for (const [id, k] of Object.entries(WP)) if (!KD[k]) throw bad(battlePath, 'arena.hero.frames.weapons.' + id, k, 'must be one of frames.kinds');
    }
    // the dodge roll (addendum F): pixels and seconds, both more than 0; wait, seconds before the next roll, 0 or more
    if (A.dodge !== undefined) {
      const DG = obj(A.dodge, battlePath, 'arena.dodge');
      num(DG.px, battlePath, 'arena.dodge.px', Number.MIN_VALUE, Infinity, 'must be a number of pixels, more than 0');
      num(DG.time, battlePath, 'arena.dodge.time', Number.MIN_VALUE, 3, 'must be a number of seconds, more than 0 and at most 3');
      if (DG.wait !== undefined) num(DG.wait, battlePath, 'arena.dodge.wait', 0, 10, 'must be a number of seconds, 0 to 10');
    }
    // the roll's hold (addendum D): seconds, at least HOLD's 0.32 and at most 3
    if (A.hold !== undefined) num(A.hold, battlePath, 'arena.hold', 0.32, 6, 'must be a number of seconds from 0.32 to 6');   // 6: the dice tray's freeze (10 Dec)
    if (A.settle !== undefined) num(A.settle, battlePath, 'arena.settle', 0, 6, 'must be a number of seconds from 0 to 6');   // after a hit: the damage dice (10 Dec)
    // fight redesign step 1 (15 Dec): a hit's longer hold for its damage dice {first, next} and the hit-stop {base, per, most, crit}, seconds
    if (A.dice_hold !== undefined) {
      const DH = obj(A.dice_hold, battlePath, 'arena.dice_hold');
      for (const k of ['first', 'next']) num(DH[k], battlePath, 'arena.dice_hold.' + k, 0, 3, 'must be a number of seconds from 0 to 3');
    }
    if (A.hitstop !== undefined) {
      const HS = obj(A.hitstop, battlePath, 'arena.hitstop');
      for (const k of ['base', 'per', 'most', 'crit']) num(HS[k], battlePath, 'arena.hitstop.' + k, 0, 1, 'must be a number of seconds from 0 to 1');
    }
    if (A.space !== undefined && (num(A.space, battlePath, 'arena.space', 12, Infinity, 'must be a number of pixels, at least 12') >= heroReach)) {
      throw bad(battlePath, 'arena.space', A.space, `must be less than the hero's reach (${heroReach}), so the hero can reach a foe that has come up to him`);
    }
  }

  // battle.json moves: default (all fields) and one entry per monster id (any fields, over default)
  if (B.moves === undefined) {
    if (need) throw ContentError(`${battlePath}: moves is missing (game.json says "battle": "arena")`, battlePath, 'moves');
  } else {
    const M = obj(B.moves, battlePath, 'moves');
    for (const [id, m] of Object.entries(M)) {
      if (id === 'note') continue;
      const at = 'moves.' + id;
      obj(m, battlePath, at);
      // addendum G: every number may be left out (it comes from the foe's stats); one written wins
      const field = (k, lo, what) => {
        if (m[k] === undefined) return;
        num(m[k], battlePath, `${at}.${k}`, lo, Infinity, what);
      };
      field('speed', 0, 'must be a number of pixels a second, 0 or more');
      field('reach', ARENA_MIN_REACH, `must be a number of pixels, at least ${ARENA_MIN_REACH}`);
      for (const k of ['enter', 'tell', 'recover', 'bold']) field(k, Number.MIN_VALUE, 'must be a number of seconds, more than 0');
      // a foe's own time between strikes (addendum B): it wins over the pace from its speed
      if (m.round !== undefined) num(m.round, battlePath, `${at}.round`, Number.MIN_VALUE, Infinity, 'must be a number of seconds, more than 0');
      // addendum F: chase, true or false (it keeps coming during its tell); overreach, pixels its strike reaches beyond the reach
      if (m.chase !== undefined && typeof m.chase !== 'boolean') throw ContentError(`${battlePath}: ${at}.chase must be true or false (got ${JSON.stringify(m.chase)})`, battlePath, `${at}.chase`);
      if (m.overreach !== undefined) num(m.overreach, battlePath, `${at}.overreach`, 0, Infinity, 'must be a number of pixels, 0 or more');
      if (m.frames !== undefined) frameSet(m.frames, at + '.frames', ['walk', 'tell', 'hurt'], ['strike', 'recoil']);
      // the shape of its lunge (addendum C): arc, how high the picture rises on the way (below 0: it dips); lift, how far above
      // the ground it is always drawn (a flyer); room pixels, each 0 when left out
      if (m.lunge !== undefined) {
        const G = obj(m.lunge, battlePath, at + '.lunge');
        if (G.arc !== undefined) num(G.arc, battlePath, at + '.lunge.arc', -Infinity, Infinity, 'must be a number of pixels');
        if (G.lift !== undefined) num(G.lift, battlePath, at + '.lunge.lift', 0, Infinity, 'must be a number of pixels, 0 or more');
      }
    }
  }

  // the start spots: farther apart than twice the longest reach (the data check adds the enter time, rule 11)
  if (B.arena !== undefined && B.moves !== undefined) {
    const reaches = [B.arena.hero.reach !== undefined ? B.arena.hero.reach : Math.round(5 * statKnobs(B.arena.from_stats).px_ft), ...Object.entries(B.moves).filter(([id]) => id !== 'note').map(([, m]) => m.reach).filter((r) => r !== undefined)];
    const longest = Math.max(...reaches), [hx, hy] = B.arena.room.hero, [fx, fy] = B.arena.room.foe;
    if (Math.sqrt((fx - hx) * (fx - hx) + (fy - hy) * (fy - hy)) <= 2 * longest) {
      throw ContentError(`${battlePath}: arena.room's start spots are ${Math.round(Math.sqrt((fx - hx) ** 2 + (fy - hy) ** 2))} px apart, not more than twice the longest reach (${2 * longest} px)`, battlePath, 'arena.room');
    }
  }

  // backdrops.json arenas: default, one per biome, and bosses by monster id, each {picture}
  const D = backdrops || {};
  if (D.arenas === undefined) {
    if (need) throw ContentError(`${backdropsPath}: arenas is missing (game.json says "battle": "arena")`, backdropsPath, 'arenas');
    return;
  }
  const P = obj(D.arenas, backdropsPath, 'arenas');
  if (P.default === undefined && need) throw ContentError(`${backdropsPath}: arenas.default is missing (game.json says "battle": "arena")`, backdropsPath, 'arenas.default');
  const picture = (v, at) => {
    obj(v, backdropsPath, at);
    if (typeof v.picture !== 'string' || !v.picture) throw bad(backdropsPath, at + '.picture', v.picture, 'must be a picture path');
  };
  for (const [k, v] of Object.entries(P)) {
    if (k === 'note') continue;
    if (k === 'bosses') { for (const [id, b] of Object.entries(obj(v, backdropsPath, 'arenas.bosses'))) picture(b, 'arenas.bosses.' + id); continue; }
    picture(v, 'arenas.' + k);
  }
}

// The lists the engine reads first-true (core/story.js takes the first entry whose condition holds). In these, and in a person's
// talks, a later pack's entries go AHEAD of the earlier packs' (step 927): the later chapter's entry wins while its condition holds,
// and the earlier one's is the fallback. Every other list keeps pack order.
const FIRST_TRUE = ['places', 'journal', 'locks', 'lights', 'encounters', 'sounds'];

/**
 * Merge every pack into one. Start with a copy of the first pack, then each later pack in order.
 * Scalar keys (start, pack, chapter, title, ...): first pack wins.
 * Lists: concatenate, the later pack last; in a FIRST_TRUE list the later pack first. For flags, skip duplicates.
 * For other lists with id, error on duplicate.
 * Plain objects (talks, quests, texts, ...): merge by key. For talks, join the lists, the later pack's talks first.
 * For others, error on duplicate key.
 * Keys only in later packs: take as-is.
 * @param {Array<Object>} packs
 * @param {Array<Object>} packMeta
 * @returns {Object}
 */
function _mergePacks(packs, packMeta) {
  // Start with a deep copy of the first pack
  const merged = JSON.parse(JSON.stringify(packs[0]));

  for (let i = 1; i < packs.length; i++) {
    const later = packs[i];
    const laterPath = packMeta[i].file;

    for (const key of Object.keys(later)) {
      const laterVal = later[key];

      // Scalar keys or start: first pack wins
      if (key === 'start' || !Array.isArray(laterVal) && typeof laterVal !== 'object' || laterVal === null) {
        if (!merged.hasOwnProperty(key)) {
          merged[key] = laterVal;
        }
        continue;
      }

      // Lists
      if (Array.isArray(laterVal)) {
        if (!merged.hasOwnProperty(key)) {
          merged[key] = JSON.parse(JSON.stringify(laterVal));
          continue;
        }
        // flags: skip duplicates
        if (key === 'flags') {
          for (const item of laterVal) {
            if (!merged[key].includes(item)) {
              merged[key].push(item);
            }
          }
          continue;
        }
        // Other lists: join, but check for duplicate ids
        // A first-true list (step 927): the later pack's entries go ahead of what is joined so far, in their own order,
        // so that a later chapter's entry is tried first and the earlier one's is the fallback.
        const ahead = [];
        for (const item of laterVal) {
          if (item && typeof item === 'object' && item.id !== undefined) {
            const found = merged[key].find((m) => m && m.id === item.id) || ahead.find((m) => m && m.id === item.id);
            if (found) {
              throw ContentError(`${laterPath}: ${key} has the id "${item.id}", already in an earlier pack`, laterPath, key);
            }
          }
          if (FIRST_TRUE.includes(key)) ahead.push(JSON.parse(JSON.stringify(item)));
          else merged[key].push(JSON.parse(JSON.stringify(item)));
        }
        if (ahead.length) merged[key] = ahead.concat(merged[key]);
        continue;
      }

      // Plain objects (talks, quests, texts, scenes, doors, ...
      if (typeof laterVal === 'object' && laterVal !== null) {
        if (!merged.hasOwnProperty(key)) {
          merged[key] = JSON.parse(JSON.stringify(laterVal));
          continue;
        }
        // talks: join the lists, a person's talks from the later pack ahead of the joined ones (step 927: first-true)
        if (key === 'talks') {
          for (const person of Object.keys(laterVal)) {
            if (!merged[key].hasOwnProperty(person)) {
              merged[key][person] = JSON.parse(JSON.stringify(laterVal[person]));
            } else {
              merged[key][person] = JSON.parse(JSON.stringify(laterVal[person])).concat(merged[key][person]);
            }
          }
          continue;
        }
        // Other objects: merge by key, error on duplicate
        for (const id of Object.keys(laterVal)) {
          if (merged[key].hasOwnProperty(id)) {
            throw ContentError(`${laterPath}: ${key} has the id "${id}", already in an earlier pack`, laterPath, key);
          }
          merged[key][id] = JSON.parse(JSON.stringify(laterVal[id]));
        }
        continue;
      }
    }
  }

  return merged;
}

// Put a file's list of item records into the table; a record without an id cannot be found again, so it is an error.
function _addItems(items, list, path, field) {
  if (!Array.isArray(list)) throw ContentError(`${path}: ${field} is not a list`, path, field);
  list.forEach((item, i) => {
    if (!item || typeof item.id !== 'string' || !item.id) throw ContentError(`${path}: ${field}.${i} has no id`, path, `${field}.${i}.id`);
    items[item.id] = item;
  });
}

/**
 * Load a JSON file via getJson, wrapping errors as ContentError.
 * @param {function(string): Promise<*>} getJson
 * @param {string} path
 * @returns {Promise<*>}
 */
async function _load(getJson, path) {
  try {
    return await getJson(path);
  } catch (e) {
    throw ContentError('cannot load "' + path + '"', path, null);
  }
}

/**
 * Check a loaded file has its version key set to 1.
 * @param {*} data
 * @param {string} path
 * @param {string} key
 */
function _checkVersion(data, path, key) {
  if (!data || data[key] !== 1) {
    throw ContentError(`${path}: ${key} is ${JSON.stringify(data && data[key])}, must be 1`, path, key);
  }
}

import { parseMap, placeOf } from './tiled.js';
import { checkPack, unknownNames } from './schema-check.js';
import { setChapters } from './cond.js';
import { SAVE_VERSION, badRenames } from './store.js';
import { knobs as statKnobs } from './arena-stats.js';

/**
 * Resolve a path relative to the map file's folder (data/maps/).
 * Each ".." drops one folder level from "data/maps".
 * @param {string} relPath
 * @returns {string}
 */
function resolvePath(relPath) {
  const parts = relPath.split('/');
  const result = 'data/maps'.split('/'); // start in the map file's folder: "room.png" is data/maps/room.png
  for (const part of parts) {
    if (part === '..') {
      if (result.length > 0) result.pop();
    } else if (part !== '.' && part !== '') {
      result.push(part);
    }
  }
  return result.join('/');
}

/**
 * Load a map by id, caching it in content.maps.
 * @param {Object} content
 * @param {string} id
 * @param {function(string): Promise<*>} getJson
 * @returns {Promise<Object>}
 */
export async function loadMap(content, id, getJson) {
  // Return cached map if already loaded
  if (content.maps[id]) return content.maps[id];

  // Check id is listed in game.maps
  if (!content.game.maps.includes(id)) {
    throw ContentError(`data/game.json: maps does not list "${id}"`, 'data/game.json', 'maps');
  }

  const path = 'data/maps/' + id + '.tmj';

  // Read the map file
  let tmj;
  try {
    tmj = await getJson(path);
  } catch (e) {
    throw ContentError('cannot load "' + path + '"', path, null);
  }

  // Parse it
  let map;
  try {
    map = parseMap(tmj);
  } catch (e) {
    throw ContentError(path + ': ' + e.message, path, null);
  }

  // Validate id matches
  if (map.id !== id) {
    throw ContentError(`${path}: id is "${map.id}", not "${id}"`, path, 'id');
  }

  // The map's ways (step 938, design door-conditions D5): every `shut` id is a line of data/texts.json `shut`, and an exit's own
  // `to` agrees with the pack gate's `to` for that exit when both give one; so a broken way stops here, not at the first walk.
  const shutLines = (content.texts && content.texts.shut) || {};
  for (const [kind, key] of [['door', 'doors'], ['exit', 'exits'], ['block', 'blocks']]) {
    for (const [name, obj] of Object.entries(map[key] || {})) {
      if (obj.shut && typeof shutLines[obj.shut] !== 'string') {
        throw ContentError(`${path}: ${kind} "${name}" has shut "${obj.shut}", not a line of data/texts.json shut`, path, 'shut');
      }
    }
  }
  const gates = (content.pack && content.pack.gates) || [];
  for (const [name, exit] of Object.entries(map.exits || {})) {
    if (!exit.to) continue;
    const gate = gates.find((g) => g.map === id && g.exit === name);
    if (gate && gate.to && gate.to !== exit.to) {
      throw ContentError(`${path}: exit "${name}" has to "${exit.to}", but the story's gate sends it to "${gate.to}"`, path, 'to');
    }
  }

  // Resolve image paths relative to data/maps/
  if (map.ground) {
    map.ground = resolvePath(map.ground);
  }
  if (map.over) {
    map.over = resolvePath(map.over);
  }

  content.maps[id] = map;
  return map;
}

/**
 * Resolve a place reference like "map#name" to {map, x, y, facing}.
 * @param {Object} content
 * @param {string} ref
 * @returns {{map:string, x:number, y:number, facing:string}}
 */
export function resolve(content, ref) {
  const hashIdx = ref.indexOf('#');
  if (hashIdx < 0) {
    throw new Error('no place in ref "' + ref + '"');
  }

  const mapName = ref.slice(0, hashIdx);
  const name = ref.slice(hashIdx + 1);

  const map = content.maps[mapName];
  if (!map) {
    throw new Error('map not loaded: "' + mapName + '"');
  }

  const { x, y, facing } = placeOf(map, name);
  return { map: mapName, x, y, facing };
}

/**
 * checkWorld(world, game, layouts, file): the world file of the map on X (design map-screen), named in game.json files.world.
 * Throws a ContentError naming the field. world 1; name; grid [w, h] whole numbers 1-16; picture, grey (paths); cell [w, h] whole
 * numbers 1-320; areas: every cell of the grid exactly once, each id lower case with hyphens, `at` [x, y] inside the grid, a name;
 * `map` (optional) a map of game.json maps; `rooms` (optional) map id -> a door or spot name on `map`, or "self"; a name other
 * than "self" needs the area's `map`; no map in two areas. layouts.worldmap must be there with it.
 * Whether each door or spot is on its map is for test/data-check.mjs, which reads the maps (no map is read here).
 */
export function checkWorld(world, game, layouts, file = 'data/world.json') {
  const bad = (field, v, why) => ContentError(`${file}: ${field} is ${JSON.stringify(v)}: ${why}`, file, field);
  const isObj = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
  const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  const pair = (v, lo, hi) => Array.isArray(v) && v.length === 2 && whole(v[0], lo, hi) && whole(v[1], lo, hi);
  const words = (v) => typeof v === 'string' && v.trim().length > 0;
  if (!isObj(world) || world.world !== 1) throw bad('world', isObj(world) ? world.world : world, 'must be 1');
  if (!words(world.name)) throw bad('name', world.name, 'must be words');
  if (!pair(world.grid, 1, 16)) throw bad('grid', world.grid, 'must be [w, h], whole numbers 1-16');
  for (const k of ['picture', 'grey']) if (!words(world[k])) throw bad(k, world[k], 'must be a picture path');
  if (!pair(world.cell, 1, 320)) throw bad('cell', world.cell, 'must be [w, h], whole numbers 1-320');
  if (!isObj(world.areas)) throw bad('areas', world.areas, 'must be an object of areas by id');
  const [W, H] = world.grid, cells = new Map(), owner = new Map(), maps = Array.isArray(game.maps) ? game.maps : [];
  const own = (id, m, field) => {
    if (!maps.includes(m)) throw bad(field, m, 'is not a map of data/game.json maps');
    if (owner.has(m)) throw bad(field, m, `is already in the area "${owner.get(m)}"`);
    owner.set(m, id);
  };
  for (const [id, a] of Object.entries(world.areas)) {
    const f = 'areas.' + id;
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) throw bad(f, id, 'an area id is lower case letters, digits and hyphens');
    if (!isObj(a)) throw bad(f, a, 'must be an object');
    if (!pair(a.at, 0, 15) || a.at[0] >= W || a.at[1] >= H) throw bad(f + '.at', a.at, `must be [x, y] inside the ${W} x ${H} grid`);
    const key = a.at.join(',');
    if (cells.has(key)) throw bad(f + '.at', a.at, `is the cell of "${cells.get(key)}" too`);
    cells.set(key, id);
    if (!words(a.name)) throw bad(f + '.name', a.name, 'must be words');
    if (a.map !== undefined) own(id, a.map, f + '.map');
    if (a.rooms !== undefined) {
      if (!isObj(a.rooms)) throw bad(f + '.rooms', a.rooms, 'must be an object: map id -> a door or spot name, or "self"');
      for (const [m, where] of Object.entries(a.rooms)) {
        if (!words(where)) throw bad(`${f}.rooms.${m}`, where, 'must be a door or spot name, or "self"');
        if (where !== 'self' && a.map === undefined) throw bad(`${f}.rooms.${m}`, where, 'is shown on the area\'s map, but the area has no map');
        own(id, m, `${f}.rooms.${m}`);
      }
    }
  }
  if (cells.size !== W * H) throw bad('areas', cells.size, `holds ${cells.size} cells; the ${W} x ${H} grid needs every one of its ${W * H}`);
  if (!isObj(layouts) || !isObj(layouts.worldmap)) {
    throw ContentError(`data/layouts.json: worldmap is missing: a game with a world file (${file}) needs the map page\'s look`, 'data/layouts.json', 'worldmap');
  }
}

export { ContentError, loadContent };
