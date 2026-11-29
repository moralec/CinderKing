// step 884 (pages/itemscreen.js: all inline, no options box): node plans/v2-item-inline/tests/step-884.mjs (build folder)
// The author, 29 Nov: "we're mixing two different design styles with the floating elements and the inline elements ... commit to
// either one" and "Let's draw all inline" (board/designs/inline-all). The item screen loses its options box: the strip's keys line
// says what each key does ("A take   START look closer   B close"); A does the thing's one action (spec.action) at once; an action
// with `ask` asks first in the strip ("A yes   B no"); START opens the look-only item card (step 880) and comes back to the same
// thing; the button (TAKE ALL) works the same way, with no START. Self-contained: it needs only the build and test/review/_game.mjs;
// the layout and the words are set here, as the card's data-proposal has them.
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-884: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-884: no answer in 150 s'); process.exit(1); }, 150000);
const LAYOUT = {"ground": "#d0d8c0", "panel": [4, 4, 312, 170], "strip": [4, 178, 312, 58], "title": [12, 12], "grid": [16, 32], "cols": 6, "rows": 2,
  "slot": 26, "pitch": 32, "icon_d": 5, "ring": 2, "more_up": [206, 32], "more_down": [206, 82], "button_gap": 8, "button_h": 20, "button_dy": 6,
  "side": [216, 32], "gap": 14, "lines": [[12, 186], [12, 200], [12, 218]], "menu": [196, 174, 118], "menu_row": 14, "menu_pad": 4, "menu_indent": 12,
  "menu_dy": 3, "cursor_ink": "#e0b030", "slot_fill": "#f0f0dc", "slot_edge": "#203020", "empty_fill": "#e4ead8", "empty_edge": "#789070", "ask_cols": 37};
const WORDS = {"keys": "A choose   B back", "keys_box": "A choose   B close", "look": "Look closer", "cancel": "Cancel", "nothing": "Nothing here.",
  "keys_a": "A {verb}", "keys_look": "START look closer", "keys_b": "B {back}", "keys_gap": "   ", "back": "back", "yes_no": "A yes   B no"};
const ASK = 'Take the old iron pot? It is heavy and it will slow you down.';
const g = await openReal();
const press = async (...keys) => { for (const k of keys) { await g.ev(`__main.engine.input.press('${k}'); return 1`); await g.wait(150); } };
const texts = () => g.texts();
const top = () => g.ev(`const t = __main.engine.input.top(); return t ? t.name : null`);
const taken = () => g.ev(`return window.__IN.taken`);
const closed = () => g.ev(`return window.__IN.closed`);
const line = (n) => g.ev(`const L = __main.engine.content.layouts.itemscreen; const at = L.lines[${n}];
  const t = __main.engine.text.drawn().filter((x) => x.layer === 'page' && x.x === at[0] && x.y === at[1]); return t.length ? t[t.length - 1].text : null`);
// nothing of the old options box: no label that is only "Look closer" or "Cancel", no "A choose"
const noBox = async () => { const t = await texts(); return !t.includes(WORDS.look) && !t.includes(WORDS.cancel) && !t.some((x) => /A choose/.test(x)); };
try {
  await g.ev(`const e = __main.engine; e.content.layouts.itemscreen = ${JSON.stringify(LAYOUT)}; e.content.texts.itemscreen = ${JSON.stringify(WORDS)};
    const items = e.content.items; const ids = Object.keys(items).filter((id) => items[id].cost_gp != null && items[id].name).slice(0, 4);
    const M = window.__IN = {ids, box: ids.slice(0, 3), taken: [], closed: false};
    M.barrel = {mode: 'page:test', title: 'THE TEST BARREL', back: 'close', things: () => M.box.map((id) => ({id})),
      side: () => [{text: 'taken ' + M.taken.length, soft: true}],
      strip: (t) => [items[t.id].name, 'about ' + t.id],
      action: (t) => ({label: 'Take', verb: 'take', ask: t.id === ids[2] ? ${JSON.stringify(ASK)} : undefined,
        run() { M.taken.push(t.id); M.box = M.box.filter((x) => x !== t.id); }}),
      button: {label: 'TAKE ALL', strip: () => ['Take all ' + M.box.length, ''], action: () => ({verb: 'take all', run() { M.taken.push(...M.box); M.box = []; return 'close'; }})}};
    M.shelf = {mode: 'page:test', title: 'ONLY TO LOOK AT', things: () => ids.slice(0, 2).map((id) => ({id})), strip: (t) => [items[t.id].name, ''], action: () => null};
    M.open = async (which) => { M.closed = false; const m = await import('/pages/itemscreen.js'); m.openItemScreen(e, M[which]).then(() => { M.closed = true; }); };
    await M.open('barrel'); return 1`);
  await g.wait(300);
  const N = await g.ev(`const M = window.__IN, it = __main.engine.content.items; return M.ids.map((id) => it[id].name)`);
  const ID = await g.ev(`return window.__IN.ids`);
  must(N.length === 4, `set-up: four things with a price (got ${N.length})`);
  must(await top() === 'page:test', `the screen is the top mode (got ${await top()})`);
  must(await line(0) === N[0] && await line(2) === 'A take   START look closer   B close', `the keys line says what each key does: "A take   START look closer   B close" (got "${await line(2)}")`);
  // A does it at once
  await press('a');
  must(JSON.stringify(await taken()) === JSON.stringify([ID[0]]), `A takes the first thing at once (taken ${JSON.stringify(await taken())})`);
  must(await noBox(), `no options box after A (drawn ${JSON.stringify(await texts())})`);
  must(await line(0) === N[1] && (await texts()).includes('taken 1') && await top() === 'page:test', `after it the screen is redrawn and the cursor keeps its place: "${N[1]}" (got "${await line(0)}")`);
  // an action that asks: the question in the strip, A yes / B no
  await press('right');
  must(await line(0) === N[2], `right: the third thing (got "${await line(0)}")`);
  await press('a');
  must(await line(0) === 'Take the old iron pot? It is heavy' && await line(1) === 'and it will slow you down.' && await line(2) === WORDS.yes_no,
    `A on a thing that asks: the question in the strip's two lines, keys "${WORDS.yes_no}" (got "${await line(0)}" / "${await line(1)}" / "${await line(2)}")`);
  must((await taken()).length === 1 && await noBox(), 'asking takes nothing yet and draws no box');
  await press('left', 'start');
  must(await line(2) === WORDS.yes_no && await top() === 'page:test', 'while it asks, arrows and START do nothing');
  await press('b');
  must((await taken()).length === 1 && await line(0) === N[2] && await line(2) === 'A take   START look closer   B close' && await top() === 'page:test',
    `B on the question: nothing taken, back on the same thing with its keys (got "${await line(0)}", ${JSON.stringify(await taken())})`);
  await press('a', 'a');
  must(JSON.stringify(await taken()) === JSON.stringify([ID[0], ID[2]]), `A, then A for yes: taken (got ${JSON.stringify(await taken())})`);
  must(await line(0) === N[1], `taking the last thing moves the cursor onto the one before (got "${await line(0)}")`);
  // START: the look-only card, back to the same thing
  await press('start'); await g.wait(300);
  must(await top() === 'page:card', `START opens the item card (got ${await top()})`);
  await press('b'); await g.wait(200);
  must(await top() === 'page:test' && await line(0) === N[1] && (await taken()).length === 2, `B on the card: back on the screen, same thing, nothing taken (got ${await top()}, "${await line(0)}")`);
  // the button: no START; A does its action
  await press('down');
  must(await line(0) === 'Take all 1' && await line(2) === 'A take all   B close', `on TAKE ALL the keys are "A take all   B close" (got "${await line(2)}")`);
  await press('start'); await g.wait(200);
  must(await top() === 'page:test', `START on the button does nothing (top ${await top()})`);
  await press('a'); await g.wait(200);
  must(await closed() && await top() !== 'page:test' && (await taken()).length === 3, 'A on TAKE ALL takes the rest and closes the screen');
  // a thing with no action: no A on the keys line; A does nothing; B goes back
  await g.ev(`await window.__IN.open('shelf'); return 1`); await g.wait(300);
  must(await line(2) === 'START look closer   B back', `no action: keys "START look closer   B back" (got "${await line(2)}")`);
  await press('a');
  must(await top() === 'page:test' && await line(0) === N[0] && await noBox(), 'no action: A does nothing');
  await press('b'); await g.wait(200);
  must(await closed() && await top() === 'walk' && !(await texts()).includes('ONLY TO LOOK AT'), 'B closes the screen: nothing of it left, walking again');
  must(g.errors.length === 0, 'no page errors: ' + g.errors.join('; '));
} catch (e) { failed++; console.log('FAIL step-884: ' + (e.stack || e)); }
clearTimeout(dog); await g.close();
console.log(failed ? `step-884: ${failed} failed` : 'step-884: ok'); process.exit(failed ? 1 : 0);
