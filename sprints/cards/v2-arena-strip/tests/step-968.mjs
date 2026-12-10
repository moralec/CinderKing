// step 968 (systems/arena.js: the strip): node plans/v2-arena-strip/tests/step-968.mjs   (in the build folder; exit 0 = pass)
// Design action-battle, addendum A: the room is drawn with its top left at layouts.arena.at and layouts.arena.zoom screen pixels a
// room pixel. Rowan, the foe, the slash and the tint scale with it; text offsets (die, word, numbers, tell) are screen pixels from
// the body's screen spot. The picture is drawn once at layouts.arena.picture_at. layouts.arena.panels draws Rowan's panel (his name,
// HP as numbers, kept up to date) and the foe's (its name) under the bars. A foe with frames that say which way they face
// (frames.faces) is mirrored when Rowan is on its other side. Left out, all is as before (step 960 checks that).
import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-968: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-968: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
const here = path.dirname(new URL(import.meta.url).pathname);
const J = JSON.stringify;
try {
  const { F, stage, spec } = await import(pathToFileURL(path.join(here, '_stage.mjs')).href);
  const Ar = await import(pathToFileURL(path.resolve(process.cwd(), 'systems/arena.js')).href);
  const STRIP = { at: [0, 164], zoom: 2, picture_at: [0, 30],
    panels: { hero: { panel: [4, 4, 150, 24], name: [10, 8], hp: [148, 8] }, foe: { panel: [166, 4, 150, 24], name: [172, 8] } } };
  const ROOM = { w: 160, h: 32, wall: 4, hero: [10, 20], foe: [150, 20] };
  // a stage with the strip: the layout's fields, the strip room, the rat's frames facing `faces`
  async function strip({ faces = 'left', room = ROOM, layout = STRIP } = {}) {
    const e = await stage(), C = e.content;
    Object.assign(C.layouts.arena, JSON.parse(J(layout)));
    C.battle.arena.room = JSON.parse(J(room));
    C.battle.moves.default.enter = 0.6;
    if (faces) C.battle.moves.rat.frames.faces = faces; else delete C.battle.moves.rat.frames.faces;
    const ar = Ar.createArena(e); let result = null;
    ar.open(spec(e, 'rat', { backdrop: 'cellar' })).then((v) => { result = v; });
    for (let i = 0; i < 10; i++) await F.flush();
    return { e, C, L: C.layouts.arena, ar, result: () => result };
  }
  const { e, C, L, ar } = await strip();
  const cast = C.cast, fw = cast.frame.w, feet = cast.frame.feet, sheet = cast.hero.sheets['rowan-0'], Z = 2;
  const sx = (x) => STRIP.at[0] + x * Z, sy = (y) => STRIP.at[1] + y * Z;
  const live = () => e.draw.live();
  // 1. the picture at picture_at, once
  const pics = e.draw.all.filter((d) => d.kind === 'image');
  must(pics.length === 1 && pics[0].x === 0 && pics[0].y === 30, `the picture is drawn once, at picture_at [0, 30] (got ${J(pics.map((p) => [p.x, p.y]))})`);
  // 2. Rowan and the rat at 2x, their feet on their spots' screen places
  const hero = live().find((d) => d.kind === 'sprite' && d.key === sheet);
  // since V2PN (play notes 9 Dec #5) a picture's left edge is kept inside the room as drawn: between at[0] and at[0] + room.w x zoom - width
  const inRoom = (left, w) => Math.max(STRIP.at[0], Math.min(STRIP.at[0] + ROOM.w * Z - w, left));
  const hs = L.hero.scale * Z, hx = Math.round(inRoom(sx(ROOM.hero[0]) - fw * hs / 2, fw * hs)), hy = Math.round(sy(ROOM.hero[1] + 6) - feet * hs);
  must(hero && hero.opts.scale === hs, `Rowan drawn at hero.scale x zoom, ${hs} (got ${hero && hero.opts.scale})`);
  must(hero && hero.x === hx && hero.y === hy, `Rowan at ${hx},${hy}: x ${ROOM.hero[0]} and his foot at the screen's y ${sy(ROOM.hero[1] + 6)} (got ${hero && [hero.x, hero.y]})`);
  const rat = C.battle.moves.rat.frames, foe = live().find((d) => d.kind === 'sprite' && d.key === rat.sheet);
  const fx = Math.round(inRoom(sx(ROOM.foe[0]) - 32 * Z / 2, 32 * Z)), fy = Math.round(sy(ROOM.foe[1] + 6) - 32 * Z);
  must(foe && foe.opts.scale === Z && foe.x === fx && foe.y === fy, `the rat's frames at 2x, at ${fx},${fy} (got ${foe && J([foe.opts.scale, foe.x, foe.y])})`);
  must(foe && !foe.flipped, 'the rat\'s frames face left and Rowan is on its left: not mirrored');
  // 3. the panels: boxes, the names, Rowan's HP numbers (right-aligned at their spot), drawn before the bars
  const boxes = live().filter((d) => d.kind === 'box');
  for (const k of ['hero', 'foe']) { const r = STRIP.panels[k].panel;
    must(boxes.some((b) => b.x === r[0] && b.y === r[1] && b.w === r[2] && b.h === r[3]), `the ${k}'s panel at ${J(r)}`); }
  const texts = () => e.text.live();
  const said = (str, at) => texts().find((t) => t.str === str && t.x === at[0] && t.y === at[1]);
  const ratName = spec(e, 'rat').foe.name;
  must(said(cast.hero.name, STRIP.panels.hero.name), `"${cast.hero.name}" at the hero panel's name spot`);
  must(said(ratName, STRIP.panels.foe.name), `the foe's name "${ratName}" at the foe panel's name spot`);
  const hp = said('20/20', STRIP.panels.hero.hp);
  must(hp && hp.opts.right === true, `"20/20" right-aligned at the hero panel's hp spot (got ${J(texts().map((t) => [t.str, t.x, t.y]))})`);
  const order = e.draw.all.filter((d) => !d.destroyed);
  const firstBar = order.findIndex((d) => d.kind === 'rect' && d.x === L.bars.hero[0] && d.y === L.bars.hero[1]);
  const lastBox = order.map((d) => d.kind).lastIndexOf('box');
  must(firstBar > lastBox && lastBox >= 0, 'the panels are drawn before the bars, so the bars show on them');
  // 4. the slash: room pixels onto the screen, grown by the zoom
  ar.stepN(1, { a: true });
  const len = L.slash.len, slash = live().find((d) => d.kind === 'rect' && d.colour === parseInt(L.inks.slash.slice(1), 16));
  const v1 = ar.view();
  const ex = Math.round(sx(v1.hero.x + (6 + len / 2) - len / 2)), ey = Math.round(sy(v1.hero.y - 1));
  must(slash && slash.w === len * Z && slash.h === 2 * Z && slash.x === ex && slash.y === ey, `the slash ${len * Z}x${2 * Z} at ${ex},${ey} (got ${slash && J([slash.w, slash.h, slash.x, slash.y])})`);
  // 5. the die and the word over the target: screen offsets from the target's screen spot; Rowan's HP numbers follow a hurt
  let roll = null;
  for (let i = 0; i < 3000 && !roll; i++) { ar.stepN(1); const v = ar.view(); if (v.hold > 0 && v.lastRoll) roll = v; }
  must(roll, 'set-up: a blow lands within 3000 steps');
  if (roll) {
    const on = roll.lastRoll.by === 'hero' ? roll.foe : roll.hero;
    const at = (off) => [Math.round(sx(on.x) + off[0]), Math.round(sy(on.y) + off[1])];
    const face = texts().find((t) => t.opts.ink === L.inks.die), want = at(L.die.at);
    must(face && face.x === want[0] && face.y === want[1], `the die over the target at ${want} (got ${face && [face.x, face.y]})`);
  }
  let hurt = null;
  for (let i = 0; i < 6000 && !hurt; i++) { if (ar.view().over) break; ar.stepN(1); const v = ar.view(); if (v.hero.hp < 20) hurt = v; }
  if (hurt) must(said(`${hurt.hero.hp}/20`, STRIP.panels.hero.hp), `after a hurt Rowan's panel reads ${hurt.hero.hp}/20 (got ${J(texts().filter((t) => t.y === 8).map((t) => t.str))})`);
  else must(false, 'set-up: Rowan takes a hurt within 6000 steps');
  ar.close();
  must(e.draw.live().length === 0 && e.text.live().length === 0, 'close() takes the panels and their words down too');
  // 6. the mirror: frames facing right with Rowan on the left; frames facing left with the foe on Rowan's left; no faces: never
  const m1 = await strip({ faces: 'right' });
  const f1 = m1.e.draw.live().find((d) => d.kind === 'sprite' && d.key === rat.sheet);
  must(f1 && f1.flipped === true, 'frames facing right, Rowan on the left: drawn mirrored');
  m1.ar.stepN(3);
  must(f1.flipped === true, 'it stays mirrored as it steps');
  const m2 = await strip({ faces: 'left', room: { ...ROOM, hero: [150, 20], foe: [10, 20] } });
  const f2 = m2.e.draw.live().find((d) => d.kind === 'sprite' && d.key === rat.sheet);
  must(f2 && f2.flipped === true, 'frames facing left, Rowan on the right: drawn mirrored');
  const m3 = await strip({ faces: null, room: { ...ROOM, hero: [150, 20], foe: [10, 20] } });
  const f3 = m3.e.draw.live().find((d) => d.kind === 'sprite' && d.key === rat.sheet);
  m3.ar.stepN(3);
  must(f3 && !f3.flipped, 'frames that do not say which way they face are never mirrored');
  // 7. a portrait foe at the zoom: its scale times the zoom
  const p = await strip(); p.ar.close();
  const e4 = await stage(); Object.assign(e4.content.layouts.arena, JSON.parse(J(STRIP))); e4.content.battle.arena.room = { ...ROOM };
  e4.content.battle.moves.default.enter = 0.6;
  const a4 = Ar.createArena(e4); a4.open(spec(e4, 'giant-rat')); for (let i = 0; i < 10; i++) await F.flush();
  const P = e4.content.battle.portraits, gp = e4.draw.live().find((d) => d.kind === 'sprite' && d.key === P.sheet);
  must(gp && gp.opts.scale === e4.content.layouts.arena.foe.scale * Z, `a portrait at foe.scale x zoom, ${e4.content.layouts.arena.foe.scale * Z} (got ${gp && gp.opts.scale})`);
} catch (x) { failed++; console.log(`FAIL step-968: ${x && x.stack || x}`); }
clearTimeout(dog);
console.log(failed ? 'FAIL step-968' : 'PASS step-968'); process.exit(failed ? 1 : 0);
