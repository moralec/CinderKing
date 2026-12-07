// systems/arena.js — the arena's screen (design action-battle, piece 5; card V2AS). core/arena.js keeps the rules and the state;
// this file builds its input from the game's data, draws the fight, turns the frames' time into fixed steps of 1/60 s, reads the
// keys and draws what each step's events say. The engine names no foe or place: every number and picture is in the game folder
// (battle.json arena and moves, backdrops.json arenas, layouts.json arena, texts.json battle).
// What it copies: Solarus's hero and enemy states (free, sword swinging; walk to the hero, attack, recover) as core/arena.js
// already does; nothing of Solarus's or Tuxemon's code (both GPLv3; the engine is MIT).
import { newArena, step, canPause, BODY } from '../core/arena.js';
import { outfit } from '../core/hero.js';
import { remove } from '../core/bag.js';
import { potionList } from './battle.js';

// Time is kept in sixtieths of a microsecond, so one step (1/60 s) is a whole 1 000 000 and frames of 1/60 s and 1/30 s are whole
// numbers of steps (in whole microseconds a 1/30 s frame, 33 333, falls short of two steps). At most 4 steps run in one frame (a long
// frame, a stall); the time beyond them is dropped, so the fight never races to catch up.
const STEP_UNITS = 1000000;
const MAX_STEPS = 4;
const SHOW = 7;          // the last steps of a hold (a.hold from 7 down to 1) show the real d20 and the word
const WALK_EVERY = 8;    // steps between two walk frames
const BOB_EVERY = 15;    // steps between the two heights of a still portrait

/**
 * The newArena input for a fight, from the game's data (design action-battle, piece 5). Pure.
 * spec: {foeId, foe (the SRD monster), hero: {hp, maxHp, ac, attack, damage}, dice, boss, backdrop}.
 * Both sides take battle.json arena.round; the foe's moves are moves.default with moves[foeId] over it, field by field, without
 * `frames`; the picture is arenas.bosses[foeId], else arenas[backdrop], else arenas.default.
 * @returns {{input: object, picture: string, frames: object|null}}
 */
export function arenaInput(content, spec) {
  const A = content.battle.arena, M = content.battle.moves, AR = content.backdrops.arenas;
  if (!A || !M || !M.default || !AR || !AR.default) {
    throw new Error('no arena data: battle.json arena and moves.default, backdrops.json arenas.default');
  }
  const { frames, ...moves } = { ...M.default, ...(M[spec.foeId] || {}) };
  const own = (k) => k && k !== 'bosses' && k !== 'note' && AR[k] ? AR[k] : null;
  const picture = (AR.bosses && AR.bosses[spec.foeId]) || own(spec.backdrop) || AR.default;
  const input = {
    room: { ...A.room },
    hero: { ...spec.hero, moves: { ...A.hero, round: A.round } },
    foe: { hp: spec.foe.hp, ac: spec.foe.ac, attacks: spec.foe.attacks, moves: { ...moves, round: A.round } },
    dice: spec.dice,
    boss: !!spec.boss,
  };
  if (A.flee !== undefined) input.flee = A.flee;
  return { input, picture: picture.picture, frames: frames || null };
}

/**
 * createArena(engine) -> {open(spec), update(ms), stepN(n, keys), view(), winNow(), close()}
 * open(spec): draws the fight and resolves with 'won', 'lost' or 'fled' when it is over (the screen stays until close()).
 * update(ms): every frame (main.js), the frame's time: the steps it holds, at most 4. stepN(n, keys): the test hook's stepping.
 * B opens the options (Item, and Run unless the foe is a boss) when core/arena.js canPause says so; the fight waits while they are
 * open (design action-battle, "The B menu", step 963). winNow(): a test set-up, the foe falls at once.
 */
export function createArena(engine) {
  const content = engine.content, cast = content.cast, L = content.layouts.arena, T = content.texts.battle;
  const parts = engine.pages.parts;
  let a = null, done = null, frames = null, foeSize = null, portrait = null;
  let h = {};             // the handles
  let log = [], lastRoll = null;
  let units = 0, press = false, manual = false;
  let die = null;         // {e: the roll, text: its word, face and label: the two texts}; shown while the roll's hold lasts
  let floats = [];        // {handle, left, x, y}
  let drinking = false, moved = 0, last = null;
  let dice = null;        // the fight's own dice (the spec's): a draught's heal is rolled on them
  let pending = {};       // a drink (its heal) or a run chosen in the B menu, for the next step that runs
  let menu = null;        // the B menu while it is open: {panel, list, rows, potions: null | {list, ids}, note}
  let helping = false;    // the (i) help is open: nothing steps
  let foeName = '';       // the foe's name, for its panel

  const ink = (s) => parseInt(String(s).slice(1), 16);
  // Where the room is on the screen (design action-battle, addendum A): its top left at layouts.arena.at, drawn at
  // layouts.arena.zoom screen pixels a room pixel; left out, the screen's (0, 0) and 1, as before.
  const AT = L.at || [0, 0], ZOOM = L.zoom || 1, PIC = L.picture_at || AT;
  const sx = (x) => AT[0] + x * ZOOM, sy = (y) => AT[1] + y * ZOOM;
  const fs = () => (frames ? 1 : L.foe.scale) * ZOOM;
  // a body's centre is its (x, y) in the room; its sprite is drawn with its feet on the screen spot of the body's foot
  function heroAt() {
    const s = L.hero.scale * ZOOM;
    return [Math.round(sx(a.hero.x) - cast.frame.w * s / 2), Math.round(sy(a.hero.y + BODY / 2) - cast.frame.feet * s)];
  }
  function foeAt() {
    const s = fs(), [w, hh] = foeSize, bob = portrait !== null && a.foe.state !== 'dead' ? (Math.floor(a.steps / BOB_EVERY) % 2) * 2 * ZOOM : 0;
    return [Math.round(sx(a.foe.x) - w * s / 2), Math.round(sy(a.foe.y + BODY / 2) - hh * s) - bob];
  }
  // a text's spot: the body's screen spot plus the layout's offset (screen pixels)
  const textAt = (on, off) => [Math.round(sx(on.x) + off[0]), Math.round(sy(on.y) + off[1])];
  // a foe with frames faces Rowan: mirrored when he is on the other side from the way its frames are drawn (frames.faces)
  function foeFlip() {
    if (!frames || !frames.faces) return false;
    return (a.hero.x < a.foe.x ? 'left' : 'right') !== frames.faces;
  }

  async function open(spec) {
    if (a) throw new Error('an arena fight is already open');
    const built = arenaInput(content, spec);
    a = newArena(built.input);
    frames = built.frames; log = []; lastRoll = null;
    units = 0; press = false; manual = false; die = null; floats = []; drinking = false; moved = 0; last = { x: a.hero.x, y: a.hero.y };
    dice = spec.dice; pending = {}; menu = null; helping = false;
    const layer = L.layer;
    await engine.screen.loadImage(built.picture, built.picture);
    h.picture = engine.draw.image(layer, built.picture, PIC[0], PIC[1]);
    // Rowan, in his outfit's sheet, standing towards the foe
    const sheet = cast.hero.sheets[outfit(engine.state.hero, content.items, cast)];
    await engine.screen.loadSheet(sheet, sheet, cast.frame.w, cast.frame.h);
    h.heroSheet = sheet;
    h.hero = engine.draw.sprite(layer, sheet, cast.frame.stand[a.hero.face], ...heroAt(), { scale: L.hero.scale * ZOOM });
    // the foe: its frames (battle.json moves.<id>.frames), else its still portrait, bobbing 2 px
    if (frames) {
      await engine.screen.loadSheet(frames.sheet, frames.sheet, frames.size[0], frames.size[1]);
      foeSize = frames.size; portrait = null;
      h.foe = engine.draw.sprite(layer, frames.sheet, frames.walk[0], ...foeAt(), ZOOM === 1 && !foeFlip() ? undefined : { scale: fs(), flip: foeFlip() });
    } else {
      const P = content.battle.portraits, e = P.monsters[spec.foeId];
      if (!e) throw new Error('no portrait: "' + spec.foeId + '"');
      await engine.screen.loadSheet(P.sheet, P.sheet, P.size, P.size);
      foeSize = [P.size, P.size]; portrait = e.frame;
      h.foe = engine.draw.sprite(layer, P.sheet, e.frame, ...foeAt(), { scale: fs() });
    }
    // the HP panels (layouts.arena.panels, addendum A): Rowan's name and HP numbers, the foe's name; under the bars
    foeName = (spec.foe && spec.foe.name) || spec.foeId;
    const PN = L.panels || {};
    // the panels' words in layouts.arena.inks.text (the pages' own ink is made for their light panels)
    if (PN.hero) {
      h.heroPanel = parts.panel(engine, PN.hero.panel, { layer });
      h.heroName = parts.label(engine, PN.hero.name, cast.hero.name, { layer, ink: L.inks.text });
      h.heroHp = parts.label(engine, PN.hero.hp, `${a.hero.hp}/${a.hero.maxHp}`, { layer, right: true, ink: L.inks.text });
    }
    if (PN.foe) {
      h.foePanel = parts.panel(engine, PN.foe.panel, { layer });
      h.foeName = parts.label(engine, PN.foe.name, foeName, { layer, ink: L.inks.text });
    }
    h.heroBar = parts.bar(engine, L.bars.hero, a.hero.hp, a.hero.maxHp, L.inks.hp, { layer });
    h.foeBar = parts.bar(engine, L.bars.foe, a.foe.hp, a.foe.maxHp, L.inks.hp, { layer });
    // named 'battle', as the menu battle's mode is, so what looks for that name keeps working
    h.mode = { name: 'battle', press(action) {
      if (menu) return menuKey(action);
      if (action === 'a') press = true;
      else if (action === 'b') openMenu();
    } };
    engine.input.push(h.mode);
    const ended = new Promise((resolve) => { done = resolve; });
    // the (i) help, once, on the first arena fight: before the first step, and nothing steps until it is closed (design: the data)
    const seen = engine.state.seen;
    if (!(seen.ids && seen.ids.includes('help:arena'))) {
      const help = T.controls_help;
      helping = true;
      await engine.talk.say(help.pages, null, null, { help: help.help });
      if (!seen.ids) seen.ids = [];
      if (!seen.ids.includes('help:arena')) seen.ids.push('help:arena');
      helping = false;
    }
    return ended;
  }

  /** The B menu (design action-battle, "The B menu"): it opens only when the rules allow a pause (canPause: Rowan free, no tell,
   *  no hold); Item and, unless the foe is a boss, Run, from texts.json battle. */
  function openMenu() {
    if (!a || a.over || helping || !canPause(a)) return;
    const M = L.menu, rows = a.boss ? [T.item] : [T.item, T.run];
    const panel = parts.panel(engine, M.panel, { layer: L.layer });
    const list = parts.list(engine, M.list, rows, { gap: M.gap, layer: L.layer });
    menu = { panel, list, rows, potions: null, note: null };
  }

  function closeMenu() {
    if (!menu) return;
    if (menu.potions) menu.potions.list.destroy();
    if (menu.note) menu.note.destroy();
    menu.list.destroy(); menu.panel.destroy();
    menu = null;
  }

  /** A draught from the bag: its heal rolled on the fight's dice, and it leaves the bag. */
  function quaff(id) {
    const heal = dice.roll(content.items[id].effect.heal);
    remove(engine.state, id, 1);
    return heal;
  }

  function menuKey(action) {
    const P = menu.potions;
    if (P) {
      if (action === 'up' || action === 'down') P.list.move(action === 'up' ? -1 : 1);
      else if (action === 'b') { P.list.destroy(); menu.potions = null; }
      else if (action === 'a') { pending.drink = quaff(P.ids[P.list.index()]); closeMenu(); }
      return;
    }
    if (action === 'up' || action === 'down') { menu.list.move(action === 'up' ? -1 : 1); return; }
    if (action === 'b') { closeMenu(); return; }
    if (action !== 'a') return;
    const row = menu.rows[menu.list.index()];
    if (row === T.run) { pending.run = true; closeMenu(); return; }
    // Item: the bag's draughts (the menu battle's list, shared), or the words for none; the menu stays
    const ids = potionList(engine.state, content.items);
    if (menu.note) { menu.note.destroy(); menu.note = null; }
    if (ids.length === 0) { menu.note = parts.label(engine, L.menu.note, T.none, { layer: L.layer }); return; }
    const rows = ids.map((id) => content.items[id].name + ' x' + engine.state.bag[id]);
    menu.potions = { ids, list: parts.list(engine, L.menu.potions, rows, { gap: L.menu.gap, layer: L.layer }) };
  }

  /** The keys of the step that runs now: the arrows held, and A when it was pressed since the last step that ran. */
  function keysNow() {
    const d = (k) => !!(engine.input.down && engine.input.down(k));
    const keys = { dx: (d('right') ? 1 : 0) - (d('left') ? 1 : 0), dy: (d('down') ? 1 : 0) - (d('up') ? 1 : 0), a: press };
    if (pending.drink !== undefined) keys.drink = pending.drink;
    if (pending.run) keys.run = true;
    press = false; pending = {};
    return keys;
  }

  function update(ms) {
    // nothing steps until open() has drawn the fight (h.mode is pushed last): its pictures load over several frames
    if (!a || !h.mode || a.over || manual || helping || menu) return;
    if (!Number.isFinite(ms) || ms < 0) throw new Error('bad frame time: ' + JSON.stringify(ms));
    units += Math.round(ms * 60000);
    for (let n = 0; n < MAX_STEPS && units >= STEP_UNITS && !a.over; n++) {
      units -= STEP_UNITS;
      one(keysNow());
    }
    if (units >= STEP_UNITS) units %= STEP_UNITS;
  }

  /** The test hook's stepping (design: actions.arenaStep): from the first call on, the frames no longer step this fight. dx and dy
   *  hold for all n steps; a, drink and run apply to the first step only. drink is an item id from the bag: as in the B menu, its
   *  heal is rolled on the fight's dice and it leaves the bag. drink and run throw, taking no step, when the rules allow no pause;
   *  everything throws while the (i) help or the B menu is open. The events of every step, in order. */
  function stepN(n, keys) {
    if (!a) throw new Error('no arena fight is open');
    if (!h.mode) throw new Error('the arena fight is still opening');
    if (!Number.isInteger(n) || n < 1) throw new Error('bad step count: ' + JSON.stringify(n));
    if (helping) throw new Error('the (i) help is open');
    if (menu) throw new Error('the B menu is open');
    const k = keys || {}, all = [];
    if ((k.drink !== undefined || k.run) && !canPause(a)) throw new Error('no pause now: ' + (k.run ? 'run' : 'drink') + ' refused');
    let heal;
    if (k.drink !== undefined) {
      const item = content.items[k.drink];
      if (!item || !(engine.state.bag[k.drink] > 0) || !potionList(engine.state, content.items).includes(k.drink)) {
        throw new Error('not a draught in the bag: ' + JSON.stringify(k.drink));
      }
      heal = quaff(k.drink);
    }
    manual = true;
    for (let i = 0; i < n && !a.over; i++) {
      const ks = { dx: k.dx || 0, dy: k.dy || 0 };
      if (i === 0) {
        if (k.a) ks.a = true;
        // a drink or a run chosen in the B menu goes with the next step, as it does with the frames
        if (heal !== undefined) ks.drink = heal; else if (pending.drink !== undefined) ks.drink = pending.drink;
        if (k.run || pending.run) ks.run = true;
        pending = {};
      }
      all.push(...one(ks));
    }
    return all;
  }

  /** One step: the rules move, then the screen follows the state and the events. */
  function one(keys) {
    const ev = step(a, keys);
    for (const e of ev) told(e);
    draw();
    if (a.over && done) { const d = done; done = null; d(a.over); }
    return ev;
  }

  function float(text, x, y, colour) {
    const t = engine.text.write(L.layer, Math.round(x), Math.round(y), text, { ink: colour });
    floats.push({ handle: t, left: L.float.life, x, y });
  }

  function told(e) {
    if (e.kind === 'roll') {
      lastRoll = e;
      log.push(`${e.by} d20 ${e.d20} ${e.crit ? 'crit' : e.hit ? 'hit' : 'miss'}${e.hit ? ' ' + e.dmg : ''}`);
      const on = e.by === 'hero' ? a.foe : a.hero, word = e.crit ? T.crit : e.hit ? T.hit : T.miss;
      if (die) { die.face.destroy(); die.label.destroy(); }
      die = { e, text: word,
        face: engine.text.write(L.layer, ...textAt(on, L.die.at), '', { ink: L.inks.die }),
        label: engine.text.write(L.layer, ...textAt(on, L.label.at), '', { ink: L.inks[e.crit ? 'crit' : e.hit ? 'hit' : 'miss'] }) };
    } else if (e.kind === 'hurt') {
      const on = e.who === 'hero' ? a.hero : a.foe;
      float(String(e.dmg), ...textAt(on, L.float.at), L.inks[e.crit ? 'crit' : 'dmg']);
      (e.who === 'hero' ? h.heroBar : h.foeBar).set(e.hp, on.maxHp);
      if (e.who === 'hero' && h.heroHp) h.heroHp.set(`${e.hp}/${on.maxHp}`);
    } else if (e.kind === 'drink') {
      drinking = true;
      float('+' + e.heal, ...textAt(a.hero, L.float.at), L.inks.heal);
      h.heroBar.set(e.hp, a.hero.maxHp);
      if (h.heroHp) h.heroHp.set(`${e.hp}/${a.hero.maxHp}`);
    } else if (e.kind === 'swing' || e.kind === 'short') {
      if (h.slash) h.slash.destroy();
      const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[a.hero.face];
      // in room pixels, then onto the screen: the slash grows with the zoom
      const len = L.slash.len, w = dx ? len : 2, hh = dy ? len : 2;
      const x = a.hero.x + dx * (BODY / 2 + len / 2) - w / 2, y = a.hero.y + dy * (BODY / 2 + len / 2) - hh / 2;
      h.slash = engine.draw.rect(L.layer, Math.round(sx(x)), Math.round(sy(y)), w * ZOOM, hh * ZOOM, ink(L.inks.slash), 1);
    }
  }

  /** The screen as the state is: positions, frames, blinks, the tell, the tints, the die and the floating numbers. */
  function draw() {
    const H = a.hero, F = a.foe;
    // Rowan: walking frames while he moves, else standing; blinking after a hit
    const walking = H.x !== last.x || H.y !== last.y;
    last = { x: H.x, y: H.y };
    if (walking) moved++;
    const walk = cast.frame.walk[H.face];
    h.hero.frame(walking ? walk[Math.floor(moved / WALK_EVERY) % walk.length] : cast.frame.stand[H.face]);
    h.hero.move(...heroAt());
    h.hero.show(H.blink === 0 || Math.floor(H.blink / 4) % 2 === 0);
    // the tint over Rowan: red while he blinks from a hit, blue while he drinks
    if (H.state !== 'still') drinking = false;
    const tint = drinking ? L.inks.drink : H.blink > 0 ? L.inks.hurt : null;
    if (h.tint) { h.tint.destroy(); h.tint = null; }
    if (tint) {
      const [x, y] = heroAt(), s = L.hero.scale * ZOOM;
      h.tint = engine.draw.rect(L.layer, x, y, cast.frame.w * s, cast.frame.h * s, ink(tint), L.tint);
    }
    // the slash lasts while he swings
    if (h.slash && H.state !== 'swing') { h.slash.destroy(); h.slash = null; }
    // the foe: its frames by state, or the portrait bobbing; blinking after a hit; "!" over it during its tell
    if (frames) {
      const list = F.state === 'tell' ? frames.tell : F.blink > 0 ? frames.hurt : frames.walk;
      h.foe.frame(list[Math.floor(a.steps / WALK_EVERY) % list.length]);
      if (frames.faces && h.foe.flip) h.foe.flip(foeFlip());
    }
    h.foe.move(...foeAt());
    h.foe.show(F.state !== 'dead' && (F.blink === 0 || Math.floor(F.blink / 4) % 2 === 0));
    if (F.state === 'tell' && !h.tell) h.tell = engine.text.write(L.layer, ...textAt(F, L.tell.at), L.tell.text, { ink: L.inks.tell });
    if (h.tell) { if (F.state !== 'tell') { h.tell.destroy(); h.tell = null; } else h.tell.move(...textAt(F, L.tell.at)); }
    // the die tumbles over the target during the hold (its faces from the looks dice), then shows the real d20 and the word
    if (die) {
      if (a.hold === 0) { die.face.destroy(); die.label.destroy(); die = null; }
      else if (a.hold > SHOW) {
        const looks = engine.looks || { int: (n) => Math.floor(Math.random() * n) };
        die.face.set(String(looks.int(20) + 1));
      } else { die.face.set(String(die.e.d20)); die.label.set(die.text); }
    }
    // floating numbers rise and go
    for (const f of floats) {
      f.left--;
      f.handle.move(Math.round(f.x), Math.round(f.y - L.float.rise * (1 - f.left / L.float.life)));
      if (f.left <= 0) f.handle.destroy();
    }
    floats = floats.filter((f) => f.left > 0);
  }

  function view() {
    if (!a) return null;
    const side = (s) => ({ x: s.x, y: s.y, hp: s.hp, maxHp: s.maxHp, state: s.state });
    return { steps: a.steps, hold: a.hold, over: a.over, canPause: canPause(a), boss: a.boss, menu: !!menu, help: helping,
      hero: { ...side(a.hero), face: a.hero.face }, foe: { ...side(a.foe), bold: a.foe.bold }, log: [...log], lastRoll };
  }

  /** A test set-up (hook.js actions.winBattle, through systems/battle.js win()): the foe falls at once and the fight ends 'won'.
   *  False when no fight is open or it is already over. */
  function winNow() {
    if (!a || a.over) return false;
    closeMenu();
    a.foe.hp = 0; a.foe.state = 'dead'; a.over = 'won';
    told({ kind: 'over', result: 'won' });
    if (last) draw();
    if (done) { const d = done; done = null; d('won'); }
    return true;
  }

  /** Take the screen down (the caller ends the fight: card V2AM). */
  function close() {
    if (!a) return;
    closeMenu();
    for (const k of Object.keys(h)) if (h[k] && typeof h[k].destroy === 'function') h[k].destroy();
    if (die) { die.face.destroy(); die.label.destroy(); die = null; }
    for (const f of floats) f.handle.destroy();
    floats = [];
    if (engine.input.top() === h.mode) engine.input.pop(h.mode);
    h = {}; a = null; done = null;
  }

  return { open, update, stepN, view, winNow, close, active: () => !!a };
}
