// step 881 (pages/itemscreen.js: the one item screen): node plans/v2-item-screen/tests/step-881.mjs (build folder)
// The author, 29 Nov: "all screens that have items you highlight behave the same. Look with options to go to the full screen" and
// "exactly the same screen 3 times with different titles: My bag, On sale, Barrel etc." openItemScreen(engine, spec) draws the spec's
// title, one grid of its things, its side lines and an optional button under the grid; the strip shows the highlighted thing; A opens
// the options box (the spec's actions, then Look closer, then Cancel); Look closer opens the look-only item card (step 880); after an
// action the screen is redrawn with the cursor kept; it closes on B or when an action returns 'close'; more things than places
// scroll. Self-contained: it needs only the build and test/review/_game.mjs; the layout and the words are set here, as the card's
// data-proposal has them.
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-881: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-881: no answer in 150 s'); process.exit(1); }, 150000);
const LAYOUT = {"ground": "#d0d8c0", "panel": [4, 4, 312, 170], "strip": [4, 178, 312, 58], "title": [12, 12], "grid": [16, 32], "cols": 6, "rows": 2,
  "slot": 26, "pitch": 32, "icon_d": 5, "ring": 2, "more_up": [206, 32], "more_down": [206, 82], "button_gap": 8, "button_h": 20, "button_dy": 6,
  "side": [216, 32], "gap": 14, "lines": [[12, 186], [12, 200], [12, 218]], "menu": [196, 174, 118], "menu_row": 14, "menu_pad": 4, "menu_indent": 12,
  "menu_dy": 3, "cursor_ink": "#e0b030", "slot_fill": "#f0f0dc", "slot_edge": "#203020", "empty_fill": "#e4ead8", "empty_edge": "#789070"};
const WORDS = {"keys": "A choose   B back", "keys_box": "A choose   B close", "look": "Look closer", "cancel": "Cancel", "nothing": "Nothing here."};
const g = await openReal();
const press = async (...keys) => { for (const k of keys) { await g.ev(`__main.engine.input.press('${k}'); return 1`); await g.wait(150); } };
const texts = () => g.texts();
const top = () => g.ev(`const t = __main.engine.input.top(); return t ? t.name : null`);
const taken = () => g.ev(`return window.__IS.taken`);
const line = (n) => g.ev(`const L = __main.engine.content.layouts.itemscreen; const at = L.lines[${n}];
  const t = __main.engine.text.drawn().filter((x) => x.layer === 'page' && x.x === at[0] && x.y === at[1]); return t.length ? t[t.length - 1].text : null`);
const closed = () => g.ev(`return window.__IS.closed`);
try {
  // a made-up barrel: three things and TAKE ALL; Take and an option that is off on each thing
  await g.ev(`const e = __main.engine; e.content.layouts.itemscreen = ${JSON.stringify(LAYOUT)}; e.content.texts.itemscreen = ${JSON.stringify(WORDS)};
    const items = e.content.items; const ids = Object.keys(items).filter((id) => items[id].cost_gp != null && items[id].name).slice(0, 14);
    const M = window.__IS = {ids, box: ids.slice(0, 3), taken: [], closed: false};
    M.barrel = {mode: 'page:test', title: 'THE TEST BARREL', things: () => M.box.map((id) => ({id, count: id === ids[0] ? 3 : 1})),
      side: () => ['In my bag', {text: 'taken ' + M.taken.length, soft: true}],
      strip: (t) => [items[t.id].name, 'about ' + t.id],
      actions: (t) => [{label: 'Take', run() { M.taken.push(t.id); M.box = M.box.filter((x) => x !== t.id); }}, {label: 'Too dear', off: true, run() { M.taken.push('dear'); }}],
      button: {label: 'TAKE ALL', strip: () => ['Take all ' + M.box.length, 'everything'], actions: () => [{label: 'Take all', run() { M.taken.push(...M.box); M.box = []; return 'close'; }}]}};
    M.bag = {mode: 'page:test', title: 'MY TEST BAG', things: () => ids.map((id) => ({id})), strip: (t) => [items[t.id].name, ''], actions: () => []};
    M.empty = {mode: 'page:test', title: 'EMPTY', things: () => [], strip: () => ['', ''], actions: () => []};
    M.open = async (which) => { M.closed = false; const m = await import('/pages/itemscreen.js'); m.openItemScreen(e, M[which]).then(() => { M.closed = true; }); };
    await M.open('barrel'); return 1`);
  await g.wait(300);
  const N = await g.ev(`const M = window.__IS, it = __main.engine.content.items; return M.ids.map((id) => it[id].name)`);
  must(N.length === 14, `set-up: fourteen things with a price (got ${N.length})`);
  must(await top() === 'page:test', `the screen is the top mode (got ${await top()})`);
  let t = await texts();
  must(['THE TEST BARREL', 'TAKE ALL', 'In my bag', 'taken 0', '3'].every((x) => t.includes(x)), `title, button, side lines and a count of 3 are drawn (got ${JSON.stringify(t)})`);
  must(await line(0) === N[0] && await line(1) === 'about ' + (await g.ev(`return window.__IS.ids[0]`)) && await line(2) === WORDS.keys, `the cursor starts on the first thing: strip "${N[0]}" / keys "${WORDS.keys}" (got "${await line(0)}" / "${await line(2)}")`);
  await press('right');
  must(await line(0) === N[1], `right: the second thing (got "${await line(0)}")`);
  await press('right', 'right');
  must(await line(0) === N[2], `right past the last thing stays on it (got "${await line(0)}")`);
  await press('down');
  must(await line(0) === 'Take all 3', `down from the last row: TAKE ALL (got "${await line(0)}")`);
  await press('up');
  must(await line(0) === N[2], `up from TAKE ALL: back where the cursor was (got "${await line(0)}")`);
  await press('left');
  must(await line(0) === N[1], `left: the second thing (got "${await line(0)}")`);
  // the options box
  await press('a');
  t = await texts();
  must(['Take', 'Too dear', WORDS.look, WORDS.cancel].every((x) => t.includes(x)) && await line(2) === WORDS.keys_box, `A: the box has Take, Too dear, Look closer, Cancel, keys "${WORDS.keys_box}" (got ${JSON.stringify(t)})`);
  await press('down', 'a');
  must((await taken()).length === 0 && (await texts()).includes(WORDS.cancel), 'A on an option that is off does nothing, the box stays');
  await press('b');
  must(!(await texts()).includes(WORDS.cancel) && await line(0) === N[1] && await top() === 'page:test', 'B closes the box only; the cursor is where it was');
  await press('a', 'up', 'a');
  must(!(await texts()).includes(WORDS.cancel) && (await taken()).length === 0, 'up from the first option wraps to Cancel; A on it closes the box, nothing done');
  // Look closer: the look-only card, back to the same place
  await press('a', 'down', 'down', 'a');
  await g.wait(300);
  must(await top() === 'page:card', `Look closer opens the item card (got ${await top()})`);
  await press('a');
  await g.wait(200);
  must(await top() === 'page:test' && await line(0) === N[1], `A on the look-only card closes it: back on the screen, same thing (got ${await top()}, "${await line(0)}")`);
  must((await taken()).length === 0, 'looking closer took nothing');
  // an action: done, redrawn, cursor kept
  await press('a', 'a');
  must(JSON.stringify(await taken()) === JSON.stringify([await g.ev(`return window.__IS.ids[1]`)]), 'Take on the second thing runs the spec\'s action');
  must(await line(0) === N[2] && (await texts()).includes('taken 1'), `after it, the screen is redrawn (side "taken 1") and the cursor keeps its place: now on what moved into it, "${N[2]}" (got "${await line(0)}")`);
  await press('a', 'a');
  must(await line(0) === N[0], `taking the last thing moves the cursor back onto the one before (got "${await line(0)}")`);
  await press('down');
  must(await line(0) === 'Take all 1', `TAKE ALL counts what is left (got "${await line(0)}")`);
  await press('a');
  must(!(await texts()).includes(WORDS.look) && (await texts()).includes(WORDS.cancel), 'on the button the box has no Look closer, only its actions and Cancel');
  await press('a');
  await g.wait(200);
  must(await closed() && await top() !== 'page:test', 'an action that returns close closes the screen and resolves');
  // B closes
  await g.ev(`await window.__IS.open('barrel'); return 1`); await g.wait(300);
  must(await top() === 'page:test' && await line(0) === 'Take all 0', `an empty barrel opens on TAKE ALL (got "${await line(0)}")`);
  await press('b');
  await g.wait(200);
  must(await closed() && await top() === 'walk' && !(await texts()).includes('THE TEST BARREL'), 'B closes the screen: nothing of it left, walking again');
  // more things than places scroll
  await g.ev(`await window.__IS.open('bag'); return 1`); await g.wait(300);
  const P = await g.ev(`return __main.engine.content.layouts.parts`);
  t = await texts();
  must(t.includes('MY TEST BAG') && t.includes(P.more_down) && !t.includes(P.more_up), `14 things in 12 places: the more-below mark, no more-above mark (got ${JSON.stringify(t)})`);
  await press('down', 'down');
  must(await line(0) === N[12], `down twice from the first: the third row's first thing, "${N[12]}" (got "${await line(0)}")`);
  t = await texts();
  must(t.includes(P.more_up), 'scrolled: the more-above mark shows');
  await press('right', 'right', 'down');
  must(await line(0) === N[13], `the last thing is the last stop; down from the last row with no button stays (got "${await line(0)}")`);
  await press('up', 'up', 'up');
  must(await line(0) === N[1], `up three times: the first row again, "${N[1]}" (got "${await line(0)}")`);
  await press('b'); await g.wait(200);
  // nothing at all
  await g.ev(`await window.__IS.open('empty'); return 1`); await g.wait(300);
  must(await line(0) === WORDS.nothing, `nothing in it and no button: the strip says "${WORDS.nothing}" (got "${await line(0)}")`);
  await press('a', 'down', 'right');
  must(await top() === 'page:test' && !(await texts()).includes(WORDS.cancel), 'with nothing in it, keys other than B do nothing');
  await press('b'); await g.wait(200);
  must(await closed(), 'B closes the empty screen');
  must(g.errors.length === 0, 'no page errors: ' + g.errors.join('; '));
} catch (e) { failed++; console.log('FAIL step-881: ' + (e.stack || e)); }
clearTimeout(dog); await g.close();
console.log(failed ? `step-881: ${failed} failed` : 'step-881: ok'); process.exit(failed ? 1 : 0);
