// step 980 (systems/arena.js: the B menu in a cream box and the bar of things to use): node plans/v2-arena-bar/tests/step-980.mjs
//   (in the build folder; exit 0 = pass)
// Design action-battle, addendum E (docs/designs/action-battle/addendum-e-menu.md, approved 8 Dec): with layouts.arena.menu.bar,
// B opens a box in layouts.parts[menu.style] over a dim; Items (texts battle.items) opens the bar: a slot per thing of potionList,
// icon, count above 1, the chosen slot framed, name and texts battle.heals on the right, battle.none when empty, < and > when it
// scrolls; left/right move over the things only, A drinks as before, B goes back to the box. Without menu.bar: today's list.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-980: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-980: the test froze (no answer in 60 s)'); process.exit(1); }, 60000);
const here = path.dirname(new URL(import.meta.url).pathname);
const J = JSON.stringify;
const POT = 'potion-of-healing';
const BAR = { panel: [6, 32, 308, 38], slots: 6, first: [16, 37], slot: [24, 28], step: 26, icon: [4, 3], count: [22, 19], name: [182, 40],
  line: 10, more_left: [7, 47], more_right: [171, 47], chosen_fill: '#f8f8e8', frame_ink: '#203020', slot_fill: '#e6e2c8', slot_edge: '#a8a48c',
  what_ink: '#587058' };
const MENU = { panel: [236, 100, 76, 48], list: [244, 110, 64, 32], gap: 16, style: 'card', dim: 0.18, bar: BAR };
try {
  const { F, stage, spec } = await import(pathToFileURL(path.join(here, '_stage.mjs')).href);
  const Ar = await import(pathToFileURL(path.resolve(process.cwd(), 'systems/arena.js')).href);
  const flush = async () => { for (let i = 0; i < 10; i++) await F.flush(); };
  const hex = (s) => parseInt(s.slice(1), 16);
  // a fight on the card's stage with addendum E's data (or `menu` as given); the (i) help already seen
  async function ready({ menu = MENU, bag = {}, more = {}, edit } = {}) {
    const e = await stage(), L = e.content.layouts.arena, T = e.content.texts.battle;
    e.state.seen.ids = ['help:arena'];
    L.menu = JSON.parse(J(menu)); L.sounds = { ...(L.sounds || {}), cursor: 's-blip' };
    T.items = 'Items'; T.heals = 'Heals {heal}';
    e.content.items[POT].icon = 'ui:potion';
    const audio = []; e.audio = { sound: (id) => audio.push(id) };
    if (edit) edit(e);
    Object.assign(e.state.bag, bag);
    const ar = Ar.createArena(e); ar.open(spec(e, 'rat', more)); await flush();
    return { e, ar, L, T, audio };
  }
  const P = (o) => o.e.content.layouts.parts;
  const words = (o) => o.e.text.live().map((t) => t.str).filter((w) => w.trim() !== '');
  const rowsShown = (o) => words(o).map((w) => (w.startsWith(P(o).cursor) || w.startsWith(P(o).blank) ? w.slice(1) : w));
  const marked = (o) => words(o).filter((w) => w.startsWith(P(o).cursor)).map((w) => w.slice(1));
  const boxes = (o) => o.e.draw.live().filter((h) => h.kind === 'box');
  const slotBoxes = (o) => boxes(o).filter((h) => h.y === BAR.first[1] && h.w === BAR.slot[0] && h.h === BAR.slot[1]);

  // 1. B: the cream box over a dim, Items then Run, the cursor on Items
  let o = await ready({ bag: { [POT]: 2 } });
  o.e.input.press('b');
  must(o.ar.view().menu === true, 'B opens the menu');
  const card = P(o).card, panel = boxes(o).find((h) => h.x === MENU.panel[0] && h.y === MENU.panel[1]);
  must(panel && panel.w === 76 && panel.h === 48 && panel.style && panel.style.fill === hex(card.fill) && panel.style.edge === hex(card.edge),
    `the box at menu.panel in layouts.parts.card (fill ${card.fill}, edge ${card.edge}) (boxes ${J(boxes(o).map((b) => [b.x, b.y, b.w, b.h, b.style]))})`);
  const dims = o.e.draw.live().filter((h) => h.kind === 'rect' && h.alpha === 0.18);
  must(dims.length === 1 && dims[0].x === 0 && dims[0].y === 0 && dims[0].w === 320 && dims[0].h === 240 && dims[0].colour === 0, `one black rect over the screen at menu.dim 0.18 (got ${J(dims)})`);
  must(dims.length === 1 && panel && o.e.draw.all.indexOf(dims[0]) < o.e.draw.all.indexOf(panel), 'the dim is made before the box (under it)');
  must(J(rowsShown(o)) === J(['Items', 'Run']) && J(marked(o)) === J(['Items']), `rows Items, Run (texts battle.items), the cursor on Items (shown ${J(words(o))})`);
  // up and down stop at the ends, the cursor sound at each move
  o.e.input.press('up');
  must(J(marked(o)) === J(['Items']) && o.audio.length === 0, `up on Items stays (no wrap, no sound) (marked ${J(marked(o))}, sounds ${J(o.audio)})`);
  o.e.input.press('down');
  must(J(marked(o)) === J(['Run']) && J(o.audio) === J(['s-blip']), `down: Run, with the cursor sound (marked ${J(marked(o))}, sounds ${J(o.audio)})`);
  o.e.input.press('down');
  must(J(marked(o)) === J(['Run']) && o.audio.length === 1, 'down on Run stays');
  o.e.input.press('left'); o.e.input.press('right');
  must(J(marked(o)) === J(['Run']) && o.ar.view().bar === null, 'left and right do nothing in the box');
  o.e.input.press('b');
  must(o.ar.view().menu === false && !o.e.draw.live().some((h) => h.kind === 'rect' && h.alpha === 0.18) && !words(o).some((w) => /Items|Run/.test(w)),
    'B closes the box: the dim and the rows are gone');
  o.ar.close();

  // 2. a boss: Items only, the box one gap shorter
  o = await ready({ more: { boss: true } });
  o.e.input.press('b');
  const bp = boxes(o).find((h) => h.x === MENU.panel[0] && h.y === MENU.panel[1]);
  must(J(rowsShown(o)) === J(['Items']) && bp && bp.h === 48 - 16, `against a boss: Items only, the box ${48 - 16} tall (rows ${J(rowsShown(o))}, box ${bp && bp.h})`);
  o.ar.close();

  // 3. Items: the bar
  o = await ready({ bag: { [POT]: 2 } });
  o.e.input.press('b'); o.e.input.press('a');
  await flush();
  const v = o.ar.view();
  must(v.menu === true && v.bar && v.bar.index === 0 && J(v.bar.ids) === J([POT]), `Items opens the bar: view().bar {index 0, ids [${POT}]} (got ${J(v.bar)})`);
  must(!rowsShown(o).includes('Items') && !rowsShown(o).includes('Run'), `the box is gone while the bar is open (shown ${J(words(o))})`);
  const barPanel = boxes(o).find((h) => h.x === 6 && h.y === 32 && h.w === 308 && h.h === 38);
  must(barPanel && barPanel.style.fill === hex(card.fill), 'the bar panel at bar.panel in the cream style');
  const sb = slotBoxes(o);
  must(sb.length === 6 && sb.map((h) => h.x).join() === [16, 42, 68, 94, 120, 146].join(), `six slots at first + k x step (got ${J(sb.map((h) => h.x))})`);
  const chosen = sb.find((h) => h.x === 16);
  must(chosen && chosen.style.fill === hex(BAR.frame_ink) && chosen.style.edge === hex(BAR.frame_ink), 'the chosen slot: an outer box all frame_ink');
  const inner = boxes(o).find((h) => h.x === 17 && h.y === 38 && h.w === 22 && h.h === 26);
  must(inner && inner.style.fill === hex(BAR.chosen_fill) && inner.style.edge === hex(BAR.frame_ink), 'inside it a box 1 px in, chosen_fill edged frame_ink (a 2 px frame)');
  const other = sb.find((h) => h.x === 42);
  must(other && other.style.fill === hex(BAR.slot_fill) && other.style.edge === hex(BAR.slot_edge), 'an empty slot: slot_fill edged slot_edge');
  const cnt = o.e.text.live().find((t) => t.str === '2');
  must(cnt && cnt.x === 16 + 22 && cnt.y === 37 + 19 && cnt.opts.right === true, `the count "2" right-aligned at the slot + count (got ${J(cnt && [cnt.x, cnt.y, cnt.opts])})`);
  const icon = o.e.draw.live().find((h) => h.kind === 'image' && h.key === 'ui:potion');
  must(icon && icon.x === 20 && icon.y === 40, `the icon ui:potion at the slot + icon [20, 40] (got ${J(icon && [icon.x, icon.y])})`);
  const name = o.e.text.live().find((t) => t.str === 'Potion of'), name2 = o.e.text.live().find((t) => t.str === 'Healing'), what = o.e.text.live().find((t) => t.str === 'Heals 2d4+2');
  must(name && name.x === 182 && name.y === 40 && name2 && name2.x === 182 && name2.y === 50, `the name wrapped to 16 letters: "Potion of" at bar.name, "Healing" a line under (got ${J([name && [name.x, name.y], name2 && [name2.x, name2.y]])})`);
  must(what && what.x === 182 && what.y === 60 && what.opts.ink === BAR.what_ink, `"Heals 2d4+2" at name y + 2 line in what_ink (got ${J(what && [what.x, what.y, what.opts])})`);
  // right: no other thing, nothing moves; B back to the box with the cursor on Items
  o.audio.length = 0;
  o.e.input.press('right'); o.e.input.press('up');
  must(o.ar.view().bar.index === 0 && o.audio.length === 0, 'right past the last thing and up do nothing');
  o.e.input.press('b'); await flush();
  must(o.ar.view().bar === null && J(marked(o)) === J(['Items']) && !o.e.draw.live().some((h) => h.kind === 'image' && h.key === 'ui:potion') && slotBoxes(o).length === 0,
    `B: back to the box, cursor on Items, the bar and its icon gone (marked ${J(marked(o))})`);
  // A drinks: rolled, out of the bag, the menu closed with everything it drew
  o.e.input.press('a'); await flush();
  o.e.input.press('a');
  must(o.e.state.bag[POT] === 1 && o.ar.view().menu === false, `A drinks: the bag keeps 1 (has ${o.e.state.bag[POT]}), the menu closes`);
  must(slotBoxes(o).length === 0 && !o.e.draw.live().some((h) => (h.kind === 'rect' && h.alpha === 0.18) || (h.kind === 'image' && h.key === 'ui:potion')) && !words(o).some((w) => /Potion|Heals/.test(w)),
    'nothing of the menu is left: slots, dim, icon, words');
  const ev = o.ar.stepN(1, {});
  must(ev.some((x) => x.kind === 'drink'), `the next step drinks it (events ${J(ev)})`);
  o.ar.close();

  // 4. a late icon: B before the picture arrives leaves no icon
  o = await ready({ bag: { [POT]: 1 } });
  o.e.input.press('b'); o.e.input.press('a'); o.e.input.press('b');
  await flush();
  must(!o.e.draw.live().some((h) => h.kind === 'image' && h.key === 'ui:potion'), 'an icon that arrives after the bar closed is destroyed');
  must(!o.e.text.live().some((t) => t.str === '1'), 'a count of 1 is not written');
  o.ar.close();

  // 5. nothing to use: the bar opens, battle.none at name, A does nothing, B back
  o = await ready();
  o.e.input.press('b'); o.e.input.press('a');
  const none = o.e.text.live().find((t) => t.str === o.T.none);
  must(o.ar.view().bar && o.ar.view().bar.ids.length === 0 && none && none.x === 182 && none.y === 40, `empty: the bar with "${o.T.none}" at bar.name (got ${J(none && [none.x, none.y])})`);
  must(slotBoxes(o).length === 6 && slotBoxes(o).every((h) => h.style.fill === hex(BAR.slot_fill)), 'six empty slots, none framed');
  o.e.input.press('a');
  must(o.ar.view().menu === true && o.ar.view().bar, 'A does nothing on an empty bar');
  o.e.input.press('b');
  must(o.ar.view().bar === null && J(marked(o)) === J(['Items']), 'B goes back to the box');
  o.ar.close();

  // 6. more things than slots: the row scrolls, < and >, right moves over the things only
  const many = {}, ids = [];
  o = await ready({ edit: (e) => { for (let k = 0; k < 8; k++) { const id = 'draught-' + k; ids.push(id); e.content.items[id] = { id, name: 'Draught ' + String.fromCharCode(65 + k), kind: 'potion', effect: { heal: '1d4' } }; many[id] = 1; } Object.assign(e.state.bag, many); } });
  o.e.input.press('b'); o.e.input.press('a');
  const all = o.ar.view().bar.ids;
  must(all.length === 8, `the bar lists the 8 draughts (got ${J(all)})`);
  must(o.e.text.live().some((t) => t.str === '>' && t.x === 171 && t.y === 47) && !o.e.text.live().some((t) => t.str === '<'), '> at more_right when things lie beyond, no < at the start');
  for (let k = 0; k < 10; k++) o.e.input.press('right');
  must(o.ar.view().bar.index === 7, `right stops on the last thing (index ${o.ar.view().bar.index})`);
  must(o.e.text.live().some((t) => t.str === '<' && t.x === 7 && t.y === 47) && !o.e.text.live().some((t) => t.str === '>'), '< at more_left once scrolled to the end, no >');
  const chosenNow = slotBoxes(o).find((h) => h.style.fill === hex(BAR.frame_ink));
  must(chosenNow && chosenNow.x === 16 + 5 * 26, `the last thing sits in the last slot, framed (at ${chosenNow && chosenNow.x})`);
  o.ar.close();

  // 7. winNow closes everything
  o = await ready({ bag: { [POT]: 2 } });
  o.e.input.press('b'); o.e.input.press('a'); await flush();
  o.ar.winNow();
  must(slotBoxes(o).length === 0 && !o.e.draw.live().some((h) => (h.kind === 'rect' && h.alpha === 0.18) || (h.kind === 'image' && h.key === 'ui:potion')), 'winNow takes the bar, the dim and the icon down');
  o.ar.close();

  // 8. without menu.bar: today's list (and today's Item word)
  o = await ready({ menu: { panel: [232, 150, 80, 56], list: [240, 158, 64, 40], potions: [240, 158, 64, 40], note: [240, 192], gap: 14 }, bag: { [POT]: 2 },
    edit: (e) => { delete e.content.texts.battle.items; } });
  o.e.input.press('b');
  must(rowsShown(o).includes(o.T.item) && !o.e.draw.live().some((h) => h.kind === 'rect' && h.alpha === 0.18), `no bar: the box shows "${o.T.item}", no dim`);
  o.e.input.press('a');
  must(rowsShown(o).includes('Potion of Healing x2') && o.ar.view().bar === null, `no bar: Item opens today's list (shown ${J(words(o))})`);
  o.ar.close();
} catch (x) { failed++; console.log('FAIL step-980: threw ' + (x && x.stack || x)); }
clearTimeout(dog);
if (failed) { console.log(`step-980: ${failed} failed`); process.exit(1); }
console.log('step-980: pass'); process.exit(0);
