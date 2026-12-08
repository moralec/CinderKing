// v2.mjs - browser tests of the new engine (engine/, DESIGN 8.1: the prefix `v2.`), played with real keys in headless Chromium.
// Loaded only by `node tests/run.mjs --v2`. Each test checks what is drawn (window.__game.drawn(), the screenshot) and reads the hook;
// it never sets a state up except where it says "set-up". A test whose engine part has not landed yet says so with suite.wait(why):
// the runner reports WAIT, and the same test turns on by itself the day the hook or the data it needs is there.
//
//   v2.boot     the page boots: ready, no page error, the 320x240 canvas shown in whole steps, the pixel font loaded
//   v2.screen   the canvas is exactly 2x, 4x and 2x at windows of 640x480, 1280x960 and 1000x700, centred
//   v2.text     every text drawn() reports has ink where it says (the bitmap font is drawn)
//   v2.walk     arrows move Rowan one tile; a solid cell turns him without a step; the camera follows; the over picture lies on the ground's
//   v2.doors    into Rowan's house through its door and back out, landing on the door's out cell each way
//   v2.hud      the HUD: the place's name, the gold rounded down, the HP and XP bars; laid out as ref-hud-top.png (boxes, not letters)
//   v2.talk     Elder Maren's words as the pack gives them; Orwyn's hand-over; his replies picked with the arrows, A and B
import fs from 'node:fs';
import path from 'node:path';
import { decodePng, sleep } from './lib/harness.mjs';
import { resolve } from './lib/v2data.mjs';
import { pos, idle, grid, walkTo, faceTo, box, allText, readTalk, missing, pageText, placeOf, talkOf, squash, cond, repliesNow, markAsked, onBox } from './lib/v2play.mjs';

/** the story state as the hook tells it (flags, quests), plus what the test itself knows (things given) */
export const storyState = async (t, extra = {}) => ({ ...(await t.ev('({ flags: window.__game.flags || [], quests: window.__game.quests || {} })')), has: new Set(), used: new Set(), armed: false, ...extra });

export default function (suite, ctx) {
  const D = ctx.data, OUT = path.join(ctx.here, 'out', 'v2');
  const shot = async (t, name) => { try { fs.mkdirSync(OUT, { recursive: true }); await t.shot(path.join(OUT, name + '.png')); } catch { /* no picture */ } };
  const needPlayer = async (t) => { if (!(await t.ev('!!window.__game.player'))) suite.wait('the hook has no player yet (hook.js part 2, card v2-talk-b step 607; the map comes with main.js part 2, step 605)'); };
  const needData = (what) => { if (!D.game) suite.wait('no data/game.json in the build (the game folder, --content, has none)'); if (what === 'pack' && !D.pack) suite.wait('no story pack listed in data/game.json (data/story/P.json)'); };
  const canvasBox = (t) => t.ev(`(() => { const c = document.querySelector('canvas'); if (!c) return null; const b = c.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, cw: c.width, ch: c.height, iw: innerWidth, ih: innerHeight }; })()`);

  // ------------------------------------------------------------------------------------------------ boot, screen, text
  suite.test('v2.boot', 'boot: window.__game.ready, no page error, a 320x240 canvas shown in whole steps, the pixel font loaded', async (t) => {
    await t.open();
    const g = await t.ev('({ ready: window.__game.ready, screen: window.__game.screen, mode: window.__game.mode, idle: window.__game.idle })');
    t.must(g.ready === true, `window.__game.ready is ${g.ready}`);
    t.must(g.screen && g.screen.w === 320 && g.screen.h === 240, `window.__game.screen is ${JSON.stringify(g.screen)}, not 320 x 240`);
    const c = await canvasBox(t); t.must(c, 'no canvas on the page');
    t.must(c.cw === 320 && c.ch === 240, `the canvas holds ${c.cw} x ${c.ch} pixels, not 320 x 240`);
    const k = c.w / 320; t.must(Number.isInteger(k) && k >= 1 && c.h === 240 * k, `the canvas is shown at ${c.w} x ${c.h}: not a whole step of 320 x 240`);
    t.must(k === g.screen.scale, `the canvas is shown at ${k}x but window.__game.screen.scale says ${g.screen.scale}`);
    const req = t.page().requests, font = req.filter((u) => /fonts\/[^/]+\.(png|json)(\?|$)/.test(u));
    t.must(font.length >= 2, `the pixel font (its picture and its data) was not requested (requests: ${req.filter((u) => !/^data:/.test(u)).map((u) => u.replace(/^https?:\/\/[^/]+/, '')).slice(0, 12).join(' ')})`);
    t.must(typeof g.mode === 'string' || g.mode === null, `window.__game.mode is ${JSON.stringify(g.mode)}`);
    await shot(t, '01-boot');
    return `scale ${k}, mode ${g.mode}, idle ${g.idle}`;
  });

  suite.test('v2.screen', 'screen: the canvas is exactly 2x, 4x and 2x at windows of 640x480, 1280x960 and 1000x700, centred, nearest-pixel', async (t) => {
    await t.open();
    const got = [];
    try {
      for (const [w, h, want] of [[640, 480, 2], [1280, 960, 4], [1000, 700, 2]]) {
        await t.D.resize(t.page(), w, h); await sleep(300);
        const c = await canvasBox(t), sc = await t.ev('window.__game.screen.scale');
        got.push(`${w}x${h}: ${c.w}x${c.h} at ${c.x},${c.y} (scale ${sc})`);
        t.must(c.w === 320 * want && c.h === 240 * want, `at a ${w}x${h} window the canvas is ${c.w}x${c.h}, not ${320 * want}x${240 * want} (${want}x)`);
        t.must(sc === want, `at a ${w}x${h} window window.__game.screen.scale is ${sc}, not ${want}`);
        t.must(Math.abs(c.x - (w - c.w) / 2) <= 1 && Math.abs(c.y - (h - c.h) / 2) <= 1, `at a ${w}x${h} window the canvas is not centred (at ${c.x},${c.y})`);
        const ir = await t.ev(`getComputedStyle(document.querySelector('canvas')).imageRendering`);
        t.must(/pixelated|crisp-edges/.test(ir), `the canvas is scaled with image-rendering ${ir}, not nearest-pixel`);
      }
    } finally { await t.D.resize(t.page(), 1024, 768); await sleep(200); }
    return got.join('; ');
  });

  suite.test('v2.text', 'text: every text window.__game.drawn() reports has ink inside its box (the bitmap font is drawn where it says)', async (t) => {
    await t.open();
    let texts = await t.ev('T.texts()');
    if (!texts.length) { await t.play(); texts = await t.ev('T.texts()'); }
    if (!texts.length) suite.wait('nothing writes text yet (the title page, the HUD or the talk box: cards v2-walk-b, v2-talk-a, v2-pages-a)');
    await sleep(150);
    const g = await t.grab(), bad = [];
    for (const x of texts.slice(0, 12)) {
      const cols = new Map(); let n = 0;
      for (let y = x.y; y < x.y + x.h; y++) for (let xx = x.x; xx < x.x + x.w; xx++) { const c = g.at(xx, y).join(','); cols.set(c, (cols.get(c) || 0) + 1); n++; }
      const top = Math.max(...cols.values());
      if (n && top / n > 0.97) bad.push(`${JSON.stringify(x.text.slice(0, 20))} at ${x.x},${x.y} ${x.w}x${x.h}: one colour fills ${Math.round(100 * top / n)} % of its box`);
    }
    await shot(t, '02-text');
    t.must(!bad.length, `texts with no ink where drawn() says: ${bad.slice(0, 3).join(' | ')}`);
    return `${texts.length} texts`;
  });

  // ------------------------------------------------------------------------------------------------ walking
  /** the map's ground picture and Rowan's sprite as drawn: { ground, over, rowan } (ids of systems/map.js and systems/actors.js) */
  const parts = (t) => t.ev(`(() => { const s = T.sprites(); return { ground: s.find(p => p.layer === 'ground' && /^map:/.test(p.key)) || null,
    over: s.find(p => p.layer === 'over' && /^map:.*:over$/.test(p.key)) || null, rowan: s.find(p => p.layer === 'actors' && /^sheet:rowan/.test(p.key)) || null }; })()`);
  /** where the camera should be for Rowan at x, y (systems/map.js lookAt: centred on his tile, stopped at the edges, a small map centred) */
  const camFor = (m, x, y) => { const W = 320, H = 240, mw = m.w * 16, mh = m.h * 16, c = (p, S, M) => (M < S ? -Math.floor((S - M) / 2) : Math.max(0, Math.min(M - S, Math.round(p - S / 2))));
    return { x: c(x * 16 + 8, W, mw), y: c(y * 16 + 8, H, mh) }; };

  suite.test('v2.walk', 'walk: each arrow moves Rowan one tile; towards a solid cell he turns and stays; the camera follows him; the over picture lies on the ground', async (t) => {
    needData(); await t.play(); await needPlayer(t);
    const S = D.shape.start, p0 = await pos(t);
    t.must(p0.map === S.map && p0.x === S.x && p0.y === S.y, `a new game puts Rowan at ${p0.map} ${p0.x},${p0.y}, not at the start ${D.game.start.at} (${S.map} ${S.x},${S.y})`);
    if (S.facing) t.must(p0.facing === S.facing, `at the start Rowan faces ${p0.facing}, not ${S.facing}`);
    await shot(t, '03-walk-start');
    const G = await grid(t, D, p0.map), m = D.maps[p0.map], notes = [];
    const D4 = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    // one step each way that is free, and back
    let moved = 0;
    for (const [d, back] of [['up', 'down'], ['left', 'right'], ['down', 'up'], ['right', 'left']]) {
      const p = await pos(t), [dx, dy] = D4[d];
      if (G.kind(p.x + dx, p.y + dy) !== 'free') continue;
      await t.arrow(d, 40); await idle(t);
      const q = await pos(t);
      t.must(q.x === p.x + dx && q.y === p.y + dy && q.map === p.map, `the arrow ${d} at ${p.x},${p.y} took Rowan to ${q.x},${q.y} (wanted ${p.x + dx},${p.y + dy}, one tile)`);
      t.must(q.facing === d, `after the arrow ${d} Rowan faces ${q.facing}`);
      moved++;
      await t.arrow(back, 40); await idle(t);
    }
    t.must(moved >= 2, `only ${moved} of the four ways from the start were free on the walk grid`);
    // a solid cell: find one beside a free cell near the start, walk there, press into it
    // a free cell with two solid sides (a corner): pressing the first turns him there, so the press into the second must turn him again
    let wall = null;
    for (let r = 1; r < 16 && !wall; r++) for (let y = p0.y - r; y <= p0.y + r && !wall; y++) for (let x = p0.x - r; x <= p0.x + r && !wall; x++) {
      if (G.kind(x, y) !== 'free') continue;
      const solid = Object.entries(D4).filter(([, [dx, dy]]) => G.kind(x + dx, y + dy) === 'solid').map(([d]) => d);
      if (solid.length >= 2) wall = { x, y, d: solid[1], turn: solid[0] }; }
    t.must(wall, 'no free cell with two solid sides near the start on the walk grid');
    const w = await walkTo(t, D, wall.x, wall.y); t.must(w.ok, `walking to ${wall.x},${wall.y} by the arrows: ${w.why}`);
    await t.arrow(wall.turn, 40); await idle(t);     // the first solid side: he turns, and stays
    const a = await pos(t); await t.arrow(wall.d, 40); await idle(t); const b = await pos(t);
    t.must(b.x === a.x && b.y === a.y, `the arrow ${wall.d} into the solid cell moved Rowan from ${a.x},${a.y} to ${b.x},${b.y}`);
    t.must(b.facing === wall.d, `the arrow ${wall.d} into a solid cell did not turn Rowan (facing ${b.facing})`);
    notes.push(`${w.steps} steps by path to ${wall.x},${wall.y}`);
    // the camera: the ground picture is drawn at minus the camera, which follows Rowan's tile
    const pr = await parts(t);
    t.must(pr.ground, `no ground picture of the map is drawn (a part on the layer ground with an id "map:<id>"); parts: ${JSON.stringify((await t.ev('T.sprites()')).slice(0, 6).map((p) => p.layer + ':' + p.key))}`);
    for (let i = 0; i < 4; i++) {
      const p = await pos(t), cam = camFor(m, p.x, p.y), g = (await parts(t)).ground;
      t.must(Math.abs(g.x + cam.x) <= 1 && Math.abs(g.y + cam.y) <= 1, `with Rowan at ${p.x},${p.y} the map is drawn at ${g.x},${g.y}; a camera that follows him puts it at ${-cam.x},${-cam.y}`);
      const d = Object.entries(D4).find(([, [dx, dy]]) => G.kind(p.x + dx, p.y + dy) === 'free'); if (!d) break;
      await t.arrow(d[0], 40); await idle(t);
    }
    if (pr.rowan) { const p = await pos(t), g = (await parts(t)).ground, r = (await parts(t)).rowan;
      t.must(Math.abs((r.x + r.w / 2) - (g.x + p.x * 16 + 8)) <= 2, `Rowan's sprite is drawn at x ${r.x} (${r.w} wide), not centred on his tile ${p.x} (map at x ${g.x})`); }
    else notes.push('Rowan\'s sprite (sheet:rowan-*) not found in drawn()');
    if (m.over) { t.must(pr.over, `the map file has an over picture (${m.over}) but no part on the layer over is drawn`);
      const o = (await parts(t)).over, g = (await parts(t)).ground; t.must(o.x === g.x && o.y === g.y, `the over picture is at ${o.x},${o.y}, the ground at ${g.x},${g.y}: they must move together`); }
    await shot(t, '04-walk');
    return notes.join('; ');
  });

  suite.test('v2.doors', 'doors: through Rowan\'s house door and back out, landing on each door\'s out cell, facing away from the door', async (t) => {
    needData(); await t.play(); await needPlayer(t);
    const S = D.shape.start, m = D.maps[S.map];
    const door = m.doors.find((d) => d.to && d.out && d.out.x === S.x && d.out.y === S.y) || m.doors.find((d) => d.to && D.maps[d.to.split('#')[0]]);
    t.must(door, `no door with a room on ${S.map} in the map file`);
    const into = async (dd, where) => { const r = await walkTo(t, D, dd.out.x, dd.out.y); t.must(r.ok, `${where}: walking to the door's out cell ${dd.out.x},${dd.out.y}: ${r.why}`);
      const dir = { [`0,-1`]: 'up', [`0,1`]: 'down', [`-1,0`]: 'left', [`1,0`]: 'right' }[`${dd.x - dd.out.x},${dd.y - dd.out.y}`];
      const before = await pos(t); await t.arrow(dir, 60);
      await t.ev(`T.until(() => window.__game.player.map !== ${JSON.stringify(before.map)} && window.__game.idle, 4000)`); await idle(t, 4000);
      return dir; };
    const dir = await into(door, `${S.map} door ${door.name}`);
    const want = resolve(D, door.to), p1 = await pos(t);
    t.must(p1.map === want.map, `the arrow ${dir} into the door ${door.name} left Rowan on ${p1.map} ${p1.x},${p1.y}; the door leads to ${door.to}`);
    t.must(p1.x === want.x && p1.y === want.y, `through ${door.name} Rowan lands at ${p1.x},${p1.y}, not on ${door.to}'s out cell ${want.x},${want.y}`);
    if (want.facing) t.must(p1.facing === want.facing, `through ${door.name} Rowan faces ${p1.facing}, not ${want.facing} (away from the door)`);
    await shot(t, '05-door-in');
    const room = D.maps[want.map], back = room.doors.find((d) => d.to && d.to.split('#')[0] === S.map && d.out);
    t.must(back, `the room ${want.map} has no door back to ${S.map}`);
    await into(back, `${want.map} door ${back.name}`);
    const p2 = await pos(t), home = resolve(D, back.to);
    t.must(p2.map === S.map && p2.x === home.x && p2.y === home.y, `back out through ${back.name} Rowan is at ${p2.map} ${p2.x},${p2.y}, not on ${back.to} (${home.x},${home.y})`);
    await shot(t, '06-door-out');
    return `${S.map}#${door.name} -> ${door.to} -> ${back.to}`;
  });

  // ------------------------------------------------------------------------------------------------ the HUD
  const REF = path.join(ctx.here, '..', 'board', 'designs', 'screen-320', 'ref-hud-top.png');
  suite.test('v2.hud', 'HUD: the place\'s name, the gold rounded down, HP and XP bars; its panels laid out as ref-hud-top.png (boxes and colours, not letters)', async (t) => {
    needData(); await t.play(); await needPlayer(t);
    const hud = await t.ev(`({ texts: T.texts().filter(x => x.layer === 'hud'), parts: T.sprites().filter(x => x.layer === 'hud') })`);
    if (!hud.texts.length && !hud.parts.length) suite.wait('nothing is drawn on the layer hud (pages/hud.js, card v2-walk-b, wired by main.js part 2)');
    const p = await pos(t), name = D.maps[p.map].name, gold = Math.floor(D.game.start.gold || 0);
    const words = hud.texts.map((x) => x.text.trim());
    t.must(words.includes(name), `the HUD does not name the place "${name}" (it writes: ${JSON.stringify(words)})`);
    t.must(words.includes(String(gold)), `the HUD does not show the gold ${gold} (it writes: ${JSON.stringify(words)})`);
    t.must(!words.some((w) => /\d\.\d/.test(w)), `the HUD writes a number with a fraction: ${JSON.stringify(words)}`);
    const boxes = hud.parts.filter((x) => x.kind === 'box'), rects = hud.parts.filter((x) => x.kind === 'rect');
    t.must(boxes.some((b) => Math.abs(b.x - 4) <= 2 && Math.abs(b.y - 4) <= 2), `no HUD panel at the top left (4, 4) (boxes: ${JSON.stringify(boxes.map((b) => [b.x, b.y, b.w, b.h]))})`);
    t.must(boxes.some((b) => Math.abs(b.x + b.w - 316) <= 2 && Math.abs(b.y - 4) <= 2), `no HUD panel whose right edge is 4 px from the screen's (boxes: ${JSON.stringify(boxes.map((b) => [b.x, b.y, b.w, b.h]))})`);
    t.must(rects.length >= 2, `the HP and XP bars: ${rects.length} filled bars drawn on the HUD, wanted 2 or more`);
    // the picture: colours at the panel, heart, bars and star of the approved HUD (drawn at 3.2x), letters left out
    await sleep(150); const g = await t.grab(); let ok = 0; const off = [];
    if (fs.existsSync(REF)) {
      const ref = decodePng(fs.readFileSync(REF)), at = (x, y) => { const sx = Math.round(x * 3.2 + 1.6), sy = Math.round(y * 3.2 + 1.6), o = (sy * ref.w + sx) * ref.bpp; return [ref.px[o], ref.px[o + 1], ref.px[o + 2]]; };
      const pts = [['the heart', 12, 12], ['the heart', 11, 11], ['the HP bar', 50, 12], ['the star', 12, 26], ['the XP bar', 80, 27], ['the left panel', 60, 20], ['the left panel', 60, 6], ['the right panel', 300, 6]];
      for (const [what, x, y] of pts) { const a = g.at(x, y), b = at(x, y); if (Math.abs(a[0] - b[0]) <= 45 && Math.abs(a[1] - b[1]) <= 45 && Math.abs(a[2] - b[2]) <= 45) ok++; else off.push(`${what} at ${x},${y}: screen ${a} picture ${b}`); }
      t.must(ok >= 6, `the HUD does not look like ref-hud-top.png at ${off.length} of ${pts.length} points: ${off.slice(0, 3).join(' | ')}`);
    } else t.note('ref-hud-top.png not found: the picture was not compared');
    await shot(t, '07-hud');
    return `${name}, ${gold} gp; ${ok} picture points match`;
  });

  // ------------------------------------------------------------------------------------------------ talk
  /** the reply under the cursor ('▶' on the box layer, systems/talk.js), as drawn */
  const cursorRow = (t) => t.ev(`(() => { const b = T.texts().filter(x => x.layer === 'box'), c = b.find(x => /^\\s*[▶>]\\s*$/.test(x.text)); if (!c) return null;
    const r = b.filter(x => x !== c && Math.abs(x.y - c.y) <= 3 && x.x > c.x).sort((p, q) => p.x - q.x)[0]; return r ? r.text : null; })()`);

  suite.test('v2.talk', 'talk: Elder Maren says what the story pack gives her, one line a press; Orwyn\'s hand-over; his replies picked with the arrows and A, B picks the last', async (t) => {
    needData('pack'); await t.play(); await needPlayer(t);
    if (!(await t.ev('"dialogueOpen" in window.__game'))) suite.wait('the hook has no dialogueOpen yet (hook.js part 2, card v2-talk-b)');
    let S = await storyState(t);
    // Elder Maren: plain lines, one a press, in turn
    const at = placeOf(D, 'elder-maren', S); t.must(at, 'the pack places Elder Maren nowhere now');
    const talk = talkOf(D, 'elder-maren', S); t.must(talk, 'the pack gives Elder Maren no talk now');
    let f = await faceTo(t, D, at.x, at.y); t.must(f.ok, `to Elder Maren at ${at.map} ${at.x},${at.y}: ${f.why}`);
    const heard = [];
    for (let i = 0; i < (talk.turn ? talk.greet.length : 1); i++) { await t.A(120); heard.push((await readTalk(t)).join('\n')); }
    await shot(t, '08-talk-maren');
    const want = talk.turn ? talk.greet.map(pageText) : talk.greet.map(pageText);
    if (talk.turn) want.forEach((w, i) => t.must(squash(heard[i]).includes(squash(w)), `press ${i + 1} on Elder Maren drew ${JSON.stringify(heard[i].slice(0, 120))}, not her line ${JSON.stringify(w)}`));
    else { const miss = missing(heard, want); t.must(!miss.length, `Elder Maren's talk misses ${JSON.stringify(miss[0])}`); }
    t.must(!(await t.ev('window.__game.dialogueOpen')), 'after her last line the box is still open');
    // Orwyn: the hand-over (the quest goes up one), then his replies
    const oat = placeOf(D, 'orwyn', S); t.must(oat, 'the pack places Orwyn nowhere now');
    const hand = talkOf(D, 'orwyn', S);
    // he may come to Rowan as he walks near (an `approach` trigger, docs/designs/npc-approach): his talk opens by itself then, and
    // the walk reads it (onBox); else Rowan faces him and presses A
    const ap = ((D.pack && D.pack.triggers) || []).find((x) => x.approach === 'orwyn' && cond(x.when, S));
    let pages = null;
    if (ap) onBox(async () => { if (!/orwyn/i.test(await box(t))) return false; pages = await readTalk(t); return true; });
    try { f = await faceTo(t, D, oat.x, oat.y); } finally { onBox(null); }
    if (ap) t.must(pages, `Orwyn did not come to Rowan as he walked near (${ap.id})`);
    else { t.must(f.ok, `to Orwyn at ${oat.map} ${oat.x},${oat.y}: ${f.why}`); await t.A(120); pages = await readTalk(t); }
    const miss = missing(pages, hand.greet); t.must(!miss.length, `Orwyn's talk did not draw ${JSON.stringify(miss[0])} (drew ${pages.length} pages)`);
    await t.ev('T.until(() => !window.__game.dialogueOpen && window.__game.idle, 3000)');
    S = await storyState(t);
    const talk2 = talkOf(D, 'orwyn', S);
    if (!talk2 || !talk2.replies) return `Maren ${heard.length} lines; Orwyn ${pages.length} pages; no replies at this stage`;
    // where he stands now (an approach leaves him beside Rowan, or walks him on to his `then` spot)
    const live = ((await t.ev('window.__game.places')) || []).find((p) => p.who === 'orwyn') || oat;
    f = await faceTo(t, D, live.x, live.y); t.must(f.ok, `to Orwyn at ${live.x},${live.y} for his replies: ${f.why}`);
    await t.A(120);
    const asked = new Set(), shown = repliesNow(talk2, S, asked), hidden = talk2.replies.filter((r) => !shown.includes(r) && !shown.some((s) => s.say === r.say));
    const upTo = await readTalk(t, { stop: (txt) => shown.every((r) => squash(txt).includes(squash(r.say))) });
    const last = upTo[upTo.length - 1] || '';
    for (const r of shown) t.must(squash(last).includes(squash(r.say)), `Orwyn's replies do not show ${JSON.stringify(r.say)} (box: ${JSON.stringify(last.slice(0, 160))})`);
    for (const r of hidden) t.must(!squash(last).includes(squash(r.say)), `Orwyn's replies show ${JSON.stringify(r.say)}, whose condition ${JSON.stringify(r.when)} is false now`);
    await shot(t, '09-talk-replies');
    // the second reply with ArrowDown and A: its pages, then back to the replies
    const pick = shown.findIndex((r, i) => i > 0 && !r.leave);
    if (pick > 0) {
      for (let i = 0; i < 6 && squash(await cursorRow(t) || '') !== squash(shown[pick].say); i++) await t.arrow('down', 120);
      t.must(squash(await cursorRow(t) || '') === squash(shown[pick].say), `ArrowDown never put the cursor on ${JSON.stringify(shown[pick].say)} (cursor on ${JSON.stringify(await cursorRow(t))})`);
      await t.A(120); markAsked(talk2, shown[pick], asked);
      const now = repliesNow(talk2, S, asked);   // an asked reply is gone or shown as its follow-up (card V2RA)
      const got = await readTalk(t, { stop: (txt) => now.every((r) => squash(txt).includes(squash(r.say))) });
      const m2 = missing(got, shown[pick].pages || []); t.must(!m2.length, `after A on ${JSON.stringify(shown[pick].say)} the box did not draw ${JSON.stringify(m2[0])}`);
      t.must(squash(got[got.length - 1] || '').includes(squash(shown[0].say)), 'after the reply\'s pages the replies did not come back');
    }
    // B picks the last reply
    const lastR = shown[shown.length - 1];
    await t.B(120); const tail = await readTalk(t);
    const m3 = missing(tail, lastR.pages || []); t.must(!m3.length, `B on Orwyn's replies did not pick the last one (${JSON.stringify(lastR.say)}): missing ${JSON.stringify(m3[0])}`);
    if (lastR.leave) t.must(!(await t.ev('window.__game.dialogueOpen')), `the last reply ${JSON.stringify(lastR.say)} leaves, but the box is still open`);
    return `Maren ${heard.length} lines; Orwyn's hand-over ${pages.length} pages; ${shown.length} replies shown, ${hidden.length} hidden`;
  });
}
