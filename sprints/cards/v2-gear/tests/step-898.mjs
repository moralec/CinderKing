// step 898 (pages/gear.js, new): node plans/v2-gear/tests/step-898.mjs (build folder)
// The Gear page on the shared parts (board/designs/gear-v2, board/designs/inline-all "Gear", approved 29 Nov): the inline frame (ground,
// panel, strip, "GEAR"), Rowan at 2x in the middle of twelve places (Exiled Kingdoms' 4 x 4 frame), what in the bag fits the place under
// the cursor on the right with his AC / Hit / Dmg, the strip naming the place and what is in it; no keys line. A selects (the box of
// choices, Look first; one choice: A does it), B goes back. Change moves into the grid; Wear/Wield puts a thing on; Take off; Look opens
// the item card. Self-contained: the words and the layout are set here as the card's data-proposal has them.
const STEP = 'step-898';
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
const dog = setTimeout(() => { console.log(`FAIL ${STEP}: no answer in 150 s`); process.exit(1); }, 150000);
const g = await openReal();
const J = (x) => JSON.stringify(x);
const press = async (...keys) => { for (const k of keys) { await g.ev(`__main.engine.input.press('${k}'); return 1`); await g.wait(250); } };
const top = () => g.ev(`const t = __main.engine.input.top(); return t ? t.name : null`);
const words = () => g.ev(`return __main.engine.text.drawn().filter((t) => t.layer === 'page').map((t) => ({s: t.text, x: t.x, y: t.y, w: t.w}))`);
const parts = () => g.ev(`return __main.engine.draw.drawn().filter((d) => d.layer === 'page').map((d) => ({k: d.kind, id: d.id, x: d.x, y: d.y, w: d.w, h: d.h}))`);
const pageParts = () => g.ev(`return __main.engine.draw.drawn().filter((d) => d.layer === 'page').length + __main.engine.text.drawn().filter((t) => t.layer === 'page').length`);
const S = () => g.ev(`const s = __main.engine.state; return {worn: {...s.hero.worn}, bag: {...s.bag}}`);
const strip = async () => { const ws = await words(); return LAY.lines.map(([x, y]) => (ws.find((w) => w.x === x && w.y === y) || {s: ''}).s); };
const inside = (w, P, Q) => [P, Q].some(([x, y, bw, bh]) => w.x >= x && w.x + (w.w || 0) <= x + bw && w.y >= y && w.y + 8 <= y + bh);
const noKeys = (ws) => !ws.some((w) => /\bB\b|START|\bA:|\bA\s/.test(w.s));
const der = (worn) => g.ev(`const {derive} = await import('/core/hero.js'); const e = __main.engine; const h = {...e.state.hero, worn: ${J(worn)}};
  return derive(h, e.content.items, e.content.srd.rules)`);
const LAY = {"note": "the Gear page (pages/gear.js, card V2GR; board/designs/gear-v2, board/designs/inline-all 'Gear', approved 29 Nov): the inline frame, Rowan at 2x in the middle of twelve places (Exiled Kingdoms' 4 x 4 frame, at = [column, row]), what in the bag fits the place under the cursor on the right, his AC / Hit / Dmg under it; the strip names the place and what is in it. `worn` is the key in state.hero.worn (the items' own slot names), `fits` the slot an item must have", "ground": "#d0d8c0", "panel": [4, 4, 312, 170], "strip": [4, 178, 312, 58], "title": [12, 12], "doll": [12, 24, 134, 140], "doll_fill": "#ece6d0", "cols": [16, 49, 82, 115], "rows": [28, 62, 96, 130], "slot": 26, "icon_d": 5, "ring": 2, "rowan": [34, 44], "rowan_scale": 2, "places": [{"id": "head", "worn": "head", "fits": "head", "at": [0, 0]}, {"id": "armor", "worn": "armor", "fits": "armor", "at": [1, 0]}, {"id": "gloves", "worn": "hands", "fits": "hands", "at": [2, 0]}, {"id": "neck", "worn": "neck", "fits": "neck", "at": [3, 0]}, {"id": "left_hand", "worn": "shield", "fits": "shield", "at": [0, 1]}, {"id": "right_hand", "worn": "weapon", "fits": "weapon", "at": [3, 1]}, {"id": "ring1", "worn": "ring", "fits": "ring", "at": [0, 2]}, {"id": "ring2", "worn": "ring2", "fits": "ring", "at": [3, 2]}, {"id": "cloak", "worn": "cloak", "fits": "cloak", "at": [0, 3]}, {"id": "bracers", "worn": "wrists", "fits": "wrists", "at": [1, 3]}, {"id": "boots", "worn": "feet", "fits": "feet", "at": [2, 3]}, {"id": "belt", "worn": "waist", "fits": "waist", "at": [3, 3]}], "fits_title": [158, 30], "grid": [158, 44], "grid_cols": 4, "grid_rows": 2, "pitch": 32, "more_up": [290, 44], "more_down": [290, 76], "stats": [[158, 120], [158, 134]], "lines": [[12, 186], [12, 200]], "cursor_ink": "#e0b030", "slot_fill": "#f0f0dc", "slot_edge": "#203020", "empty_fill": "#e4ead8", "empty_edge": "#789070", "choices": {"note": "the box of choices, as the item screen's (layouts.itemscreen.choices): anchored at its bottom right corner", "right": 306, "bottom": 166, "pad_x": 6, "pad_top": 6, "pad_bottom": 4, "row": 14}};
const WORDS = {"note": "the Gear page (pages/gear.js, card V2GR): no keys line (A selects, B goes back)", "title": "GEAR", "places": {"head": "Head", "armor": "Armour", "gloves": "Gloves", "neck": "Neck", "left_hand": "Left hand", "right_hand": "Right hand", "ring1": "Ring", "ring2": "Ring", "cloak": "Cloak", "bracers": "Bracers", "boots": "Boots", "belt": "Belt"}, "place": "{place}  {name}", "fit_none": "Nothing in the bag fits it.", "fit_one": "1 thing in the bag fits it.", "fit_many": "{n} things in the bag fit it.", "fits": "In bag", "stats": ["AC {ac}  Hit {hit}", "Dmg {dmg}"], "for_worn": "{name} (for the {was})", "dmg": "Dmg {now}, was {was}.", "ac": "AC {now}, was {was}.", "look": "Look", "change": "Change", "off": "Take off", "wear": "Wear", "wield": "Wield"};
try {
  await g.ev(`const c = __main.engine.content; c.layouts.gear = ${J(LAY)}; c.texts.gear = ${J(WORDS)}; return 1`);
  // Rowan wears leather and a longsword; the bag holds a rapier, a dagger, a shield and two rings of protection
  await g.ev(`const s = __main.engine.state; s.hero.worn = {armor: 'leather-armor', weapon: 'longsword'};
    s.bag = {rapier: 1, dagger: 1, shield: 1, 'ring-of-protection': 2}; return 1`);
  const base = await pageParts();
  await g.ev(`window.__GR = 'open'; import('/pages/gear.js').then((m) => m.openGear(__main.engine)).then(() => { window.__GR = 'closed'; }, (x) => { window.__GR = 'threw ' + x.message; }); return 1`);
  await g.wait(1200);
  must(await top() === 'page:gear', `the Gear page is the top mode (got ${await top()}, ${await g.ev('return window.__GR')})`);
  let P = await parts(), ws = await words();
  const box = (r) => P.some((d) => d.k === 'box' && J([d.x, d.y, d.w, d.h]) === J(r));
  must(box(LAY.panel) && box(LAY.strip), `the panel ${J(LAY.panel)} and the strip ${J(LAY.strip)} are drawn`);
  must(ws.some((w) => w.s === 'GEAR' && w.x === LAY.title[0] && w.y === LAY.title[1]), `the title "GEAR" at ${J(LAY.title)}`);
  const at = (p) => [LAY.cols[p.at[0]], LAY.rows[p.at[1]]];
  const missing = LAY.places.filter((p) => !box([...at(p), LAY.slot, LAY.slot]));
  must(missing.length === 0, `a ${LAY.slot}px box at each of the twelve places (missing ${J(missing.map((p) => p.id))})`);
  const man = P.find((d) => d.k === 'sprite' && d.x === LAY.rowan[0] && d.y === LAY.rowan[1]);
  must(man && man.w === 96 && /rowan-1\.png$/.test(man.id), `Rowan at ${J(LAY.rowan)}, 2x (96 px), in his light-armour sheet rowan-1 (got ${J(man)})`);
  // the cursor starts on the head: nothing worn, nothing fits
  must(J(await strip()) === J(['HEAD', 'Nothing in the bag fits it.']), `on the head the strip says "HEAD" / "Nothing in the bag fits it." (got ${J(await strip())})`);
  must(ws.some((w) => w.s === 'In bag' && w.x === LAY.fits_title[0] && w.y === LAY.fits_title[1]), `the right side says "In bag" at ${J(LAY.fits_title)}`);
  const d0 = await der({armor: 'leather-armor', weapon: 'longsword'});
  must(ws.some((w) => w.s === `AC ${d0.ac}  Hit +${d0.attack}` && J([w.x, w.y]) === J(LAY.stats[0])) && ws.some((w) => w.s === `Dmg ${d0.damage}` && J([w.x, w.y]) === J(LAY.stats[1])),
    `his numbers under the grid: "AC ${d0.ac}  Hit +${d0.attack}" / "Dmg ${d0.damage}" (words ${J(ws.map((w) => w.s))})`);
  must(noKeys(ws), `no keys line (words ${J(ws.map((w) => w.s))})`);
  const out = ws.filter((w) => !inside(w, LAY.panel, LAY.strip));
  must(out.length === 0, `every word inside the panel or the strip (out: ${J(out)})`);
  // A on a place with nothing to do does nothing
  await press('a');
  must(await top() === 'page:gear' && !(await words()).some((w) => /Look|Change/.test(w.s)), 'A on an empty place where nothing fits does nothing');
  // right along the top row, then down: the right hand, which holds the longsword; the grid shows the dagger and the rapier
  await press('right', 'right', 'right', 'down');
  let s = await strip();
  must(s[0] === 'RIGHT HAND  Longsword', `three rights and a down reach the right hand: "RIGHT HAND  Longsword" (got ${J(s)})`);
  ws = await words();
  must(ws.some((w) => w.s === 'In bag'), 'the right side says "In bag" (the author, 30 Nov)');
  P = await parts();
  const gridBoxes = P.filter((d) => d.k === 'box' && d.y >= LAY.grid[1] && d.y < LAY.grid[1] + LAY.grid_rows * LAY.pitch && d.x >= LAY.grid[0] && d.w === LAY.slot);
  must(gridBoxes.length === LAY.grid_cols * LAY.grid_rows, `the grid: ${LAY.grid_cols * LAY.grid_rows} boxes from ${J(LAY.grid)} (got ${gridBoxes.length})`);
  const icons = P.filter((d) => d.k === 'image' && d.x >= LAY.grid[0] && d.y >= LAY.grid[1] && d.y < LAY.grid[1] + LAY.grid_rows * LAY.pitch);
  must(icons.length === 2, `two pictures in the grid, the dagger and the rapier (got ${icons.length}: ${J(icons.map((i) => i.id))})`);
  // A: the box of choices, Look first
  await press('a');
  ws = await words();
  const rowsOf = (ws) => ws.filter((w) => /^[> ](Look|Change|Take off|Wear|Wield)$/.test(w.s)).sort((a, b) => a.y - b.y).map((w) => w.s);
  must(J(rowsOf(ws)) === J(['>Look', ' Change', ' Take off']), `A on the right hand opens the box: >Look, Change, Take off (got ${J(rowsOf(ws))})`);
  // Change: into the grid, on the dagger
  await press('down', 'a');
  s = await strip();
  const dDag = await der({armor: 'leather-armor', weapon: 'dagger'});
  must(J(s) === J(['Dagger (for the Longsword)', `Dmg ${dDag.damage}, was ${d0.damage}.`]), `Change moves into the grid; the strip compares: "Dagger (for the Longsword)" / "Dmg ${dDag.damage}, was ${d0.damage}." (got ${J(s)})`);
  // B goes back to the place; Change again, right to the rapier, A: Look, Wield; Wield puts it on
  await press('b');
  must((await strip())[0] === 'RIGHT HAND  Longsword', `B in the grid goes back to the place (got ${J(await strip())})`);
  await press('a', 'down', 'a', 'right');
  must((await strip())[0] === 'Rapier (for the Longsword)', `right in the grid: the rapier (got ${J(await strip())})`);
  await press('a');
  must(J(rowsOf(await words())) === J(['>Look', ' Wield']), `A on a weapon in the grid: >Look, Wield (got ${J(rowsOf(await words()))})`);
  await press('down', 'a');
  let st = await S();
  must(st.worn.weapon === 'rapier' && st.bag.longsword === 1 && !st.bag.rapier, `Wield: the rapier in the right hand, the longsword back in the bag (got ${J(st)})`);
  must((await strip())[0] === 'RIGHT HAND  Rapier', `the cursor is back on the right hand: "RIGHT HAND  Rapier" (got ${J(await strip())})`);
  // left from the right hand jumps over Rowan to the left hand; one choice (Change): A goes straight into the grid
  await press('left');
  must(J(await strip()) === J(['LEFT HAND', '1 thing in the bag fits it.']), `left from the right hand: "LEFT HAND" / "1 thing in the bag fits it." (got ${J(await strip())})`);
  await press('a');
  must((await strip())[0] === 'Shield', `one choice: A goes straight into the grid, on the shield (got ${J(await strip())})`);
  await press('a', 'down', 'a');
  st = await S();
  must(st.worn.shield === 'shield', `Wear: the shield in the left hand (got ${J(st.worn)})`);
  P = await parts();
  const man2 = P.find((d) => d.k === 'sprite' && d.x === LAY.rowan[0] && d.y === LAY.rowan[1]);
  must(man2 && /rowan-5\.png$/.test(man2.id) && P.filter((d) => d.k === 'sprite' && d.x === LAY.rowan[0] && d.y === LAY.rowan[1]).length === 1,
    `Rowan is drawn again, once, with the shield (sheet rowan-5) (got ${J(P.filter((d) => d.k === 'sprite').map((d) => d.id))})`);
  // the two rings: the first ring place, then right to the second
  await press('down', 'a', 'a', 'down', 'a');
  st = await S();
  must(st.worn.ring === 'ring-of-protection' && st.bag['ring-of-protection'] === 1, `the first ring place wears a ring under "ring" (got ${J(st)})`);
  await press('right');
  must((await strip())[0] === 'RING', `right from the first ring reaches the second (got ${J(await strip())})`);
  await press('a', 'a', 'down', 'a');
  st = await S();
  must(st.worn.ring2 === 'ring-of-protection' && !st.bag['ring-of-protection'], `the second ring place wears the other under "ring2" (got ${J(st)})`);
  const d2 = await der(st.worn);
  ws = await words();
  must(ws.some((w) => w.s === `AC ${d2.ac}  Hit +${d2.attack}`), `the numbers follow what he wears: "AC ${d2.ac}  Hit +${d2.attack}" (words ${J(ws.map((w) => w.s))})`);
  // up three times from the second ring: the neck; left twice: the armour; A: Look, Take off (nothing else fits)
  await press('up', 'up', 'up', 'left', 'left');
  must((await strip())[0] === 'ARMOUR  Leather Armor', `up to the neck, left twice: "ARMOUR  Leather Armor" (got ${J(await strip())})`);
  await press('a');
  must(J(rowsOf(await words())) === J(['>Look', ' Take off']), `A on the armour: >Look, Take off (got ${J(rowsOf(await words()))})`);
  // Look opens the item card; B closes it and the page is back
  await press('a'); await g.wait(500);
  must(await top() === 'page:card', `Look opens the item card (top ${await top()})`);
  await press('b'); await g.wait(400);
  must(await top() === 'page:gear' && (await strip())[0] === 'ARMOUR  Leather Armor', `B on the card comes back to the Gear page, the cursor where it was (top ${await top()}, ${J(await strip())})`);
  await press('a', 'down', 'a');
  st = await S();
  must(!st.worn.armor && st.bag['leather-armor'] === 1, `Take off: the leather goes back into the bag (got ${J(st)})`);
  must(J(await strip()) === J(['ARMOUR', '1 thing in the bag fits it.']), `the place is empty and the leather fits it (got ${J(await strip())})`);
  // B with a box open closes the box only; B again closes the page
  await press('right', 'right', 'down', 'a', 'b');
  must(await top() === 'page:gear' && rowsOf(await words()).length === 0, 'B with the box open closes the box, not the page');
  await press('b'); await g.wait(300);
  must(await g.ev('return window.__GR') === 'closed' && await top() === 'walk', `B closes the page (${await g.ev('return window.__GR')}, top ${await top()})`);
  await g.wait(600);
  must(await pageParts() === base, `nothing left drawn (page parts ${base} -> ${await pageParts()})`);
  const errs = typeof g.errors === 'function' ? await g.errors() : (g.errors || []);
  must(errs.length === 0, `no page errors (${errs.slice(0, 2).join('; ')})`);
} catch (x) { must(false, 'threw: ' + (x && x.stack || x)); }
clearTimeout(dog); await g.close();
console.log(failed ? `FAIL ${STEP}` : `PASS ${STEP}`); process.exit(failed ? 1 : 0);
