// step 879 (pages/gear.js: the Gear screen): node plans/v2-gear-screen/tests/step-879.mjs (build folder)
// The author, 29 Nov: "the nice gear screen ... with his picture in the middle and the slots around", Exiled Kingdoms' twelve places,
// "Left hand and right hand", and on the right "other things available so you can swap" (board/designs/gear-v2, approved "Perfect").
// openGear(engine) draws from layouts.gear and texts.gear (this test puts the card's data-proposal in): the twelve places in the
// frame, Rowan (his outfit's sheet, standing facing down, scale 2), on the right the bag's things that fit the place under the cursor
// with AC/Hit/Dmg, and a strip naming the place. Arrows move in the frame over Rowan, or in the grid, never from one to the other.
// A on any place (either column, worn or empty) goes to its grid: the worn thing first (marked with a corner), then the bag's things
// that fit. In the grid A on the worn thing opens its item card (A there takes it off), A on a bag thing wears it into the place (what
// was there back to the bag), B goes back to the place. B on the frame closes the screen. (The coordinator, 29 Nov: "make swapping
// work the same from every slot".)
// Self-contained: it needs only the build, test/review/_game.mjs and the card's data-proposal folder.
import { readFileSync } from 'node:fs';
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-879: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-879: no answer in 120 s'); process.exit(1); }, 120000);
const LG = JSON.parse(readFileSync(new URL('../data-proposal/layouts.gear.json', import.meta.url))).gear;
const TG = JSON.parse(readFileSync(new URL('../data-proposal/texts.gear.json', import.meta.url))).gear;
const g = await openReal();
const press = async (a) => { await g.ev(`__main.engine.input.press('${a}'); return 1`); await g.wait(150); };
const top = () => g.ev(`const t = __main.engine.input.top(); return t && t.name`);
const strip = () => g.ev(`const L = __main.engine.content.layouts.gear; const t = __main.engine.text.drawn();
  return L.lines.map(([x, y]) => (t.find((r) => r.x === x && r.y === y) || {text: null}).text)`);
const texts = () => g.ev(`return __main.engine.text.drawn().map((t) => t.text)`);
// the cursor: the one rect drawn in layouts.gear.cursor's size; its top-left plus the pad is the cell it marks
const cursor = () => g.ev(`const L = __main.engine.content.layouts.gear, k = L.slot + 2 * L.cursor_pad;
  const r = __main.engine.draw.drawn().filter((d) => d.kind === 'rect' && d.w === k && d.h === k);
  return r.length === 1 ? [r[0].x + L.cursor_pad, r[0].y + L.cursor_pad] : 'cursors ' + r.length`);
const worn = () => g.ev(`return {...__main.engine.state.hero.worn}`);
const bag = () => g.ev(`return {...__main.engine.state.bag}`);
const at = (slot) => { const s = LG.slots.find((x) => x.id === slot); return [LG.cols[s.at[0]], LG.rows[s.at[1]]]; };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
try {
  await g.ev(`const e = __main.engine; e.content.layouts.gear = ${JSON.stringify(LG)}; e.content.texts.gear = ${JSON.stringify(TG)};
    e.content.items['ring-of-protection'] = e.content.items['ring-of-protection'] || {id: 'ring-of-protection', name: 'Ring of Protection', kind: 'magic', slot: 'ring', effect: {ac_bonus: 1}};
    e.state.hero.worn = {weapon: 'rapier', shield: 'shield', armor: 'leather-armor'};
    e.state.bag = {dagger: 1, handaxe: 1, 'ring-of-protection': 1, 'potion-of-healing': 2};
    let G; try { G = await import('/pages/gear.js'); } catch (err) { window.__gearErr = String(err); return 0; }
    window.__gearDone = false; G.openGear(e).then(() => { window.__gearDone = true; }); return 1`);
  const err = await g.ev(`return window.__gearErr || null`);
  if (err) { must(false, 'pages/gear.js does not load: ' + err); throw 'stop'; }
  await g.wait(600);

  // 1. Opening: the page, the title, the place under the cursor (the right hand), what fits it, the stats, Rowan
  must(await top() === 'page:gear', `the Gear screen's mode is on top (got ${await top()})`);
  let tx = await texts();
  const d0 = await g.ev(`const e = __main.engine, H = await import('/core/hero.js'); return H.derive(e.state.hero, e.content.items, e.content.srd.rules)`);
  const hit = (d) => (d.attack >= 0 ? '+' : '') + d.attack;
  for (const want of [TG.title, TG.fits.replace('{slot}', 'right hand'), TG.stats.replace('{ac}', d0.ac).replace('{hit}', hit(d0)), TG.dmg.replace('{dmg}', d0.damage)])
    must(tx.includes(want), `the screen says "${want}" (got ${JSON.stringify(tx)})`);
  let s = await strip();
  must(s[0] === TG.worn.replace('{slot}', 'RIGHT HAND').replace('{name}', 'Rapier') && s[2] === TG.keys_frame, `the strip names the right hand and its rapier, with the frame's keys (got ${JSON.stringify(s)})`);
  must(eq(await cursor(), at('weapon')), `the cursor starts on the right hand (got ${JSON.stringify(await cursor())})`);
  const boxes = await g.ev(`const L = __main.engine.content.layouts.gear; return __main.engine.draw.drawn().filter((d) => d.kind === 'box' && d.w === L.slot && d.h === L.slot).map((d) => [d.x, d.y])`);
  const grid = [0, 1].flatMap((r) => LG.grid_cols.map((x) => [x, LG.grid_rows[r]]));
  for (const sl of LG.slots) must(boxes.some((b) => eq(b, at(sl.id))), `a box for the place ${sl.id} at ${JSON.stringify(at(sl.id))}`);
  must(grid.every((p) => boxes.some((b) => eq(b, p))), `eight boxes on the right for the grid (got ${JSON.stringify(boxes)})`);
  const rowan = await g.ev(`const e = __main.engine, H = await import('/core/hero.js'); const sheet = e.content.cast.hero.sheets[H.outfit(e.state.hero, e.content.items, e.content.cast)];
    return e.draw.drawn().filter((d) => d.kind === 'sprite' && d.id === sheet && d.layer === 'page').map((d) => [d.x, d.y, d.w])`);
  must(rowan.length === 1 && eq(rowan[0], [LG.rowan[0], LG.rowan[1], 48 * LG.rowan_scale]), `Rowan, in his outfit's sheet, at layouts.gear.rowan, twice his size (got ${JSON.stringify(rowan)})`);
  // the worn mark: a rect layouts.gear.worn_mark square inside the grid's first cell; [] when none
  const marks = () => g.ev(`const L = __main.engine.content.layouts.gear, k = L.worn_mark, [x, y] = [L.grid_cols[0], L.grid_rows[0]];
    return __main.engine.draw.drawn().filter((d) => d.kind === 'rect' && d.w === k && d.h === k && d.x >= x && d.y >= y && d.x + k <= x + L.slot && d.y + k <= y + L.slot).length`);
  must(await marks() === 1, `the right hand's grid starts with the worn rapier, marked (marks ${await marks()})`);

  // 2. Moving in the frame: right in the right column stays; up to the neck (empty, nothing fits: A does nothing), left to the head,
  //    down to the left hand, right over Rowan to the right hand
  await press('right');
  must(eq(await cursor(), at('weapon')) && (await strip())[0] === s[0], `right in the right column stays on the right hand (got ${JSON.stringify(await cursor())})`);
  await press('up'); s = await strip();
  must(eq(await cursor(), at('neck')) && s[0] === TG.empty.replace('{slot}', 'NECK') && s[1] === TG.fit_none && s[2] === TG.keys_empty && await marks() === 0, `up: the neck, empty, nothing fits, no mark (got ${JSON.stringify([await cursor(), s])})`);
  await press('a');
  must(eq(await cursor(), at('neck')), `A on an empty place nothing fits stays in the frame (got ${JSON.stringify(await cursor())})`);
  await press('left'); await press('left'); await press('left'); await press('left');
  must(eq(await cursor(), at('head')), `left to the edge stops on the head (got ${JSON.stringify(await cursor())})`);
  await press('down'); s = await strip();
  must(eq(await cursor(), at('shield')) && s[0] === TG.worn.replace('{slot}', 'LEFT HAND').replace('{name}', 'Shield') && s[2] === TG.keys_frame, `down: the left hand and its shield (got ${JSON.stringify([await cursor(), s])})`);

  // 3. The left column works as the right: A on the left hand goes to its grid, the worn shield first; B back to the place
  await press('a'); s = await strip();
  must(eq(await cursor(), grid[0]) && s[0] === TG.worn_item.replace('{name}', 'Shield') && s[2] === TG.keys_worn_item && await marks() === 1,
    `A on the left hand: the cursor on the worn shield, marked, "${TG.keys_worn_item}" (got ${JSON.stringify([await cursor(), s])})`);
  await press('left'); await press('up'); await press('right');
  must(eq(await cursor(), grid[0]), `arrows never leave the grid (got ${JSON.stringify(await cursor())})`);
  await press('b');
  must(eq(await cursor(), at('shield')) && await top() === 'page:gear', `B in the grid goes back to the left hand, not out (got ${JSON.stringify(await cursor())}, ${await top()})`);
  await press('right');
  must(eq(await cursor(), at('weapon')), `right from the left hand goes over Rowan to the right hand (got ${JSON.stringify(await cursor())})`);
  await press('down'); await press('down'); await press('left'); await press('up');
  must(eq(await cursor(), at('gloves')), `down, down, left, up: the boots then over Rowan to the gloves (got ${JSON.stringify(await cursor())})`);
  await press('right'); await press('down');

  // 4. Swapping: A on the right hand, the rapier first, then what fits; the strip compares; A wears the dagger, the rapier goes back
  must(eq(await cursor(), at('weapon')), `back on the right hand (got ${JSON.stringify(await cursor())})`);
  await press('a');
  must(eq(await cursor(), grid[0]) && (await strip())[0] === TG.worn_item.replace('{name}', 'Rapier'), `A on the right hand: the worn rapier first (got ${JSON.stringify(await strip())})`);
  await press('right'); s = await strip();
  const d1 = await g.ev(`const e = __main.engine, H = await import('/core/hero.js'); return H.derive({...e.state.hero, worn: {...e.state.hero.worn, weapon: 'dagger'}}, e.content.items, e.content.srd.rules)`);
  must(eq(await cursor(), grid[1]) && s[0] === TG.for.replace('{name}', 'Dagger').replace('{was}', 'Rapier') && s[1] && s[1].includes(TG.change.dmg.replace('{now}', d1.damage).replace('{then}', d0.damage)) && s[2] === TG.keys_bag,
    `right: the dagger for the rapier, its damage against the rapier's, "${TG.keys_bag}" (got ${JSON.stringify([await cursor(), s])})`);
  await press('right'); s = await strip();
  must(eq(await cursor(), grid[2]) && s[0] === TG.for.replace('{name}', 'Handaxe').replace('{was}', 'Rapier'), `right: the handaxe (got ${JSON.stringify([await cursor(), s])})`);
  await press('right');
  must(eq(await cursor(), grid[2]), `right past the last choice stays (got ${JSON.stringify(await cursor())})`);
  await press('left'); await press('a');
  let w = await worn(), b = await bag(); s = await strip();
  must(w.weapon === 'dagger' && b.rapier === 1 && !b.dagger, `A wears the dagger and the rapier goes back to the bag (worn ${JSON.stringify(w)}, bag ${JSON.stringify(b)})`);
  must(eq(await cursor(), at('weapon')) && s[0] === TG.worn.replace('{slot}', 'RIGHT HAND').replace('{name}', 'Dagger'), `after wearing, back on the right hand with the dagger (got ${JSON.stringify([await cursor(), s])})`);
  tx = await texts();
  must(tx.includes(TG.dmg.replace('{dmg}', d1.damage)), `the stats show the dagger's damage (got ${JSON.stringify(tx)})`);

  // 5. A ring: the empty ring place says what fits; A goes to its grid (the ring first, unmarked), A wears it there
  await press('down'); s = await strip();
  must(eq(await cursor(), at('ring2')) && s[0] === TG.empty.replace('{slot}', 'RING') && s[1] === TG.fit_n.replace('{n}', 1) && s[2] === TG.keys_frame && (await texts()).includes(TG.fits.replace('{slot}', 'ring')),
    `the ring place: empty, one thing fits (got ${JSON.stringify(s)})`);
  await press('a');
  must(eq(await cursor(), grid[0]) && await marks() === 0 && (await strip())[2] === TG.keys_bag, `A on an empty place: the first thing that fits, no mark (got ${JSON.stringify(await strip())})`);
  await press('a'); w = await worn();
  must(w.ring2 === 'ring-of-protection' && !w.ring1, `A wears the ring in the place chosen, ring2 (worn ${JSON.stringify(w)})`);

  // 6. The worn thing's card: B on it stays in the grid; A on it takes it off and goes back to the place
  await press('up'); await press('a'); await press('a');
  must(await top() === 'page:card', `A on the worn dagger in the grid opens its card (got ${await top()})`);
  await press('b'); await g.wait(300);
  must(await top() === 'page:gear' && eq(await cursor(), grid[0]) && (await worn()).weapon === 'dagger', `B on the card: back on the dagger in the grid, still worn (got ${await top()}, ${JSON.stringify(await cursor())})`);
  await press('a'); await press('a'); await g.wait(300); w = await worn(); b = await bag();
  must(await top() === 'page:gear' && !w.weapon && b.dagger === 1, `A on the card takes the dagger off (worn ${JSON.stringify(w)}, bag ${JSON.stringify(b)}, top ${await top()})`);
  s = await strip();
  must(eq(await cursor(), at('weapon')) && s[0] === TG.empty.replace('{slot}', 'RIGHT HAND') && s[1] === TG.fit_n.replace('{n}', 3), `back on the right hand, empty, three things fit (got ${JSON.stringify([await cursor(), s])})`);

  // 7. B closes, and frees everything it drew
  await press('b'); await g.wait(300);
  const done = await g.ev(`return window.__gearDone`);
  const left = await g.ev(`const L = __main.engine.content.layouts.gear; return __main.engine.draw.drawn().filter((d) => d.kind === 'box' && d.w === L.slot && d.h === L.slot).length + __main.engine.text.drawn().filter((t) => t.text === ${JSON.stringify(TG.title)}).length`);
  must(done && await top() !== 'page:gear' && left === 0, `B closes the screen and leaves nothing drawn (done ${done}, top ${await top()}, left ${left})`);
  must(!g.errors.length, `no page errors (got ${JSON.stringify(g.errors.slice(0, 3))})`);
} catch (e) { if (e !== 'stop') must(false, 'threw: ' + (e && e.stack || e)); }
clearTimeout(dog); await g.close();
if (failed) process.exit(1);
console.log('PASS step-879');
