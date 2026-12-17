// systems/arena.js — the arena's screen (design action-battle, piece 5; card V2AS). core/arena.js keeps the rules and the state;
// this file builds its input from the game's data, draws the fight, turns the frames' time into fixed steps of 1/60 s, reads the
// keys and draws what each step's events say. The engine names no foe or place: every number and picture is in the game folder
// (battle.json arena and moves, backdrops.json arenas, layouts.json arena, texts.json battle).
// What it copies: Solarus's hero and enemy states (free, sword swinging; walk to the hero, attack, recover) as core/arena.js
// already does; nothing of Solarus's or Tuxemon's code (both GPLv3; the engine is MIT). The look of a blow (fight redesign step 1,
// 15 Dec) copies Capcom's D&D arcade games (Tower of Doom, Shadow over Mystara): blade trails, a freeze on contact, a heavier hit
// looking heavier, a critical with its own move; looks only, inside the SRD's numbers.
import { newArena, step, canPause, BODY, HOLD } from '../core/arena.js';
import { makeLatch } from '../core/arena-input.js';
import { tween } from '../core/tween.js';
import { arenaInput } from '../core/arena-input.js';
import { outfit } from '../core/hero.js';
import { remove } from '../core/bag.js';
import { potionList } from './battle.js';
import { rows as wrap } from '../core/textfit.js';
import { colour } from '../core/colour.js';
import { STEP } from '../core/dirs.js';
import { blowOf, needOf } from '../core/blow.js';

// Time is kept in sixtieths of a microsecond, so one step (1/60 s) is a whole 1 000 000 and frames of 1/60 s and 1/30 s are whole
// numbers of steps (in whole microseconds a 1/30 s frame, 33 333, falls short of two steps). At most 4 steps run in one frame (a long
// frame, a stall); the time beyond them is dropped, so the fight never races to catch up.
const STEP_UNITS = 1000000;
const MAX_STEPS = 4;
const SHOW = 7;          // the last steps of a hold (a.hold from 7 down to 1) show the real d20 and the word
const WALK_EVERY = 8;    // steps between two walk frames
const BOB_EVERY = 15;    // steps between the two heights of a still portrait
const RECOIL = 15;       // steps the foe shows its recoil frames after its lunge (0.25 s; addendum C)
const WIND = 0.4;        // the part of Rowan's swing that shows his wind-up frames (addendum C)

// arenaInput is pure and lives in core/arena-input.js (engine audit C1, 13 Dec: tools/arena/sim.mjs no longer imports the screen);
// re-exported here for the callers that knew it from this file.
export { arenaInput };

/**
 * createArena(engine) -> {open(spec), update(ms), stepN(n, keys), view(), winNow(), reward(gains), close()}
 * open(spec): draws the fight and resolves with 'won', 'lost' or 'fled' when it is over (the screen stays until close()).
 * update(ms): every frame (main.js), the frame's time: the steps it holds, at most 4. stepN(n, keys): the test hook's stepping.
 * B opens the options (Item, and Run unless the foe is a boss) when core/arena.js canPause says so; the fight waits while they are
 * open (design action-battle, "The B menu", step 963). winNow(): a test set-up, the foe falls at once.
 * reward(gains) (addendum D): the win's show, after open() resolved 'won', before close(); see reward below.
 */
export function createArena(engine) {
  const content = engine.content, cast = content.cast, L = content.layouts.arena, T = content.texts.battle;
  const parts = engine.pages.parts;
  let a = null, done = null, frames = null, foeSize = null, portrait = null;
  let h = {};             // the handles
  let log = [], lastRoll = null;
  let units = 0, manual = false, broken = false;
  const latch = makeLatch();   // A, Y and B kept until a step can use them (engine audit C7; core/arena-input.js)
  let die = null;         // {e: the roll, text: its word, face and label: the two texts}; shown while the roll's hold lasts
  let floats = [];        // {handle, left, x, y}
  let drops = [];         // the damage numbers at the panels (layouts.arena.dmg): {parts: [{h, x, y}], left, life}
  let drinking = false, moved = 0, last = null;
  let dice = null;        // the fight's own dice (the spec's): a draught's heal is rolled on them
  let pending = {};       // a drink (its heal) or a run chosen in the B menu, for the next step that runs
  let menu = null;        // the B menu while it is open: {panel, list, rows, potions: null | {list, ids}, note, dim, bar}
                          // (addendum E: bar null | {ids, index, top, g: handles, pics: icons, n: draw number})
  let helping = false;    // the (i) help is open: nothing steps
  let foeName = '';       // the foe's name, for its panel
  let heroFrames = null;  // addendum C: Rowan's fight frames (battle.json arena.hero.frames), else his overworld sprite
  let shape = { arc: 0, lift: 0 };   // addendum C: the foe's lunge shape, room pixels
  let recoil = 0;         // addendum C: steps left of the foe's recoil frames after its lunge
  let lunge = {};         // addendum B: {hero, foe}: {dx, dy, px, i, n}, a picture sliding forward and back
  let off = { hero: [0, 0], foe: [0, 0] };   // the pictures' lunge offsets now, room pixels
  let shown = {};         // {hero, foe}: the HP each bar shows
  let bars = {};          // {hero, foe}: {kind: 'hit' | 'heal', from, to, max, i, n} while a bar drains or fills
  let flash = {};         // {hero, foe}: steps left of the panel's flash
  let tray = null;        // the dice tray's roll (layouts.arena.tray; 10/12 review note 6): {e, t, name, foe, need, colour, hs}, until the next roll
  let anim = 0;           // the frames' clock: it stops while a roll freezes the fight (tray.freeze)
  let trayColour = null;  // {hero, foe}: the dice colours of this fight
  let roll = null;        // addendum D: the roll in full while its hold lasts: {e, on, bonus, ac, total, said, hs: {...}}
  let word = null;        // addendum D: the big word: {str, ink, left, n, g, k, hs: [handles]}
  let jolt = 0;           // addendum D: steps left of a critical's shake
  let jx = 0, jy = 0;     // addendum D: the shake's offset now, screen pixels
  let cam = 0;            // fight step 2: the camera's left edge in the room, room pixels (a room wider than the screen scrolls)
  let foeTurnOn = false;   // frame review: a foe's roll already made this turn (its next blow swings anew)
  let foeStill = false, foeWas = null;   // fight step 2: the foe has not moved for a few steps (its stance shows)
  // fight step 2, the sequences (the author, 15 Dec: "polish each mini sequence"; "This is approved ... wire them to the game"):
  // frames.seq names a few poses with how long each shows, one list per moment of the fight; foeSeq the one playing {name, t0, tc}
  // (t0 its start on the frames' clock, tc a strike's contact); foeOverride a moment an event starts (a feint, a blow on its guard),
  // played through once; foeStrike the strike its lunge shows ('hit', 'miss', 'again'); foeDir +1 backing off, -1 closing in
  let seqBob = [0, 0];   // a held pose's small move (seqFrame), room pixels
  let foeSeq = null, foeOverride = null, foeStrike = 'hit', foeDir = 0, foeBlowN = 1;
  let openMark = null;   // fight step 2: the gold mark over a recovering foe: {parts, x0, y0}
  let edgeNote = null;    // fight step 2: the advantage or disadvantage line over the fight: {hs: [handles], left}
  let quick = false;      // winNow (a test set-up) ended the fight: no reward show
  let prize = [];         // addendum D: the win's reward lines over Rowan: [{h, x, y}] handles with their places
  // fight redesign step 1 (the author, 15 Dec: "go with your recommendations and go ahead and generate all visuals"; mock-up
  // https://claude.ai/artifact/1Ho6v1vtpeCuQgmeKrDvFJ): the d20 shapes his move, his blade leaves a trail, a blow has weight
  let heroKind = 'blade'; // the kind of weapon he swings (core/arena-input.js heroKind), for its trail
  let blow = null;        // his last blow: {kind, heavy, landed} (core/blow.js; 'far' for a swing at nothing)
  let moveNow = null;     // his pose after the blow: {kind: 'crit' | 'nat1' | 'far' | 'near', t: steps, back}
  let trails = [];        // the blade's trails on the screen (startTrail)
  let sparks = [];        // sparks and rings where a blow meets (spark)
  let shove = null;       // the foe's picture thrown back or stepping aside: {kind: 'throw' | 'side', px, lift, i, n}
  let nudge = null;       // his picture stepping on (a stumble) or knocked back (a near miss): {px, i, n}
  let shoveOff = 0;       // the shove's offset now, room pixels (view)
  let impact = null;      // the last blow's weight: 'plain', 'heavy', 'crit' (view)
  let hitWho = null;      // the body hit by the blow being frozen in the hit-stop: 'hero' or 'foe'
  let heroFrameNow = null;   // the frame his picture shows (view)
  let joltPx = 0;         // the shake's size now, screen pixels
  let polys = [];         // spare poly parts (polyOn, polyOff)

  const ink = (s) => colour(s);
  const ticks = (sec) => Math.max(1, Math.round(sec * 60));
  // Where the room is on the screen (design action-battle, addendum A): its top left at layouts.arena.at, drawn at
  // layouts.arena.zoom screen pixels a room pixel; left out, the screen's (0, 0) and 1, as before.
  const AT = L.at || [0, 0], ZOOM = L.zoom || 1, PIC = L.picture_at || AT;
  const sx = (x) => AT[0] + jx + (x - cam) * ZOOM, sy = (y) => AT[1] + jy + y * ZOOM;
  // fight step 2 (the author, 15 Dec: "Let's do five"): the screen shows `view` room pixels of a wider room; the camera follows the
  // middle of the two, held inside the room, easing a sixth of the way a step
  const VIEW = () => (a.room.view || engine.config.SCREEN.W / ZOOM);
  const camWant = () => Math.max(0, Math.min(a.room.w - VIEW(), (a.hero.x + a.foe.x) / 2 - VIEW() / 2));
  const FS = (engine.config && engine.config.FONT && engine.config.FONT.size) || 8;   // the font's letter, screen pixels
  // addendum D: a sound by its moment (layouts.arena.sounds names the audio.json sound); none when the game names none
  const play = (moment) => { const id = L.sounds && L.sounds[moment]; if (id && engine.audio) engine.audio.sound(id); };
  const wait = (sec) => engine.clock.after(Math.round(sec * 1000));
  // a show over real time (engine audit C9): fn(t), t from 0 to 1, once a frame for `sec` seconds of the clock
  const over = (sec, fn) => tween(engine.clock, sec, fn);
  const fs = () => (frames ? 1 : L.foe.scale) * ZOOM;
  // Rowan's picture: [scale, frame width, feet row, frame height]: his fight frames (feet on their bottom row, drawn at the zoom,
  // addendum C), else his overworld sprite at layouts arena hero.scale
  const heroLook = () => (heroFrames ? [ZOOM, heroFrames.size[0], heroFrames.size[1], heroFrames.size[1]] : [L.hero.scale * ZOOM, cast.frame.w, cast.frame.feet, cast.frame.h]);
  // a body's centre is its (x, y) in the room; its sprite is drawn with its feet on the screen spot of the body's foot
  // a picture's left edge kept inside the room as drawn (play notes 9 Dec #5: a foe pushed to the wall hung half off the screen);
  // the body stays where the rules put it
  const inRoom = (left, width) => Math.max(AT[0] - cam * ZOOM, Math.min(AT[0] + (a.room.w - cam) * ZOOM - width, left));
  function heroAt() {
    const [s, w, feet] = heroLook();
    return [Math.round(inRoom(sx(a.hero.x + off.hero[0]) - w * s / 2, w * s)), Math.round(sy(a.hero.y + off.hero[1] + BODY / 2) - feet * s)];
  }
  function foeAt() {
    const s = fs(), [w, hh] = foeSize, bob = portrait !== null && a.foe.state !== 'dead' ? (Math.floor(a.steps / BOB_EVERY) % 2) * 2 * ZOOM : 0;
    const [bx, by] = frames && frames.seq ? seqBob : [0, 0];
    return [Math.round(inRoom(sx(a.foe.x + off.foe[0]) - w * s / 2, w * s) + bx * s * (foeFlip() ? -1 : 1)), Math.round(sy(a.foe.y + off.foe[1] - shape.lift + BODY / 2) - hh * s) - bob + by * s];
  }
  // a text's spot: the body's screen spot plus the layout's offset (screen pixels)
  const textAt = (on, off) => [Math.round(sx(on.x) + off[0]), Math.round(sy(on.y) + off[1])];
  // a foe with frames faces Rowan: mirrored when he is on the other side from the way its frames are drawn (frames.faces)
  function foeFlip() {
    if (!frames || !frames.faces) return false;
    return (a.hero.x < a.foe.x ? 'left' : 'right') !== frames.faces;
  }
  // Rowan's fight frames face the foe the same way (addendum C)
  function heroFlip() {
    if (!heroFrames || !heroFrames.faces) return false;
    return (a.foe.x < a.hero.x ? 'left' : 'right') !== heroFrames.faces;
  }

  // A safety net (12 Dec; the cause found by a code review, the author: "All approved"): if the fight cannot be drawn after the black
  // bars have closed (a picture that will not load, say), the bars came off nowhere and the screen stayed shut. Now what was drawn is
  // taken away, the bars open, and the fight ends as if Rowan had run: he is back on the map. The error is still logged.
  let opening = null;
  async function open(spec) {
    // engine audit C8: a fight left open (nothing should leave one: systems/battle.js closes in a finally) is closed, not refused
    if (a) { console.warn('an arena fight was still open: closed before the new one'); close(); }
    broken = false;
    try { return await openFight(spec); }
    catch (e) {
      console.error('the fight could not open:', e);
      if (opening) { opening.shut(0); opening = null; }
      close();
      return 'fled';
    }
  }

  async function openFight(spec) {
    const built = arenaInput(content, spec, engine.state && engine.state.hero);
    a = newArena(built.input);
    frames = built.frames; heroFrames = built.heroFrames; shape = built.lunge; recoil = 0; log = []; lastRoll = null;
    units = 0; latch.clear(); manual = false; die = null; floats = []; drops = []; drinking = false; moved = 0; last = { x: a.hero.x, y: a.hero.y };
    dice = spec.dice; pending = {}; menu = null; helping = false;
    lunge = {}; off = { hero: [0, 0], foe: [0, 0] }; shown = { hero: a.hero.hp, foe: a.foe.hp }; bars = {}; flash = {};
    foeSeq = null; foeOverride = null; foeStrike = 'hit'; foeDir = 0; foeBlowN = 1; seqBob = [0, 0];
    roll = null; tray = null; word = null; jolt = 0; anim = 0; jx = 0; jy = 0; quick = false; prize = [];
    heroKind = built.heroKind || 'blade'; blow = null; moveNow = null; trails = []; sparks = []; shove = null; nudge = null; shoveOff = 0;
    impact = null; hitWho = null; heroFrameNow = null; joltPx = L.shake ? L.shake.px : 0;
    // addendum D: the warning before the fight (layouts.arena.intro): its sound, the screen flashing white, black bars closing
    // from the top and the bottom; the fight is drawn behind them, and they open on it before the first step
    const curtain = L.intro ? await introClose() : null;
    opening = curtain;
    const layer = L.layer;
    await engine.screen.loadImage(built.picture, built.picture);
    cam = camWant();
    h.picture = engine.draw.image(layer, built.picture, PIC[0], PIC[1]);
    // a room wider than the screen (fight step 2): the picture again to its right, mirrored every other time, so its edges meet
    h.wide = [];
    for (let i = 1; i * engine.config.SCREEN.W < a.room.w * ZOOM; i++) h.wide.push(engine.draw.image(layer, built.picture, PIC[0] + i * engine.config.SCREEN.W, PIC[1], { flip: i % 2 === 1 }));
    placePicture();
    // Rowan: his fight frames, standing ready and facing the foe (addendum C); else in his outfit's sheet, standing towards the foe
    if (heroFrames) {
      await engine.screen.loadSheet(heroFrames.sheet, heroFrames.sheet, heroFrames.size[0], heroFrames.size[1]);
      h.heroSheet = heroFrames.sheet;
      h.hero = engine.draw.sprite(layer, heroFrames.sheet, heroFrames.stand[0], ...heroAt(), { scale: ZOOM, flip: heroFlip() });
    } else {
      const sheet = cast.hero.sheets[outfit(engine.state.hero, content.items, cast)];
      await engine.screen.loadSheet(sheet, sheet, cast.frame.w, cast.frame.h);
      h.heroSheet = sheet;
      h.hero = engine.draw.sprite(layer, sheet, cast.frame.stand[a.hero.face], ...heroAt(), { scale: L.hero.scale * ZOOM });
    }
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
      // a long name is cut, ending in ".", before the HP numbers (12 Dec: "Thornreach Dead" ran into "13/13"; the author: "All approved")
      let fitName = foeName;
      if (PN.foe.hp) {
        const room = PN.foe.hp[0] - engine.text.width(`${a.foe.maxHp}/${a.foe.maxHp}`) - 4 - PN.foe.name[0];
        if (engine.text.width(fitName) > room) { while (fitName.length > 1 && engine.text.width(fitName + '.') > room) fitName = fitName.slice(0, -1).trimEnd(); fitName += '.'; }
      }
      h.foeName = parts.label(engine, PN.foe.name, fitName, { layer, ink: L.inks.text });
      // play notes 9 Dec #8: the foe's HP numbers too, when panels.foe.hp is given
      if (PN.foe.hp) h.foeHp = parts.label(engine, PN.foe.hp, `${a.foe.hp}/${a.foe.maxHp}`, { layer, right: true, ink: L.inks.text });
    }
    h.heroBar = parts.bar(engine, L.bars.hero, a.hero.hp, a.hero.maxHp, L.inks.hp, { layer });
    h.foeBar = parts.bar(engine, L.bars.foe, a.foe.hp, a.foe.maxHp, L.inks.hp, { layer });
    // the dice tray (10/12 review note 6): its wood and felt, and the dice of both sides' colours
    if (L.tray) await openTray(spec);
    // addendum D: the die's picture, when the game has one
    if (L.roll && L.roll.picture) await engine.screen.loadSheet(L.roll.picture.sheet, L.roll.picture.sheet, ...L.roll.picture.size);
    if (curtain) await introOpen(curtain);
    opening = null;
    // named 'battle', as the menu battle's mode is, so what looks for that name keeps working
    h.mode = { name: 'battle', press(action) {
      if (menu) return menuKey(action);
      if (action === 'a' || action === 'y') latch.press(action);
      // B when no pause is allowed: kept, and the menu opens when one is (engine audit C7)
      else if (action === 'b' && !openMenu() && a && !a.over && !helping) latch.press('b');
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

  /** Addendum D, the warning: the sound, intro.flashes white flashes of intro.flash ms (each followed by as long a gap), then two
   *  black bars on the fade layer close from the top and the bottom over intro.bars s, drawn by the clock (engine audit C9: core/tween.js). */
  async function introClose() {
    const I = L.intro, W = engine.screen.w, HH = engine.screen.h;
    play('alert');
    for (let i = 0; i < I.flashes; i++) {
      if (engine.fx) await engine.fx.flash(Math.round(I.flash * 1000)); else await wait(I.flash);
      await wait(I.flash);
    }
    const c = { hs: [], len: I.bars };
    // the two bars are made once and sized each frame (engine audit F9: they were made again every frame of the intro)
    c.shut = (k) => {
      const hh = Math.round(HH / 2 * k);
      if (hh <= 0) { for (const r of c.hs) r.destroy(); c.hs = []; return; }
      if (!c.hs.length) c.hs = [engine.draw.rect('fade', 0, 0, W, hh, 0x000000, 1), engine.draw.rect('fade', 0, HH - hh, W, hh, 0x000000, 1)];
      else { c.hs[0].place(0, 0, W, hh); c.hs[1].place(0, HH - hh, W, hh); }
    };
    await over(c.len, (t) => c.shut(t));
    return c;
  }

  /** The bars open again over the same time, on the fight drawn behind them. */
  async function introOpen(c) {
    await over(c.len, (t) => c.shut(1 - t));
  }

  /** The B menu (design action-battle, "The B menu"): it opens only when the rules allow a pause (canPause: Rowan free, no tell,
   *  no hold); Item and, unless the foe is a boss, Run, from texts.json battle. Addendum E: in layouts.parts[menu.style] (the
   *  cream card), the fight dimmed under it (menu.dim), Items (texts battle.items, else battle.item); with menu.bar, Items opens
   *  the bar of things to use in place of the draughts' list. */
  function openMenu() {
    if (!a || a.over || helping || !canPause(a)) return false;
    latch.clear();
    const M = L.menu, rows = a.boss ? [T.items || T.item] : [T.items || T.item, T.run];
    const dim = M.dim > 0 ? engine.draw.rect(L.layer, 0, 0, engine.config.SCREEN.W, engine.config.SCREEN.H, 0x000000, M.dim) : null;
    menu = { panel: null, list: null, rows, potions: null, note: null, dim, bar: null };
    showBox();
    return true;
  }

  /** Addendum E: the menu's style, a layouts.parts panel style, or the default panel when menu.style is not given. */
  const menuStyle = () => (L.menu.style ? content.layouts.parts[L.menu.style] : undefined);

  /** The box of Items and Run, its cursor on the first row; with the bar, against a boss (one row) the box is one gap shorter. */
  function showBox() {
    const M = L.menu, [x, y, w, hh] = M.panel;
    const short = M.bar && menu.rows.length < 2 ? M.gap : 0;
    menu.panel = parts.panel(engine, [x, y, w, hh - short], { layer: L.layer, style: menuStyle() });
    menu.list = parts.list(engine, M.list, menu.rows, { gap: M.gap, layer: L.layer });
  }

  function hideBox() {
    if (menu.list) menu.list.destroy();
    if (menu.panel) menu.panel.destroy();
    menu.list = null; menu.panel = null;
  }

  function closeMenu() {
    if (!menu) return;
    if (menu.potions) menu.potions.list.destroy();
    if (menu.note) menu.note.destroy();
    if (menu.bar) clearBar();
    hideBox();
    if (menu.dim) menu.dim.destroy();
    menu = null;
  }

  /** A draught from the bag: its heal rolled on the fight's dice, and it leaves the bag. */
  function quaff(id) {
    const heal = dice.roll(content.items[id].effect.heal);
    remove(engine.state, id, 1);
    return heal;
  }

  /** Addendum E: the bar of things to use (layouts.arena.menu.bar), drawn again whole at each move. A slot per thing of
   *  potionList, its icon (items.json icon, else layouts.items.icons by kind, as core/itemfacts.js gives it) and its count above
   *  1; the chosen slot framed 2 px in frame_ink; empty slots after the things; the chosen thing's name (two rows at most) and
   *  texts battle.heals on the right, or texts battle.none with nothing to use; < and > when the row scrolls. An icon loads after
   *  the call: one that arrives once the bar has moved on or closed is destroyed (as pages/itemscreen.js does). */
  function drawBar() {
    const B = L.menu.bar, b = menu.bar;
    for (const g of b.g) g.destroy();
    for (const p of b.pics) p.destroy();
    b.g = []; b.pics = [];
    const n = ++b.n, [sw, sh] = B.slot;
    if (b.index < b.top) b.top = b.index;
    if (b.index >= b.top + B.slots) b.top = b.index - B.slots + 1;
    const box = (x, y, w, hh, fill, edge) => b.g.push(engine.draw.box(L.layer, x, y, w, hh, { fill: ink(fill), edge: ink(edge), alpha: 1, radius: 0 }));
    const words = (at, str, opts) => b.g.push(parts.label(engine, at, str, { layer: L.layer, ...opts }));
    b.g.push(parts.panel(engine, B.panel, { layer: L.layer, style: menuStyle() }));
    for (let k = 0; k < B.slots; k++) {
      const i = b.top + k, id = b.ids[i], x = B.first[0] + k * B.step, y = B.first[1];
      if (id !== undefined && i === b.index) { box(x, y, sw, sh, B.frame_ink, B.frame_ink); box(x + 1, y + 1, sw - 2, sh - 2, B.chosen_fill, B.frame_ink); }
      else box(x, y, sw, sh, B.slot_fill, B.slot_edge);
      if (id === undefined) continue;
      const count = engine.state.bag[id] || 0;
      if (count > 1) words([x + B.count[0], y + B.count[1]], String(count), { right: true });
      const item = content.items[id], icons = content.layouts.items && content.layouts.items.icons;
      const pic = item.icon ?? ((icons && icons[item.kind]) ?? null);
      if (pic) parts.icon(engine, [x + B.icon[0], y + B.icon[1]], pic, { layer: L.layer })
        .then((p) => { if (menu && menu.bar === b && b.n === n) b.pics.push(p); else p.destroy(); }).catch(() => {});
    }
    if (b.top > 0) words(B.more_left, '<');
    if (b.top + B.slots < b.ids.length) words(B.more_right, '>');
    if (b.ids.length === 0) { words(B.name, T.none); return; }
    const item = content.items[b.ids[b.index]];
    wrap(item.name, 16, 16, 0).slice(0, 2).forEach((row, r) => words([B.name[0], B.name[1] + r * B.line], row.text));
    words([B.name[0], B.name[1] + 2 * B.line], T.heals.replace('{heal}', item.effect.heal), { ink: B.what_ink });
  }

  function clearBar() {
    const b = menu.bar;
    for (const g of b.g) g.destroy();
    for (const p of b.pics) p.destroy();
    b.n++; menu.bar = null;
  }

  function menuKey(action) {
    const M = L.menu;
    if (menu.bar) {
      const b = menu.bar;
      if (action === 'left' || action === 'right') {
        const to = b.index + (action === 'left' ? -1 : 1);
        if (to >= 0 && to < b.ids.length) { b.index = to; play('cursor'); drawBar(); }
      } else if (action === 'b') { clearBar(); showBox(); }
      else if (action === 'a' && b.ids.length > 0) { pending.drink = quaff(b.ids[b.index]); closeMenu(); }
      return;
    }
    const P = menu.potions;
    if (P) {
      if (action === 'up' || action === 'down') P.list.move(action === 'up' ? -1 : 1);
      else if (action === 'b') { P.list.destroy(); menu.potions = null; }
      else if (action === 'a') { pending.drink = quaff(P.ids[P.list.index()]); closeMenu(); }
      return;
    }
    if (action === 'up' || action === 'down') {
      const d = action === 'up' ? -1 : 1, i = menu.list.index();
      // addendum E: with the bar the box's cursor stops at its ends; without it the list moves as it always has
      if (!M.bar) menu.list.move(d);
      else if (i + d >= 0 && i + d < menu.rows.length) { menu.list.move(d); play('cursor'); }
      return;
    }
    if (action === 'b') { closeMenu(); return; }
    if (action !== 'a') return;
    const row = menu.rows[menu.list.index()];
    if (row === T.run) { pending.run = true; closeMenu(); return; }
    // Item: the bag's draughts (the menu battle's list, shared), or the words for none; the menu stays
    const ids = potionList(engine.state, content.items);
    // addendum E: the bar in place of the box
    if (M.bar) { hideBox(); menu.bar = { ids, index: 0, top: 0, g: [], pics: [], n: 0 }; drawBar(); return; }
    if (menu.note) { menu.note.destroy(); menu.note = null; }
    if (ids.length === 0) { menu.note = parts.label(engine, M.note, T.none, { layer: L.layer }); return; }
    const rows = ids.map((id) => content.items[id].name + ' x' + engine.state.bag[id]);
    menu.potions = { ids, list: parts.list(engine, M.potions, rows, { gap: M.gap, layer: L.layer }) };
  }

  /** The keys of the step that runs now: the arrows held, a drink or a run from the B menu; A and Y come from the latch (C7). */
  function keysNow() {
    const d = (k) => !!(engine.input.down && engine.input.down(k));
    const keys = { dx: (d('right') ? 1 : 0) - (d('left') ? 1 : 0), dy: (d('down') ? 1 : 0) - (d('up') ? 1 : 0) };
    if (pending.drink !== undefined) keys.drink = pending.drink;
    if (pending.run) keys.run = true;
    pending = {};
    return keys;
  }

  /** Every frame (main.js). Engine audit C8: a throw in a step ends the fight through the same net as open()'s (fled, unless it
   *  was over already), with a console warning; the frames after it do nothing until the fight is closed. */
  function update(ms) {
    if (broken) return;
    try { updateNow(ms); } catch (e) { fail(e); }
  }

  function fail(e) {
    broken = true;
    console.warn('the fight stopped on an error and ends as fled:', e);
    if (!a) return;
    if (!a.over) a.over = 'fled';
    if (done) { const d = done; done = null; d(a.over); }
  }

  function updateNow(ms) {
    // nothing steps until open() has drawn the fight (h.mode is pushed last): its pictures load over several frames
    if (a && h.mode && !manual && (a.over || helping || menu)) { idle(ms); return; }
    if (!a || !h.mode || a.over || manual || helping || menu) return;
    if (!Number.isFinite(ms) || ms < 0) throw new Error('bad frame time: ' + JSON.stringify(ms));
    units += Math.round(ms * 60000);
    for (let n = 0; n < MAX_STEPS && units >= STEP_UNITS && !a.over; n++) {
      units -= STEP_UNITS;
      one(keysNow(), true);
      // a B kept through a hold: the menu as soon as the rules allow a pause (engine audit C7)
      if (!a.over && latch.menu(a)) { openMenu(); break; }
    }
    if (units >= STEP_UNITS) units %= STEP_UNITS;
  }

  /** While the fight waits (over, the help, the B menu): the numbers and the bars still fade and drain, a step's worth at a time
   *  (10/12 review note 5); nothing else moves. */
  function idle(ms) {
    if (!Number.isFinite(ms) || ms < 0) return;
    units += Math.round(ms * 60000);
    for (let n = 0; n < MAX_STEPS && units >= STEP_UNITS; n++) {
      units -= STEP_UNITS;
      if (tray) drawTray();
      if (floats.length || drops.length || word) { if (word) drawWord(); fadeAll(); }
      if (a.over && (trails.length || sparks.length)) looks(false);   // the last blow's trail and spark fade (fight redesign step 1)
      drawBars();
      if (a.over && done && !trayBusy()) { trayHurt(); const d = done; done = null; d(a.over); }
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
        if (k.y) ks.y = true;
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
  function one(keys, kept) {
    const ev = kept ? latch.step(a, step, keys) : step(a, keys);
    for (const e of ev) told(e);
    draw();
    // the fight's end waits for the tray's total (frames only; a test stepping by hand gets it at once)
    if (a.over && done && (manual || !trayBusy())) { trayHurt(); const d = done; done = null; d(a.over); }
    return ev;
  }

  function float(text, x, y, colour) {
    const t = engine.text.write(L.layer, Math.round(x), Math.round(y), text, { ink: colour });
    floats.push({ handle: t, left: L.float.life, x, y });
  }

  /** A damage number at a panel (layouts.arena.dmg {scale, life, drop}): centred on spot, big and edged; it drops dmg.drop pixels
   *  over its life and is gone. A new one at the same panel replaces the old. */
  function drop(text, spot, ink, steps) {
    const D = L.dmg, k = D.scale, w = [...text].length * FS * k;
    const x = Math.round(spot[0] - w / 2), y = Math.round(spot[1]);
    for (const d of drops.filter((q) => q.spot === spot)) d.parts.forEach((q) => q.h.destroy());
    drops = drops.filter((q) => q.spot !== spot);
    const life = steps || Math.max(1, ticks(D.life));
    drops.push({ spot, parts: bigText(text, x, y, ink, k), left: life, life });
  }

  /** A tray roll that hit and has not shown its total yet (10/12 review, later: "first die roll, then it's hit or miss and the
   *  animation continues; while it says hit or miss, the other dice roll and then is the result"). */
  const trayBusy = () => !!(tray && tray.e.hit && !tray.hs.total);
  /** The hurt held back for the tray's total (the bar, the "-N", the flash), now. */
  function trayHurt() { if (tray && tray.hurt) { const x = tray.hurt; tray.hurt = null; told(x, true); } }

  function told(e, now) {
    if (e.kind === 'roll') {
      lastRoll = e;
      if (e.edge && L.edge && L.edge.show) showEdge(e);
      // fight redesign step 1: the look of his blow, named now (core/blow.js) and shown when it lands, as the hold ends
      if (e.by === 'hero') blow = { ...blowOf(e, needOf(a.foe.ac, a.hero.attack), L.blows), landed: false };
      else if (blow && blow.landed) blow = null;
      log.push(`${e.by} d20 ${e.d20s ? e.d20s.join('/') + ' ' + e.edge + ' ' : ''}${e.d20} ${e.crit ? 'crit' : e.hit ? 'hit' : 'miss'}${e.hit ? ' ' + e.dmg : ''}`);
      const on = e.by === 'hero' ? a.foe : a.hero, said = e.crit ? T.crit : e.hit ? T.hit : T.miss;
      play('dice');
      if (e.by === 'foe') play('foe');
      if (die) { die.face.destroy(); die.label.destroy(); die = null; }
      clearRoll();
      // frame review (15 Dec): the last roll's big word goes with the new roll (a stale "Miss!" sat over the foe's turn)
      if (word) clearWord();
      if (L.tray) {
        // the tray: who rolls, the number to reach (the AC less the bonus: "needs N+", THAC0's spirit), then the d20, the word and
        // the damage dice; it stays until the next roll
        const bonus = e.by === 'hero' ? a.hero.attack : a.foe.attack.bonus, ac = e.by === 'hero' ? a.foe.ac : a.hero.ac;
        trayHurt();   // a new roll before the last one's total: its hurt shows now
        clearTray();
        // a turn's second blow and on say so (the author, 15 Dec: "dice rolls that repeat": two blows looked like one roll twice)
        if (e.by === 'foe') foeBlowN = foeTurnOn ? foeBlowN + 1 : 1;
        const who = (e.by === 'hero' ? cast.hero.name : foeName).toUpperCase();
        tray = { e, t: 0, foe: e.by === 'foe', name: e.by === 'foe' && foeBlowN > 1 && T.tray.blow ? T.tray.blow.replace('{name}', who).replace('{n}', String(foeBlowN)) : who,
          need: Math.max(2, Math.min(20, ac - bonus)), colour: e.by === 'hero' ? trayColour.hero : trayColour.foe, said, hs: {}, dmg: [],
          two: !!(e.d20s && L.tray.two) };
      } else if (L.roll) {
        // addendum D: the roll in full, drawn by draw() over the hold: the die, its bonus, the total and the AC to reach
        const bonus = e.by === 'hero' ? a.hero.attack : a.foe.attack.bonus, ac = e.by === 'hero' ? a.foe.ac : a.hero.ac;
        roll = { e, on, said, bonus, ac, total: e.d20 + bonus, done: false, hs: {} };
      } else {
        die = { e, text: said, said: false,
          face: engine.text.write(L.layer, ...textAt(on, L.die.at), '', { ink: L.inks.die }),
          label: engine.text.write(L.layer, ...textAt(on, L.label.at), '', { ink: L.inks[e.crit ? 'crit' : e.hit ? 'hit' : 'miss'] }) };
      }
      // the foe's strike: its picture slides to Rowan and back while the die tumbles (addendum B)
      if (e.by === 'foe' && L.lunge) {
        const d = Math.sqrt((a.hero.x - a.foe.x) ** 2 + (a.hero.y - a.foe.y) ** 2) || 1;
        if (lunge.foe && !lunge.foe.struck) { lunge.foe.struck = true; foeBlow(lunge.foe); }
        // its last blow's arc goes as the next roll starts (the hold freezes the screen, and a frozen arc would hang through it)
        for (const t of trails) if (t.who === 'foe') { t.hs.forEach(polyOff); t.gone = true; }
        trails = trails.filter((t) => !t.gone);
        // frame review (15 Dec): a turn's second blow raises its weapon again first (again: its wind-up frames over the first half of the run-up to the freeze)
        lunge.foe = { dx: (a.hero.x - a.foe.x) / d, dy: (a.hero.y - a.foe.y) / d, px: Math.max(L.lunge, d - a.space), i: 0, n: HOLD - SHOW, again: !!foeTurnOn, hit: !!e.hit, crit: !!e.crit };
        foeStrike = foeTurnOn ? 'again' : e.hit ? 'hit' : 'miss'; foeSeq = null;
        foeTurnOn = true;
      }
      if (e.by === 'hero') foeTurnOn = false;
    } else if (e.kind === 'hurt') {
      if (!now) hitWho = e.who;
      // with the tray the fight goes on at the word, and the hurt side's bar and number wait for the damage dice's total
      if (!now && trayBusy() && e.who === (tray.e.by === 'hero' ? 'foe' : 'hero')) { tray.hurt = e; return; }
      const on = e.who === 'hero' ? a.hero : a.foe;
      const spotDmg = L.dmg && L.panels && L.panels[e.who] && L.panels[e.who].dmg;
      // play notes 9 Dec, the author's pick "Both": with dmg.bar the number sits under the lost part of the hurt side's bar (3 px
      // below it, kept 8 px inside the bar's ends) and lasts as long as the lost part: dmg.hold, then the drain
      const dInk = L.inks[e.crit ? 'crit' : e.who === 'hero' ? 'dmg_hero' : 'dmg'];
      if (L.dmg && L.dmg.bar) {
        const [bx, by, bw, bh] = L.bars[e.who], fw = (v) => Math.round(bw * Math.max(0, Math.min(1, v / on.maxHp)));
        const cx = bx + (fw(shown[e.who]) + fw(e.hp)) / 2;
        drop('-' + e.dmg, [Math.max(bx + 8, Math.min(bx + bw - 8, cx)), by + bh + 3], dInk, ticks((L.dmg.hold || 0) + L.hpbar.drain));
      } else if (spotDmg) drop('-' + e.dmg, spotDmg, dInk);
      else if (L.float) float(String(e.dmg), ...textAt(on, L.float.at), L.inks[e.crit ? 'crit' : 'dmg']);
      (e.who === 'hero' ? h.heroBar : h.foeBar).set(e.hp, on.maxHp);
      // the lost part of the bar turns light and drains away; the panel flashes once (addendum B)
      // dmg.hold: the lost part stays that long before it drains
      if (L.hpbar) { bars[e.who] = { kind: 'hit', from: shown[e.who], to: e.hp, max: on.maxHp, i: 0, n: ticks(L.hpbar.drain), wait: L.dmg && L.dmg.hold ? ticks(L.dmg.hold) : 0 }; flash[e.who] = ticks(L.hpbar.flash); }
      shown[e.who] = e.hp;
      // dmg.count: the HP numbers roll down with the drain (drawBars), not at once
      const counting = L.hpbar && L.dmg && L.dmg.count;
      if (!counting && e.who === 'hero' && h.heroHp) h.heroHp.set(`${e.hp}/${on.maxHp}`);
      if (!counting && e.who === 'foe' && h.foeHp) h.foeHp.set(`${e.hp}/${on.maxHp}`);
    } else if (e.kind === 'dodge') {
      log.push('hero dodge');
      play('dodge');
    } else if (e.kind === 'miss') {
      // addendum F: an attack that lands out of reach: the miss sound and the big word, no die and no hold; a foe's lunges at the air
      log.push(`${e.by} miss (out of reach)`);
      play('miss');
      // fight redesign step 1 (the author, 14 Dec): Rowan's swing at nothing shows no "Miss!": the blade swishes through the air and
      // he stumbles a step on; a foe's lunge at the air keeps its word
      if (e.by === 'hero' && TR) farSwing();
      else if (L.word) showWord(T.miss, 'miss');
      if (e.by === 'foe' && L.lunge) {
        const d = Math.sqrt((a.hero.x - a.foe.x) ** 2 + (a.hero.y - a.foe.y) ** 2) || 1;
        lunge.foe = { dx: (a.hero.x - a.foe.x) / d, dy: (a.hero.y - a.foe.y) / d, px: L.lunge, i: 0, n: HOLD - SHOW, hit: false };
        foeStrike = 'miss'; foeSeq = null;
      }
    } else if (e.kind === 'feint') {
      if (frames && frames.seq && frames.seq.feint) foeOverride = 'feint';
    } else if (e.kind === 'over') {
      if (e.result === 'lost') play('lose');
    } else if (e.kind === 'drink') {
      drinking = true;
      play('drink');
      if (L.float) float('+' + e.heal, ...textAt(a.hero, L.float.at), L.inks.heal);
      // the bar fills from where it was, in the heal ink (addendum B); without hpbar, at once
      if (L.hpbar && e.heal > 0) bars.hero = { kind: 'heal', from: shown.hero, to: e.hp, max: a.hero.maxHp, i: 0, n: ticks(L.hpbar.drain) };
      else h.heroBar.set(e.hp, a.hero.maxHp);
      shown.hero = e.hp;
      if (h.heroHp) h.heroHp.set(`${e.hp}/${a.hero.maxHp}`);
    } else if (e.kind === 'swing' || e.kind === 'short') {
      play('swing');
      const [dx, dy] = STEP[a.hero.face];
      // Rowan's swing: his picture slides forward and back over the swing (addendum B)
      // fight step 2 (the author, 15 Dec: "a big slash ... very further away"): a blow that can land carries him in to meet the foe
      // (to `space` between them, as the foe's own strike slides to him); a swing at the air keeps the plain lunge
      const gap = Math.sqrt((a.foe.x - a.hero.x) ** 2 + (a.foe.y - a.hero.y) ** 2);
      // frame review (15 Dec): never into its body: at `space` already (they touch) he only leans in (a third of the lunge)
      if (L.lunge) lunge.hero = { dx, dy, px: e.kind === 'swing' ? (gap - a.space > 2 ? gap - a.space : Math.round(L.lunge / 3)) : L.lunge, i: 0, n: ticks(content.battle.arena.hero.swing) };
      // the slash bar, only when the layout has one
      if (!L.slash) return;
      if (h.slash) h.slash.destroy();
      // in room pixels, then onto the screen: the slash grows with the zoom
      const len = L.slash.len, w = dx ? len : 2, hh = dy ? len : 2;
      const x = a.hero.x + dx * (BODY / 2 + len / 2) - w / 2, y = a.hero.y + dy * (BODY / 2 + len / 2) - hh / 2;
      h.slash = engine.draw.rect(L.layer, Math.round(sx(x)), Math.round(sy(y)), w * ZOOM, hh * ZOOM, ink(L.inks.slash), 1);
    }
  }

  /** Addendum D: the moment a roll's result shows: its sound (hit, miss or crit) and, with layouts.arena.word, the big word; a
   *  critical also shakes the screen (layouts.arena.shake). */
  function said(e, text) {
    const kind = e.crit ? 'crit' : e.hit ? 'hit' : 'miss';
    play(kind);
    if (L.word) showWord(text, kind);
    if (e.crit && L.shake) { jolt = ticks(L.shake.time); joltPx = L.shake.px; }
    // fight redesign step 1: a glint on his raised blade, held with the freeze
    if (e.crit && e.by === 'hero' && TR && TR.raise_tip && IM && heroFrames && heroFrames.raise) {
      const [x, y] = heroAt(), [sc, w] = heroLook(), [tx, ty] = TR.raise_tip;
      spark(x + (heroFlip() ? w - tx : tx) * sc, y + ty * sc, IM.spark.small, 0);
    }
  }

  // ---- fight redesign step 1 (the author, 15 Dec: "go with your recommendations and go ahead and generate all visuals"; mock-up
  // https://claude.ai/artifact/1Ho6v1vtpeCuQgmeKrDvFJ): the d20 shapes Rowan's move, his blade leaves a trail, a blow has weight.
  // After Capcom's D&D arcade games (Tower of Doom, Shadow over Mystara): a heavier hit looks heavier, both bodies freeze on contact
  // (the rules' hit-stop, core/arena.js), a natural 20 has its own two-part move. Looks only: every number stays the rules'.
  // The poses after a blow, in steps of the fight (frozen in a hold or a hit-stop): a critical's chop, then its back-slash; a natural
  // 1's overswing, then the stumble; a swing at nothing, the rest of the swing, then the stumble; a near miss's knocked-back arm.
  const CHOP = 4, BACK_END = 18, OVER = 10, OVER_END = 30, FAR_SWING = 9, FAR_END = 26, NEAR_END = 12;
  const ease = (q) => 1 - (1 - q) * (1 - q);
  const TR = L.trails || null, IM = L.impact || null;
  /** A spare poly part, or a new one (engine audit F9: parts kept, not made every step); polyOff hands it back, emptied and hidden. */
  function polyOn() { const q = polys.pop() || engine.draw.poly(L.layer, [], 0xffffff, 1); q.show(true); return q; }
  function polyOff(q) { q.set([]); q.show(false); polys.push(q); }
  const kindOf = (k) => (TR ? TR.kinds[k || heroKind] || TR.kinds.blade : null);
  /** His trails' pivot on the screen (trails.pivot, his shoulder in his frame facing right), mirrored with him; s the zoom. */
  function pivot() {
    const [x, y] = heroAt(), [sc, w] = heroLook(), [px, py] = TR.pivot, flip = heroFlip();
    return { x: x + (flip ? w - px : px) * sc, y: y + py * sc, s: sc, flip };
  }
  const rad = (P, deg) => (P.flip ? 180 - deg : deg) * Math.PI / 180;
  /** The foe's trails' pivot (frames.trail.pivot, its shoulder in its cell facing right), mirrored with it. */
  function foePivot() {
    const [x, y] = foeAt(), s = fs(), [w] = foeSize, [px, py] = frames.trail.pivot, flip = foeFlip();
    return { x: x + (flip ? w - px : px) * s, y: y + py * s, s, flip };
  }
  const foeTip = (deg) => { const P = foePivot(), r = frames.trail.r * P.s, q = rad(P, deg); return [P.x + Math.cos(q) * r, P.y + Math.sin(q) * r]; };
  /** The moment of the fight the foe is in, by the rules' state (fight step 2's sequences); a moment it has no sequence for falls
   *  back to the nearest it has: a strike to 'hit', a walk back to 'forward', the rest to 'stance'. */
  function foeMoment(F) {
    let m;
    if (F.state === 'dead') m = 'fall';
    else if (a.over === 'lost') m = 'taunt';
    else if (lunge.foe || recoil > 0) m = foeStrike;
    else if (foeOverride) m = foeOverride;
    else if (F.blink > 0) m = 'hurt';
    else if (F.state === 'tell') m = 'windup';
    else if (F.state === 'recover') m = 'spent';
    else if (F.state === 'out' && !foeStill) m = 'back';
    // a held pose only standing still (the author, 16 Dec: "some positions have to be static. That applies to all characters": the
    // fox's guard slid about as it circled, "looks like its hovering"): on guard and moving, it walks; stood still, its guard
    else if ((F.state === 'hover' || F.state === 'out' || F.state === 'guard' || (F.state === 'approach' && F.moves.advance === 'guard')) && foeStill) m = 'guard';
    else m = foeStill ? 'stance' : foeDir > 0 ? 'back' : 'forward';
    const S = frames.seq, near = { again: 'hit', miss: 'hit', back: 'forward', taunt: 'stance', blocked: 'guard' };
    while (!S[m] && near[m]) m = near[m];
    return S[m] ? m : 'stance';
  }
  /** The foe's frame now: its moment's poses by their times on the frames' clock (still in a freeze and a hit-stop); a loop goes
   *  round, the rest hold their last pose; a strike's poses before contact are spread over its lunge's run-up to the freeze point
   *  (so it is coming down as the dice roll), the rest timed from contact; an event's moment, played through, gives way. */
  function seqFrame(F) {
    const name = foeMoment(F), steps = frames.seq[name] || frames.seq.stance;
    if (!foeSeq || foeSeq.name !== name) foeSeq = { name, t0: anim, tc: null };
    const ms = (t) => (anim - t) * 1000 / 60, total = steps.reduce((n, st) => n + st[1], 0);
    const at = (t, from) => { let i = from; while (i < steps.length - 1 && t >= steps[i][1]) { t -= steps[i][1]; i++; } return steps[i][0]; };
    const c = frames.contact && frames.contact[name];
    if (c !== undefined && (lunge.foe || recoil > 0)) {
      const g = lunge.foe;
      if (g && !g.struck) return steps[Math.min(c - 1, Math.floor(g.i / Math.max(1, foeFreezeAt(g)) * c))][0];
      if (foeSeq.tc === null) foeSeq.tc = anim;
      return at(ms(foeSeq.tc), c);
    }
    let t = ms(foeSeq.t0);
    if (foeOverride === name && t >= total) { foeOverride = null; }
    const loops = (frames.loop || []).includes(name);
    // a held last pose is never dead still (the author, 15 Dec: "frozen frame?"): the wind-up's top trembles (the tell, straining),
    // any other breathes, a pixel down and back each second; in a freeze or a hit-stop the clock stops and so does this
    seqBob = [0, 0];
    if (!loops && t >= total) {
      const k = Math.floor(anim / 6);
      if (name === 'windup') seqBob = [k % 2 ? 1 : 0, 0];
      else seqBob = [0, Math.floor(anim / 30) % 2];
    }
    if (loops) t %= total;
    return at(t, 0);
  }
  /** Where the foe's lunge is caught while a roll holds the fight (tray.freeze.at of its there-and-back), its blow's contact. */
  const foeFreezeAt = (g) => Math.floor(g.n * ((L.tray && L.tray.freeze && L.tray.freeze.at) ?? 0.5));
  /** The foe's blow lands (fight step 2, as Rowan's: the author, 15 Dec: "add some visual slashes ... just like we did with our
   *  hero"): its arc about its shoulder in the foe's looks (trails.looks foe_*: warm red, its red dice), on a hit a spark at the tip
   *  and a jolt (a critical's bigger, with a ring); a miss a pale overswing. Looks only. */
  function foeBlow(g) {
    if (!TR || !IM || !frames || !frames.trail) return;
    const T = frames.trail;
    if (g.hit) {
      startTrail(g.crit ? 'foe_heavy' : 'foe_hit', T.from, [{ to: T.contact, n: 0 }, { to: T.to, n: 2 }], { who: 'foe' });
      spark(...foeTip(T.contact), g.crit ? IM.spark.big : IM.spark.len, g.crit ? IM.ring.big : IM.ring.r);
      shake(g.crit ? IM.shake.crit : IM.shake.near);
    } else startTrail('foe_miss', T.from, [{ to: T.over, n: 5 }], { who: 'foe' });
  }
  const tipAt = (deg, dr = 0) => { const P = pivot(), K = kindOf(), r = (K.r + dr) * P.s, q = rad(P, deg); return [P.x + Math.cos(q) * r, P.y + Math.sin(q) * r]; };
  /** A trail of the look trails.looks[lookName] (the blow's), an arc of his weapon kind's from a0 along segs [{to, n}] (n steps; 0 at
   *  once), dr more radius; after the last it fades over trails.life. Its parts: the edge and the white core. */
  function startTrail(lookName, a0, segs, o = {}) {
    const t = { kind: heroKind, lookName, look: TR.looks[lookName], a0, head: a0, from: a0, segs: segs.map((g) => ({ ...g })), t: 0,
      life: ticks(TR.life), left: ticks(TR.life), dr: o.dr || 0, part: o.part || 'swing', hs: [polyOn(), polyOn()],
      who: o.who || 'hero', K: o.who === 'foe' ? frames.trail : null };
    trails.push(t);
    stepTrail(t, true);
    return t;
  }
  /** A trail's step (none when `still`: a hold, a hit-stop) and its drawing: a ring piece about his shoulder from a0 to its head,
   *  widest at the head (the kind's width x the look's w; base its tail's part, taper its swell), the core 0.45 of it on the outside. */
  function stepTrail(t, still) {
    if (!still) { if (t.segs.length) t.t++; else t.left--; }
    while (t.segs.length && t.t >= t.segs[0].n) { t.head = t.from = t.segs[0].to; t.segs.shift(); t.t = 0; }
    if (t.segs.length) { const g = t.segs[0]; t.head = t.from + (g.to - t.from) * ease(t.t / g.n); }
    const K = t.K || kindOf(t.kind), LK = t.look, P = t.who === 'foe' ? foePivot() : pivot(), span = t.head - t.a0;
    const fade = t.segs.length ? 1 : Math.max(0, t.left / t.life);
    if (fade <= 0 || Math.abs(span) < 1) { t.hs.forEach((q) => q.set([])); return; }
    const R = (K.r + t.dr) * P.s, N = 10;
    const ring = (part) => {
      const out = [], inn = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N, q = rad(P, t.a0 + span * u);
        const w = Math.max(1, K.width * LK.w * part * (K.base + (1 - K.base) * Math.pow(u, K.taper)) * P.s);
        out.push([Math.round(P.x + Math.cos(q) * R), Math.round(P.y + Math.sin(q) * R)]);
        inn.push([Math.round(P.x + Math.cos(q) * (R - w)), Math.round(P.y + Math.sin(q) * (R - w))]);
      }
      return out.concat(inn.reverse());
    };
    t.hs[0].set(ring(1), ink(LK.edge), Math.min(1, LK.alpha * fade));
    t.hs[1].set(ring(0.45), ink(LK.core), Math.min(1, LK.alpha * fade));
  }
  /** A spark where a blow meets (len room pixels: impact.spark len, big or small) and, ring > 0, a ring bursting out to that radius. */
  function spark(x, y, len, ring) {
    const S = { x, y, len, t: 0, n: ticks(IM.spark.time), h: polyOn(), ring: ring > 0 ? { r: ring, n: ticks(IM.ring.time), h: polyOn() } : null };
    sparks.push(S);
    drawSpark(S);
  }
  function drawSpark(S) {
    const q = Math.min(1, S.t / S.n), rays = IM.spark.rays, pts = [];
    for (let i = 0; i < rays * 2; i++) {
      const ang = i * Math.PI / rays + 0.3, r = i % 2 ? ZOOM * 1.5 : S.len * ZOOM * (0.5 + 0.6 * q);
      pts.push([Math.round(S.x + Math.cos(ang) * r), Math.round(S.y + Math.sin(ang) * r)]);
    }
    S.h.set(q >= 1 ? [] : pts, ink(IM.spark.ink), Math.max(0, 1 - q));
    if (S.ring) {
      const k = Math.min(1, S.t / S.ring.n), r = Math.max(2, S.ring.r * ZOOM * (0.25 + 0.75 * ease(k))), wd = Math.max(2, ZOOM), M = 16, o = [], n = [];
      for (let i = 0; i <= M; i++) { const ang = i * 2 * Math.PI / M; o.push([Math.round(S.x + Math.cos(ang) * r), Math.round(S.y + Math.sin(ang) * r * 0.8)]); n.push([Math.round(S.x + Math.cos(ang) * (r - wd)), Math.round(S.y + Math.sin(ang) * (r - wd) * 0.8)]); }
      S.ring.h.set(k >= 1 ? [] : o.concat(n.reverse()), ink(IM.ring.ink), Math.max(0, 1 - k));
    }
  }
  const shake = (spec) => { if (spec && L.shake) { jolt = ticks(spec[1]); joltPx = spec[0]; } };
  /** The trails, sparks and offsets, a step on (none when `still`); gone ones hand their parts back. */
  function looks(still) {
    for (const t of trails) stepTrail(t, still);
    for (const t of trails) if (!t.segs.length && t.left <= 0) { t.hs.forEach(polyOff); t.gone = true; }
    trails = trails.filter((t) => !t.gone);
    for (const S of sparks) {
      if (!still) S.t++;
      drawSpark(S);
      if (S.t >= S.n && (!S.ring || S.t >= S.ring.n)) { polyOff(S.h); if (S.ring) polyOff(S.ring.h); S.gone = true; }
    }
    sparks = sparks.filter((S) => !S.gone);
  }
  /** His blow lands (the hold is over): its trail, its spark, its weight and his pose after it, by its kind (core/blow.js). A graze
   *  keeps its thin trail and takes a heavy impact when its damage is heavy (answer 5, 15 Dec). */
  function landBlow() {
    blow.landed = true;
    if (!TR || !IM) return;
    const K = kindOf(), C = K.contact, k = blow.kind, way = Math.sign(K.to - K.from) || 1;
    if (k === 'crit') {
      const [c0, c1] = TR.crit.chop;
      startTrail('crit', c0, [{ to: C, n: 0 }, { to: c1, n: 2 }], { dr: TR.crit.r, part: 'chop' });
      spark(...tipAt(C, TR.crit.r), IM.spark.big, IM.ring.big);
      shove = { kind: 'throw', px: IM.throw.crit, lift: IM.throw.lift, i: 0, n: ticks(IM.throw.time) };
      shake(IM.shake.crit);
      if (engine.fx && IM.flash) engine.fx.flash(Math.round(IM.flash * 1000));
      moveNow = { kind: 'crit', t: 0 }; impact = 'crit';
    } else if (k === 'graze' || k === 'solid') {
      startTrail(k === 'graze' ? 'graze' : blow.heavy ? 'heavy' : 'hit', K.from, [{ to: C, n: 0 }, { to: K.to, n: 3 }]);
      spark(...tipAt(C), blow.heavy ? IM.spark.big : IM.spark.len, blow.heavy ? IM.ring.big : K.ring ? IM.ring.r : 0);
      if (blow.heavy) { shove = { kind: 'throw', px: IM.throw.heavy, lift: 0, i: 0, n: ticks(IM.throw.time) }; shake(IM.shake.heavy); }
      impact = blow.heavy ? 'heavy' : 'plain';
    } else if (k === 'near') {
      // the blade glances off short of the body: a small spark and jolt, his arm knocked back
      const at = C - TR.near_short * way;
      startTrail('miss', K.from, [{ to: at, n: 3 }]);
      spark(...tipAt(at), IM.spark.small, 0);
      shake(IM.shake.near);
      nudge = { px: IM.nudge.near, i: 0, n: ticks(IM.nudge.time) };
      moveNow = { kind: 'near', t: 0 }; impact = null;
      if (frames && frames.seq && frames.seq.blocked) foeOverride = 'blocked';
    } else if (k === 'wild') {
      // the foe steps off the line; a pale trail through the air where it was
      startTrail('miss', K.from, [{ to: K.to, n: 5 }]);
      shove = { kind: 'side', px: IM.sidestep.px, lift: IM.sidestep.lift, i: 0, n: ticks(IM.sidestep.time) };
      impact = null;
    } else if (k === 'nat1') {
      // a natural 1 (always a miss, SRD; looks only, no fumble rule): the blade carries down past the foe and he stumbles
      startTrail('miss', K.from, [{ to: TR.over, n: 6 }]);
      nudge = { px: IM.nudge.stumble, i: 0, n: ticks(IM.nudge.time) };
      moveNow = { kind: 'nat1', t: 0 }; impact = null;
    }
  }
  /** A swing that lands out of reach (no die, no word): the blade through the air, then a stumble on. */
  function farSwing() {
    const K = kindOf();
    blow = { kind: 'far', heavy: false, landed: true };
    if (!IM) return;
    startTrail('air', K.from, [{ to: K.to, n: 6 }]);
    nudge = { px: IM.nudge.stumble, i: 0, n: ticks(IM.nudge.time) };
    moveNow = { kind: 'far', t: 0 }; impact = null;
  }
  /** His frames after a blow (moveNow), or null for the rules' own; the move ends when its last pose has been shown. */
  function movePose(HF) {
    if (!moveNow) return null;
    const t = moveNow.t, k = moveNow.kind, pick = (name, other) => HF[name] || other;
    let list;
    if (k === 'crit') list = t < CHOP ? pick('chop', HF.strike) : t < BACK_END ? pick('back', HF.strike) : undefined;
    else if (k === 'nat1') list = t < OVER ? pick('over', HF.strike) : t < OVER_END ? pick('stumble', HF.stand) : undefined;
    else if (k === 'far') list = t < FAR_SWING ? null : t < FAR_END ? pick('stumble', HF.stand) : undefined;
    else if (k === 'near') list = t < NEAR_END ? HF.wind : undefined;
    if (list === undefined) { moveNow = null; return null; }
    return list;
  }

  /** Addendum D: the moment a roll's result shows: its sound (hit, miss or crit) and, with layouts.arena.word, the big word; a
   *  critical also shakes the screen (layouts.arena.shake). */

  /** The screen as the state is: positions, frames, blinks, the tell, the tints, the die and the floating numbers. */
  /** The picture (and its copies in a wide room) where the camera and the shake put it. */
  function placePicture() {
    if (!h.picture) return;
    const x0 = PIC[0] - Math.round(cam * ZOOM) + (L.shake ? jx : 0), y0 = PIC[1] + (L.shake ? jy : 0);
    h.picture.move(x0, y0);
    (h.wide || []).forEach((p, i) => p.move(x0 + (i + 1) * engine.config.SCREEN.W, y0));
  }

  /** The line saying why a roll has advantage or disadvantage (fight step 2): texts battle.edge, over the fight, on a dark strip. */
  function showEdge(e) {
    const E = T.edge;
    if (!E || !E[e.edge] || !E.why || !E.why[e.by] || !E.why[e.by][e.why]) return;
    if (edgeNote) edgeNote.hs.forEach((q) => q.destroy());
    const str = E[e.edge].replace('{why}', E.why[e.by][e.why].replace('{hero}', cast.hero.name)), W = engine.config.SCREEN.W;
    const w = [...str].length * FS, y = (L.edge && L.edge.y) || 58, x = Math.round((W - w) / 2);
    const back = engine.draw.rect(L.layer, x - 4, y - 3, w + 8, FS + 6, 0x000000, 0.65);
    const t = engine.text.write(L.layer, x, y, str, { ink: L.inks[e.edge === 'adv' ? 'heal' : 'dmg_hero'] });
    edgeNote = { hs: [back, t], left: ticks((L.edge && L.edge.life) || 1.6) };
  }

  function draw() {
    const H = a.hero, F = a.foe;
    // the freeze (tray.freeze; the author, 10 Dec: "the play should freeze and you see what happens and then unfreezes"): while a
    // roll holds the fight, once the lunges are done, the frames stop and the scene dims; the hit at the hold's end unfreezes it
    // (10 Dec, later: "do the freeze earlier, during the attack", then "it could even be the frame just before, so it freezes
    // before it's clear if the hit will land") the strike holds part of the way in (freeze.at: the part of the lunge's there-and-back,
    // 0.5 its peak) in freeze.pose (Rowan's frames of that name: wind, his sword raised); the rest plays after the hold.
    // Rowan's roll falls mid-swing (battle.json arena.hero.strike), so his lunge is caught there, before the slash
    const FZ = L.tray && L.tray.freeze, holding = !!(FZ && a.hold > 0);
    const frozen = holding && (!lunge.foe || lunge.foe.held) && (!lunge.hero || lunge.hero.held);
    // the hit-stop (core/arena.js a.stop; fight redesign step 1): nothing moves on the screen either
    const still = frozen || a.stop > 0;
    if (!still) anim++;
    // his blow lands as the hold ends (fight redesign step 1)
    if (blow && !blow.landed && a.hold === 0) landBlow();
    if (moveNow && !still) moveNow.t++;
    if (moveNow && moveNow.kind === 'crit' && moveNow.t >= CHOP && !moveNow.back && TR) {
      moveNow.back = true;
      // no back-slash at the air: the critical's push has thrown the foe out of his reach (fight step 2)
      if (Math.abs(a.foe.x - a.hero.x) <= a.hero.moves.reach + a.hero.moves.overreach)
      startTrail('crit', TR.crit.back[0], [{ to: TR.crit.back[1], n: 5 }], { dr: TR.crit.r, part: 'back' });
    }
    if (h.trayDim) h.trayDim.show(!!(FZ && a.hold > 0));
    // addendum D: a critical's shake moves the room and its picture a few pixels, the other way each step; the panels stay. It
    // stops when the fight is over (no step follows to bring the picture back)
    if (jolt > 0) jolt--;
    if (a.over) jolt = 0;
    jx = jolt > 0 ? (jolt % 2 ? 1 : -1) * joltPx : 0;
    jy = jolt > 0 && jolt % 4 < 2 ? 1 : 0;
    // the camera (fight step 2) eases after the middle of the two; frozen with the fight
    if (!still) cam += (camWant() - cam) / 6;
    placePicture();
    if (edgeNote && !still && --edgeNote.left <= 0) { edgeNote.hs.forEach((q) => q.destroy()); edgeNote = null; }
    // the lunges: forward and back on a half sine, one step a draw; the foe's picture also rises on its arc (a leap; below 0 it
    // dips, a dive), and shows its recoil frames for RECOIL steps once it is back (addendum C)
    if (recoil > 0) recoil--;
    for (const who of ['hero', 'foe']) {
      const g = lunge[who];
      if (!g) { off[who] = [0, 0]; continue; }
      // the foe's lunge, its blow struck, comes down through Rowan's dice (16 Dec review: the wolf's leap hung on his head for his roll)
      g.held = (holding && !(who === 'foe' && g.struck) && g.i >= Math.floor(g.n * (FZ.at ?? 0.5))) || a.stop > 0;
      if (!g.held) g.i++;
      // its blow lands as the hold ends (as his, landBlow), held through the hit-stop: a turn's next roll can follow at once
      if (who === 'foe' && !g.struck && a.hold === 0 && g.i >= foeFreezeAt(g)) { g.struck = true; foeBlow(g); }
      const k = g.i >= g.n ? 0 : Math.sin(Math.PI * g.i / g.n);
      off[who] = [g.dx * g.px * k, g.dy * g.px * k];
      // a foe with sequences does not rise on its arc (the author, 16 Dec: frozen for the dice at the start of a jump, its standing
      // wind-up "has been incorrectly moved a few frames up"; the review after: rising once its blow had struck, it popped up and
      // flew back): its strike pose is drawn in the air, so its leap is the picture; a dive (arc below 0) still dips
      if (who === 'foe' && shape.arc && (shape.arc < 0 || !(frames && frames.seq))) off.foe[1] -= shape.arc > 0 ? shape.arc * Math.sin(Math.PI * k) : shape.arc * k;
      if (g.i >= g.n) { lunge[who] = null; if (who === 'foe') recoil = RECOIL; }
    }
    // fight redesign step 1: the foe's picture thrown back (a heavy blow, a critical: out fast, a hop, back slowly) or stepping off a
    // wild swing (out and back); his picture stepping on with a stumble or knocked back by a near miss. Pictures only
    const away = Math.sign(F.x - H.x) || 1;
    shoveOff = 0;
    if (shove) {
      if (!still) shove.i++;
      const k = Math.min(1, shove.i / shove.n);
      const out = shove.kind === 'throw' ? (k < 0.3 ? ease(k / 0.3) : 1 - ease((k - 0.3) / 0.7)) : Math.sin(Math.PI * k);
      const up = shove.kind === 'throw' ? Math.abs(Math.sin(Math.PI * k * 1.5)) * (1 - k) : Math.sin(Math.PI * k);
      shoveOff = away * shove.px * out;
      off.foe = [off.foe[0] + shoveOff, off.foe[1] - shove.lift * up];
      if (shove.i >= shove.n) shove = null;
    }
    if (nudge) {
      if (!still) nudge.i++;
      const k = Math.min(1, nudge.i / nudge.n);
      off.hero = [off.hero[0] + away * nudge.px * Math.sin(Math.PI * k), off.hero[1]];
      if (nudge.i >= nudge.n) nudge = null;
    }
    // Rowan: walking frames while he moves, else standing; blinking after a hit
    const walking = H.x !== last.x || H.y !== last.y;
    last = { x: H.x, y: H.y };
    if (walking) moved++;
    if (heroFrames) {
      // his fight frames (addendum C): the wind-up for the first WIND of his swing, then the slash; drinking; hurt while he
      // blinks; walking; else standing ready. Mirrored to face the foe.
      const HF = heroFrames, n = ticks(content.battle.arena.hero.swing);
      if (H.state === 'roll' && HF.roll && a.dodge) {
        // the dodge roll (addendum F): its frames once through, in order, over the roll
        const k = Math.min(HF.roll.length - 1, Math.floor((a.dodge.n - H.left) * HF.roll.length / a.dodge.n));
        h.hero.frame(HF.roll[k]);
      } else {
      // fight redesign step 1: a critical holds on his raised blade (frames raise) through its hold; after a blow, its poses (movePose),
      // given up when he walks off
      if (moveNow && walking && moveNow.t > 2) moveNow = null;
      const held = blow && blow.kind === 'crit' && !blow.landed && HF.raise ? HF.raise : HF[FZ.pose || 'strike'];
      const pose = movePose(HF);
      const list = holding && tray && !tray.foe && held ? held
        : pose ? pose
        : H.state === 'swing' ? (H.left > n - Math.ceil(n * WIND) ? HF.wind : HF.strike)
        : drinking && H.state === 'still' ? HF.drink : H.blink > 0 || (a.settle > 0 && hitWho === 'hero') ? HF.hurt : walking ? HF.walk : HF.stand;
      heroFrameNow = list[Math.floor((list === HF.walk ? moved : anim) / WALK_EVERY) % list.length];
      h.hero.frame(heroFrameNow);
      if (h.hero.flip) h.hero.flip(heroFlip());
      }
    } else {
      const walk = cast.frame.walk[H.face];
      h.hero.frame(walking ? walk[Math.floor(moved / WALK_EVERY) % walk.length] : cast.frame.stand[H.face]);
    }
    h.hero.move(...heroAt());
    // blinking, but never hidden while a roll holds the fight (play notes 9 Dec #5: frozen on a hidden beat, a body vanished for 1.5 s)
    h.hero.show(a.hold > 0 || !!L.tray || H.blink === 0 || Math.floor(H.blink / 4) % 2 === 0);
    // the tint over Rowan: red while he blinks from a hit, blue while he drinks
    if (H.state !== 'still') drinking = false;
    const tint = drinking ? L.inks.drink : H.blink > 0 ? L.inks.hurt : null;
    if (tint && L.tint > 0) {
      const [x, y] = heroAt(), [s, w, , hh] = heroLook();
      rectOn('tint', x, y, w * s, hh * s, ink(tint), L.tint);
    } else rectOff('tint');
    // the slash lasts while he swings
    if (h.slash && H.state !== 'swing') { h.slash.destroy(); h.slash = null; }
    // the foe: its frames by state, or the portrait bobbing; blinking after a hit; "!" over it during its tell
    if (frames) {
      // still: under a quarter pixel moved over the last 6 steps (the room's own steps, not the screen's frames)
      if (!foeWas || foeWas.steps !== a.steps) {
        const moved = foeWas ? Math.hypot(F.x - foeWas.x, F.y - foeWas.y) : 0;
        const gap = Math.abs(F.x - H.x);
        if (foeWas && moved >= 0.05) foeDir = gap > foeWas.gap ? 1 : -1;
        foeWas = { x: F.x, y: F.y, steps: a.steps, gap, n: moved < 0.05 ? (foeWas ? foeWas.n + 1 : 0) : 0 };
        foeStill = foeWas.n >= 6;
      }
      // addendum C: its strike frames while its picture lunges, its recoil frames just after (each when it has them)
      // fight step 2 (the author, 15 Dec: "make the positions of the enemies the best indicators"): the pose says the moment: on
      // guard (hovering, backing off) frames.guard; recovering, open, frames.spent; each left out, as before
      const list = F.state === 'tell' ? frames.tell : lunge.foe && lunge.foe.again && lunge.foe.i < Math.floor(lunge.foe.n * (FZ.at ?? 0.5) / 2) ? frames.tell : lunge.foe && frames.strike ? frames.strike
        : recoil > 0 && frames.recoil ? frames.recoil : F.blink > 0 ? frames.hurt
        : F.state === 'recover' && frames.spent ? frames.spent : (F.state === 'hover' || F.state === 'out' || F.state === 'guard' || (F.state === 'approach' && F.moves.advance === 'guard')) && frames.guard ? frames.guard
        // its resting stance (the author, 15 Dec: "every character should have a default stance"; "First walk frame is enough"):
        // standing still it holds its stance (frames.stance, else its first walk frame) and only walks while it moves
        : foeStill ? (frames.stance || [frames.walk[0]]) : frames.walk;
      h.foe.frame(frames.seq ? seqFrame(F) : list[Math.floor(anim / WALK_EVERY) % list.length]);
      if (frames.faces && h.foe.flip) h.foe.flip(foeFlip());
    }
    h.foe.move(...foeAt());
    // with the tray (10 Dec: "enemy disappearing after a hit") a hit shows by its hurt frames, never by vanishing
    // a foe beaten by the blow stays (its hurt frames) until the win's show blinks it away, so the tray's dice are read with it
    h.foe.show((F.state !== 'dead' || (!!L.tray && !!done)) && (a.hold > 0 || !!L.tray || F.blink === 0 || Math.floor(F.blink / 4) % 2 === 0));
    if (L.tell && L.tell.text && F.state === 'tell' && !h.tell) h.tell = engine.text.write(L.layer, ...textAt({ x: F.x, y: F.y - shape.lift }, L.tell.at), L.tell.text, { ink: L.inks.tell });
    if (h.tell) { if (F.state !== 'tell') { h.tell.destroy(); h.tell = null; } else h.tell.move(...textAt({ x: F.x, y: F.y - shape.lift }, L.tell.at)); }
    // fight step 2: a recovering foe is open (Rowan's advantage): a gold mark over it, where its "!" was (layouts arena.open)
    // big and edged (open.scale), centred over the foe like the "!", bobbing a pixel so the eye finds it
    if (L.open) {
      const k = L.open.scale || 1, [ox, oy] = textAt({ x: F.x, y: F.y - shape.lift }, L.open.at || L.tell.at), bob = Math.floor(anim / 8) % 2;
      const x0 = ox - Math.round((FS * k) / 2) + 4, y0 = oy - FS * (k - 1) - bob;
      if (F.state === 'recover' && !a.over && !openMark) openMark = { parts: bigText(L.open.text, x0, y0, L.open.ink || L.inks.crit, k), x0, y0 };
      if (openMark && (F.state !== 'recover' || a.over)) { openMark.parts.forEach((q) => q.h.destroy()); openMark = null; }
      else if (openMark) { for (const q of openMark.parts) q.h.move(q.x + x0 - openMark.x0, q.y + y0 - openMark.y0); }
    }
    // the die tumbles over the target during the hold (its faces from the looks dice), then shows the real d20 and the word
    if (die) {
      if (a.hold === 0) { die.face.destroy(); die.label.destroy(); die = null; }
      else if (a.hold > SHOW) {
        const looks = engine.looks || { int: (n) => Math.floor(Math.random() * n) };
        die.face.set(String(looks.int(20) + 1));
      } else {
        die.face.set(String(die.e.d20));
        // the word: big over the fight when the game has layouts.arena.word (addendum D), else small over the target
        if (!die.said) { die.said = true; said(die.e, die.text); }
        if (!L.word) die.label.set(die.text);
      }
    }
    // the hit-stop's white body (fight redesign step 1, as in Capcom's arcade fights): the one the blow hit, while the stop lasts
    if (a.stop === 0) hitWho = null;
    const white = IM && a.stop > 0 && hitWho ? ink(IM.white) : null;
    if (typeof h.foe.fill === 'function') h.foe.fill(hitWho === 'foe' ? white : null);
    if (typeof h.hero.fill === 'function') h.hero.fill(hitWho === 'hero' ? white : null);
    if (TR && IM) looks(still);
    if (roll) drawRoll();
    if (tray) drawTray();
    if (word) drawWord();
    fadeAll();
    drawBars();
  }

  /** The floating numbers, the damage numbers and the big word go on fading even while the fight does not step (10/12 review
   *  note 5, the author: "the damage should disappear always after a few seconds"): draw() calls this each step, update() each
   *  step's worth of time while the fight waits (the win, the B menu, the help). */
  function fadeAll() {
    // floating numbers rise and go
    for (const f of floats) {
      f.left--;
      f.handle.move(Math.round(f.x), Math.round(f.y - L.float.rise * (1 - f.left / L.float.life)));
      if (f.left <= 0) f.handle.destroy();
    }
    floats = floats.filter((f) => f.left > 0);
    // the damage numbers at the panels drop and go
    for (const d of drops) {
      d.left--;
      const dy = Math.round(L.dmg.drop * (1 - d.left / d.life));
      for (const q of d.parts) q.h.move(q.x, q.y + dy);
      if (d.left <= 0) d.parts.forEach((q) => q.h.destroy());
    }
    drops = drops.filter((d) => d.left > 0);
  }

  /** The dice tray (layouts.arena.tray; 10/12 review note 6, approved 10 Dec: "This is perfect"). Its wood and felt along the
   *  screen's foot (tray.boxes: [x, y, w, h, ink name] drawn in order), and the dice sheets of this fight's two colours
   *  (tray.dice.sheet with {d} the die, d4 to d20, and {c} the colour; frames of tray.dice.size px): Rowan's tray.colours.hero; the
   *  foe's its battle.json moves entry's `dice`, else tray.colours.types by its SRD type, else tray.colours.foe. */
  async function openTray(spec) {
    const T2 = L.tray, D = T2.dice, mv = (content.battle.moves || {})[spec.foeId] || {};
    const type = String((spec.foe && spec.foe.type) || '').toLowerCase();
    trayColour = { hero: T2.colours.hero, foe: mv.dice || (T2.colours.types || {})[type] || T2.colours.foe };
    // the dice sheets asked for together (engine audit F9): one loader batch
    const sheets = [];
    for (const c of new Set([trayColour.hero, trayColour.foe])) {
      for (const d of Object.keys(D.faces)) sheets.push(D.sheet.replace('{d}', d).replace('{c}', c));
    }
    await Promise.all(sheets.map((key) => engine.screen.loadSheet(key, key, D.size, D.size)));
    // the dim over the scene while a roll freezes it (tray.freeze {dim: [x, y, w, h], ink, alpha}), under the tray and the words
    if (T2.freeze) { h.trayDim = engine.draw.rect(L.layer, ...T2.freeze.dim, ink(T2.freeze.ink), T2.freeze.alpha); h.trayDim.show(false); }
    h.trayBoxes = T2.boxes.map(([x, y, w, hh, k]) => engine.draw.rect(L.layer, x, y, w, hh, ink(T2.inks[k]), 1));
  }

  /** A die of the tray: its sheet's frame (tumbling: one of tray.dice.tumble, a new one every 5 steps; at rest tray.dice.rest) at
   *  [x, y]; at rest its number centred on the die's face (tray.dice.faces.<d>: the face's middle in the frame), in the game's font
   *  with a one-pixel dark edge (inks.num_edge), gold (inks.num; a natural 20 inks.nat20). Handles: {s, n}. */
  function trayDie(d, colour, x, y, value, old) {
    const D = L.tray.dice, key = D.sheet.replace('{d}', d).replace('{c}', colour);
    const rest = value !== null && value !== undefined;
    const fr = rest ? D.rest : D.tumble[Math.floor(tray.t / 5) % D.tumble.length];
    const out = old || { s: engine.draw.sprite(L.layer, key, fr, Math.round(x), Math.round(y)), n: null };
    out.s.frame(fr); out.s.move(Math.round(x), Math.round(y));
    if (rest && !out.n) {
      const str = String(value), [fx, fy] = D.faces[d];
      const tx = Math.round(x + fx - (FS * str.length - 1) / 2), ty = Math.round(y + fy - (FS - 1) / 2);
      // a natural 1 in its own red (fight redesign step 1: looks only), when the tray has the ink
      const nk = d === 'd20' && value === 20 ? 'nat20' : d === 'd20' && value === 1 && L.tray.inks.nat1 ? 'nat1' : 'num';
      out.n = edged(str, tx, ty, L.tray.inks[nk]);
    }
    return out;
  }

  /** Words in the game's font with a one-pixel edge of tray inks.num_edge on four sides: [handle]. */
  function edged(str, x, y, colour) {
    const e = ink(L.tray.inks.num_edge) ? L.tray.inks.num_edge : L.inks.edge;
    const out = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([dx, dy]) => engine.text.write(L.layer, x + dx, y + dy, str, { ink: e }));
    out.push(engine.text.write(L.layer, x, y, str, { ink: colour }));
    return out;
  }

  /** The tray's roll, a step at a time (tray.beats, seconds from the roll): the plaque with the roller's name on the tray's top
   *  edge and "needs N+" (texts battle.needs) at once; the d20 tumbles in from the left and lands at tray.d20 (beats.land); the
   *  word at tray.word (texts battle.tray hit, miss, crit; beats.word: the roll's sound and big word too); on a hit the damage dice drop in one after another from
   *  tray.dmg, tray.step apart (beats.drop, a die every beats.next), land (beats.rest after each starts) and then "+N = total"
   *  ("= total" with nothing fixed; a plain number of damage shows only "= N"). */
  function drawTray() {
    const R = tray, T2 = L.tray, B = T2.beats, I = T2.inks, at = (sec) => R.t >= ticks(sec);
    R.t++;
    if (!R.hs.plaque) {
      const [px, py, ph] = T2.plaque, w = R.name.length * FS + 10;
      R.hs.plaque = [engine.draw.rect(L.layer, px - 1, py - 1, w + 2, ph + 2, ink(I.wood_dark), 1),
        engine.draw.rect(L.layer, px, py, w, ph, ink(R.foe ? I.plaque_foe : I.plaque_hero), 1),
        engine.text.write(L.layer, px + 5, py + Math.round((ph - FS) / 2), R.name, { ink: R.foe ? I.name_foe : I.name_hero })];
      R.hs.needs = engine.text.write(L.layer, ...(R.two ? T2.two.needs : T2.needs), T.needs.replace('{n}', String(R.need)), { ink: I.dim });
    }
    // fight step 2 (the author, 15 Dec: "a more minimal way to show this - two dices rolling"): advantage or disadvantage rolls two
    // d20s side by side (tray.two.d20); the one not kept dims once they land
    if (R.two) {
      const [bx, by] = T2.two.d20, [d1, d2] = R.e.d20s, keptFirst = d1 === R.e.d20, other = keptFirst ? d2 : d1, lnd = at(B.land + (T2.two.later || 0));
      if (lnd) { R.hs.d20b = trayDie('d20', R.colour, bx, by, other, R.hs.d20b && R.hs.d20b.n ? R.hs.d20b : (R.hs.d20b && (R.hs.d20b.s.destroy(), null)));
        if (!R.dimmed) { R.dimmed = true; R.hs.d20b.s.alpha(T2.two.dim); (R.hs.d20b.n || []).forEach((q) => q.alpha && q.alpha(T2.two.dim)); } }
      else { const k = 1 - Math.pow(1 - Math.min(1, R.t / ticks(B.land + (T2.two.later || 0))), 3);
        R.hs.d20b = trayDie('d20', R.colour, bx - 50 * (1 - k), by - 6 - Math.round(Math.abs(Math.sin(k * Math.PI * 2.5)) * 4 * (1 - k)), null, R.hs.d20b); }
    }
    // the d20: in from the left, a few bounces, then at rest
    const [lx, ly] = T2.d20, landed = at(B.land);
    if (landed) R.hs.d20 = trayDie('d20', R.colour, lx, ly, R.e.d20, R.hs.d20 && R.hs.d20.n ? R.hs.d20 : (R.hs.d20 && (R.hs.d20.s.destroy(), null)));
    else {
      const k = 1 - Math.pow(1 - Math.min(1, R.t / ticks(B.land)), 3);
      // a natural 20 tumbles harder (fight redesign step 1): higher bounces, a shake from side to side
      const hard = R.e.crit ? 3 : 1, side = R.e.crit ? Math.round(Math.sin(R.t * 0.5) * 3 * (1 - k)) : 0;
      R.hs.d20 = trayDie('d20', R.colour, lx - 50 * (1 - k) + side, ly - 6 - Math.round(Math.abs(Math.sin(k * Math.PI * 2)) * 4 * hard * (1 - k)), null, R.hs.d20);
    }
    if (at(B.word) && !R.hs.word) {
      const e = R.e, k = e.crit ? 'crit' : e.hit ? 'hit' : 'miss';
      R.hs.word = engine.text.write(L.layer, ...(R.two ? T2.two.word : T2.word), T.tray[k], { ink: I[k] });
      said(e, R.said);
      if (word && B.after !== undefined) word.keep = true;
    }
    const F = R.e.faces || [];
    // beats.after (the author, 10 Dec: the damage dice "should stay visible all the way until the hit indicator disappears. Those two
    // should be aligned"): the result stays that long, then the tray and the big word go together
    const all = ticks(B.drop + Math.max(0, F.length - 1) * B.next + B.rest);
    if (B.after !== undefined && R.t >= (R.e.hit ? all : ticks(B.word)) + ticks(B.after) && (!R.e.hit || R.hs.total)) {
      if (word && word.keep) clearWord();
      clearTray();
      return;
    }
    if (!R.e.hit) return;
    for (let i = 0; i < F.length; i++) {
      const start = ticks(B.drop + i * B.next), x = T2.dmg[0] + i * T2.step;
      if (R.t < start) break;
      const restNow = R.t >= start + ticks(B.rest), g = R.dmg[i];
      if (restNow) R.dmg[i] = trayDie('d' + F[i].sides, R.colour, x, T2.dmg[1], F[i].value, g && g.n ? g : (g && (g.s.destroy(), null)));
      else R.dmg[i] = trayDie('d' + F[i].sides, R.colour, x, T2.dmg[1] - Math.round(10 * (1 - (R.t - start) / ticks(B.rest))), null, g);
    }
    if (R.t >= all && !R.hs.total) {
      const p = R.e.plus, str = F.length === 0 ? '= ' + R.e.dmg : (p ? (p > 0 ? '+' : '-') + Math.abs(p) + ' ' : '') + '= ' + R.e.dmg;
      R.hs.total = engine.text.write(L.layer, T2.dmg[0] + F.length * T2.step + 2, T2.word[1], str, { ink: I.text });
      trayHurt();
    }
  }

  function clearTray() {
    if (!tray) return;
    const kill = (v) => { if (!v) return; if (Array.isArray(v)) v.forEach(kill); else if (v.destroy) v.destroy(); else { kill(v.s); kill(v.n); } };
    Object.values(tray.hs).forEach(kill); tray.dmg.forEach(kill);
    tray = null;
  }

  /** The roll's beats as parts of its hold when layouts.arena.roll.beats is not given (addendum D). */
  const BEATS = { land: 0.35, bonus: 0.5, total: 0.65, word: 0.8 };

  /** Addendum D, the roll in full (layouts.arena.roll), drawn each step of its hold over the target, at its beats (roll.beats
   *  {land, bonus, total, word}: parts of the hold, else BEATS; the percentages below are BEATS'): the die, which tumbles for the
   *  first 35% of the hold, then lands on the d20 (its number in inks.nat20 for a 20, else inks.number, at roll.face_scale, else
   *  roll.scale; on a picture, its box's middle and top at the picture's face_at, or nat20_at for a 20; on the box, centred); from 50% the bonus beside it ("+5", inks.text); from 65% the total
   *  ("= 19", inks.total) and under the die the AC to reach (texts battle.ac, inks.ac); from 80% the result (said). The die is
   *  roll.picture when the game has one ({sheet, size, tumble, face, nat20?: frames; face_at, nat20_at?: [x, y] in the picture}: frames of the sheet, loaded in open()), else a box of
   *  roll.size pixels (inks.face, its edge inks.number, corners of 4 px) whose number tumbles (the looks dice). The bonus and total
   *  at roll.scale; the line moved left or right to stay on the screen. All of it goes when the hold ends. */
  function drawRoll() {
    const R = roll, Lr = L.roll, P = Lr.picture, n = a.holdLen, el = n - a.hold;
    if (a.hold === 0) { clearRoll(); return; }
    const k = Lr.scale, fk = Lr.face_scale || k;
    const [dw, dh] = P ? P.size : [Lr.size, Lr.size];
    const bonusS = (R.bonus < 0 ? '-' : '+') + Math.abs(R.bonus), totalS = '= ' + R.total;
    const width = dw + FS * k * (2 + bonusS.length + totalS.length);
    const at = textAt(R.on, Lr.at);
    const x = Math.max(4, Math.min(engine.screen.w - 4 - width, at[0])), y = Math.max(0, at[1]);
    const ty = y + Math.round((dh - FS * k) / 2);
    const B = Lr.beats || BEATS, landed = el >= Math.round(n * B.land), nat = landed && R.e.d20 === 20;
    if (P) {
      // the die's picture (roll.picture): its tumble frames in turn, a new one every 3 steps; landed, its face (nat20 for a 20)
      const list = landed ? (nat && P.nat20 ? P.nat20 : P.face) : P.tumble;
      if (!R.hs.face) R.hs.face = engine.draw.sprite(L.layer, P.sheet, list[0], x, y);
      R.hs.face.frame(list[landed ? 0 : Math.floor(el / 3) % list.length]);
      if (landed && !R.landed) {
        // the number's box centred on the picture's face spot (face_at, or nat20_at for a 20): [the box's middle x, its top y]
        const [fx, fy] = (nat && P.nat20_at) || P.face_at, num = String(R.e.d20);
        R.hs.num = engine.text.write(L.layer, x + fx - Math.round(num.length * FS * fk / 2), y + fy, num, { ink: L.inks[nat ? 'nat20' : 'number'], scale: fk });
        R.landed = true;
      }
    } else {
      if (!R.hs.face) R.hs.face = engine.draw.box(L.layer, x, y, dw, dh, { fill: ink(L.inks.face), edge: ink(L.inks.number), radius: 4 });
      if (landed ? !R.landed : el % 3 === 0) {
        const looks = engine.looks || { int: (m) => Math.floor(Math.random() * m) };
        const num = String(landed ? R.e.d20 : looks.int(20) + 1);
        if (R.hs.num) R.hs.num.destroy();
        R.hs.num = engine.text.write(L.layer, x + Math.round((dw - num.length * FS * fk) / 2), y + Math.round((dh - FS * fk) / 2), num, { ink: L.inks[nat ? 'nat20' : 'number'], scale: fk });
        R.landed = landed;
      }
    }
    if (el >= Math.round(n * B.bonus) && !R.hs.bonus) R.hs.bonus = engine.text.write(L.layer, x + dw + FS * k, ty, bonusS, { ink: L.inks.text, scale: k });
    if (el >= Math.round(n * B.total) && !R.hs.total) {
      R.hs.total = engine.text.write(L.layer, x + dw + FS * k * (2 + bonusS.length), ty, totalS, { ink: L.inks.total, scale: k });
      R.hs.ac = engine.text.write(L.layer, x, y + dh + 3, T.ac.replace('{ac}', String(R.ac)), { ink: L.inks.ac });
    }
    if (el >= Math.round(n * B.word) && !R.done) { R.done = true; said(R.e, R.said); }
  }

  function clearRoll() {
    if (!roll) return;
    for (const t of Object.values(roll.hs)) t.destroy();
    roll = null;
  }

  /** Addendum D, the big word (layouts.arena.word): centred on word.at's x with its top at word.at's y, at word.scale times the
   *  font (fewer when the word would not fit the screen less 16 px), one size larger for its first word.grow s (when that still
   *  fits), with an edge of inks.edge one half the scale wide on four sides; in the result's ink; gone after word.life s. */
  function showWord(str, kind) {
    clearWord();
    const n = ticks(L.word.life);
    word = { str, ink: L.inks[kind], n, left: n, g: L.word.grow ? ticks(L.word.grow) : 0, k: 0, hs: [] };
  }

  function drawWord() {
    const W = L.word, len = [...word.str].length;
    const most = Math.max(1, Math.floor(engine.screen.w / (len * FS)));
    const fit = Math.max(1, Math.min(W.scale, Math.floor((engine.screen.w - 16) / (len * FS))));
    const k = word.n - word.left < word.g ? Math.min(fit + 1, most) : fit;
    if (k !== word.k) {
      for (const t of word.hs) t.destroy();
      const x = Math.round(W.at[0] - len * FS * k / 2), y = Math.max(0, Math.round(W.at[1] - (k - fit) * FS / 2));
      word.hs = bigText(word.str, x, y, word.ink, k).map((t) => t.h);
      word.k = k;
    }
    // a word the tray keeps (tray beats.after) stays until the tray clears it
    if (--word.left <= 0) { if (word.keep) word.left = 1; else clearWord(); }
  }

  function clearWord() {
    if (!word) return;
    for (const t of word.hs) t.destroy();
    word = null;
  }

  /** Addendum D: words at k times the font with an edge of inks.edge one half k wide on four sides: the four edge copies, then the
   *  words in their ink. [{h, x, y}]: each handle with its place. */
  function bigText(str, x, y, ink, k) {
    const o = Math.max(1, Math.round(k / 2));
    const at = [[x - o, y], [x + o, y], [x, y - o], [x, y + o]];
    const out = at.map(([tx, ty]) => ({ h: engine.text.write(L.layer, tx, ty, str, { ink: L.inks.edge, scale: k }), x: tx, y: ty }));
    out.push({ h: engine.text.write(L.layer, x, y, str, { ink, scale: k }), x, y });
    return out;
  }

  /**
   *
   * Addendum D, the win (layouts.arena.win), after open() has resolved 'won' and before close(): the foe blinks for win.blink s
   * and fades out over win.fade s; a quiet win.pause s; the win sound; after win.fanfare s the gains float up over Rowan
   * with the reward sound, one a win.gap s: with win.rewards the arena's own big edged lines over his head (see below), rising
   * win.rewards.rise px over the hold; without it engine.gains.show at his picture's top middle, on the arena's layer, unstacked; the screen holds win.hold s, then fades to black over win.out s (engine.fx). Resolves true when
   * done. False at once, showing nothing, when the game has no win look, the fight was not won, or winNow ended it.
   */
  async function reward(gains) {
    if (!a || a.over !== 'won' || !L.win || quick) return false;
    const W = L.win;
    // the tray's result and the big word stay while the beaten foe blinks (the author, 10 Dec: the dice should last "as long as the
    // character flashing by the hit"), then go as it fades out
    clearRoll(); if (!L.tray) clearTray();
    // it blinks 15 times a second: hidden, shown, ... (engine audit C9: by the clock)
    const n = Math.max(1, Math.round(W.blink * 15));
    await over(W.blink, (t) => h.foe.show(Math.min(n - 1, Math.floor(t * n)) % 2 === 1));
    if (!L.tray) clearWord();
    h.foe.show(true);
    await over(W.fade, (t) => { if (h.foe.alpha) h.foe.alpha(1 - t); });
    h.foe.show(false);
    clearTray(); clearWord();
    await wait(W.pause);
    play('win');
    await wait(W.fanfare);
    const list = (gains || []).filter((g) => g && (g.kind === 'item' || g.n > 0));
    const R = W.rewards;
    if (list.length && R) {
      // the arena's own reward lines (win.rewards): texts battle.reward xp, gold, item; big and edged, each centred over Rowan's
      // body, one under the other, the last win.rewards.dy above his picture's top; one a win.gap s, each with its sound
      const cx = Math.round(sx(a.hero.x)), k = R.scale, top = heroAt()[1] - R.dy - list.length * R.line;
      for (let i = 0; i < list.length; i++) {
        const g = list[i], TR = T.reward;
        const str = g.kind === 'item' ? TR.item.replace('{name}', (content.items[g.id] && content.items[g.id].name) || g.id) : TR[g.kind].replace('{n}', String(g.n));
        const w = [...str].length * FS * k, x = Math.max(4, Math.min(engine.screen.w - 4 - w, cx - Math.round(w / 2)));
        prize.push(...bigText(str, x, top + i * R.line, L.inks[g.kind === 'item' ? 'text' : g.kind], k));
        play('reward');
        if (i < list.length - 1) await wait(W.gap);
      }
    } else if (list.length && engine.gains) {
      const top = heroAt()[1];
      engine.gains.show(list, { at: { x: Math.round(sx(a.hero.x)), y: top }, layer: L.layer, stack: false });
      for (let i = 0; i < list.length; i++) { play('reward'); if (i < list.length - 1) await wait(W.gap); }
    }
    if (prize.length && R.rise) {
      // they rise win.rewards.rise px over the hold
      await over(W.hold, (k) => { const r = Math.round(R.rise * k); for (const t of prize) t.h.move(t.x, t.y - r); });
    } else await wait(W.hold);
    if (engine.fx && W.out) await engine.fx.fade('out', Math.round(W.out * 1000));
    return true;
  }

  /** An effect's rectangle by name in h, made once and then moved, sized, shown or hidden (engine audit F9, 14 Dec: the tint, the
   *  bars' chips and the panels' flash were destroyed and made again every step); made again only for another colour or alpha. */
  function rectOn(k, x, y, w, hh, colour, alpha) {
    const r = h[k], at = x + ',' + y + ',' + w + ',' + hh;
    if (r && r._colour === colour && r._alpha === alpha) {
      if (r._at !== at) { r.place(x, y, w, hh); r._at = at; }
      if (!r._on) { r.show(true); r._on = true; }
      return;
    }
    if (r) r.destroy();
    const n = engine.draw.rect(L.layer, x, y, w, hh, colour, alpha);
    n._colour = colour; n._alpha = alpha; n._at = at; n._on = true;
    h[k] = n;
  }
  function rectOff(k) { const r = h[k]; if (r && r._on) { r.show(false); r._on = false; } }

  /** The HP bars' drain and fill and the panels' flash (addendum B). A draw of its own each step: the light chip over the lost part
   *  shrinks to the bar's new end; a heal's chip grows from the old end, and the bar takes its new value when it is full. */
  function drawBars() {
    for (const who of ['hero', 'foe']) {
      const key = who === 'hero' ? 'chipHero' : 'chipFoe', fk = who === 'hero' ? 'flashHero' : 'flashFoe';
      let chip = false;
      const g = bars[who];
      if (g) {
        g.i++;
        const [x, y, w, hh] = L.bars[who], fw = (v) => Math.round(w * Math.max(0, Math.min(1, v / g.max)));
        if (g.kind === 'hit') {
          const t = Math.max(0, Math.min(1, (g.i - g.wait) / g.n));
          const cw = Math.round((fw(g.from) - fw(g.to)) * (1 - t));
          if (cw > 0) { rectOn(key, x + fw(g.to), y, cw, hh, ink(L.inks.chip), 1); chip = true; }
          const lab = who === 'hero' ? h.heroHp : h.foeHp;
          if (lab && L.dmg && L.dmg.count) lab.set(`${Math.round(g.from - (g.from - g.to) * t)}/${g.max}`);
        } else {
          const cw = Math.round((fw(g.to) - fw(g.from)) * Math.min(1, g.i / g.n));
          if (cw > 0 && g.i < g.n) { rectOn(key, x + fw(g.from), y, cw, hh, ink(L.inks.heal), 1); chip = true; }
          if (g.i >= g.n) (who === 'hero' ? h.heroBar : h.foeBar).set(g.to, g.max);
        }
        if (g.i >= g.n + (g.wait || 0)) bars[who] = null;
      }
      if (!chip) rectOff(key);
      const P = L.panels && L.panels[who];
      if (flash[who] > 0 && P) { flash[who]--; rectOn(fk, ...P.panel, ink(L.inks.flash), 0.5); }
      else { if (flash[who] > 0) flash[who]--; rectOff(fk); }
    }
  }

  function view() {
    if (!a) return null;
    const side = (s) => ({ x: s.x, y: s.y, hp: s.hp, maxHp: s.maxHp, state: s.state });
    return { steps: a.steps, hold: a.hold, over: a.over, canPause: canPause(a), boss: a.boss, menu: !!menu, help: helping,
      bar: menu && menu.bar ? { index: menu.bar.index, ids: [...menu.bar.ids] } : null,
      hero: { ...side(a.hero), face: a.hero.face }, foe: { ...side(a.foe), bold: a.foe.bold }, log: [...log], lastRoll,
      shown: { ...shown }, tray: tray ? { t: tray.t, by: tray.e.by, word: !!tray.hs.word, total: !!tray.hs.total, held: !!tray.hurt } : null,
      // fight redesign step 1: what the blow looks like now
      look: { frame: heroFrameNow, blow: blow ? { kind: blow.kind, heavy: blow.heavy } : null, move: moveNow ? moveNow.kind : null,
        trails: trails.map((t) => ({ kind: t.kind, look: t.lookName, part: t.part, a0: t.a0, head: Math.round(t.head) })),
        stop: a.stop, word: word ? word.str : null, foeOff: Math.round(shoveOff), impact } };
  }

  /** A test set-up (hook.js actions.winBattle, through systems/battle.js win()): the foe falls at once and the fight ends 'won'.
   *  False when no fight is open or it is already over. */
  function winNow() {
    if (!a || a.over) return false;
    closeMenu();
    a.foe.hp = 0; a.foe.state = 'dead'; a.over = 'won'; quick = true;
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
    for (const p of h.wide || []) p.destroy();
    if (openMark) { openMark.parts.forEach((q) => q.h.destroy()); openMark = null; }
    foeWas = null; foeStill = false; foeSeq = null; foeOverride = null; foeStrike = 'hit'; foeDir = 0; foeBlowN = 1; seqBob = [0, 0];
    if (edgeNote) { edgeNote.hs.forEach((q) => q.destroy()); edgeNote = null; }
    cam = 0;
    for (const b of h.trayBoxes || []) b.destroy();
    if (die) { die.face.destroy(); die.label.destroy(); die = null; }
    clearRoll(); clearTray(); clearWord(); jolt = 0; jx = 0; jy = 0;
    for (const t of trails) t.hs.forEach((q) => q.destroy());
    for (const S of sparks) { S.h.destroy(); if (S.ring) S.ring.h.destroy(); }
    for (const q of polys) q.destroy();
    trails = []; sparks = []; polys = []; blow = null; moveNow = null; shove = null; nudge = null;
    for (const t of prize) t.h.destroy();
    prize = [];
    for (const f of floats) f.handle.destroy();
    floats = [];
    for (const d of drops) d.parts.forEach((q) => q.h.destroy());   // the damage numbers at the panels go with the fight
    drops = [];
    if (h.chipHero) h.chipHero.destroy();
    if (h.chipFoe) h.chipFoe.destroy();
    if (h.flashHero) h.flashHero.destroy();
    if (h.flashFoe) h.flashFoe.destroy();
    if (engine.input.top() === h.mode) engine.input.pop(h.mode);
    h = {}; a = null; done = null;
  }

  return { open, update, stepN, view, winNow, reward, close, active: () => !!a };
}

