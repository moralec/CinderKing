// step 899 (pages/itemcard.js, the v3 look): node plans/v2-item-card-v3/tests/step-899.mjs (build folder)
// Item card v3 (board/designs/item-card-v2, approved 28 Nov; "yes go ahead" 30 Nov): white boxes floating on ochre parchment (#e3cf9f),
// the item books' reds for the name and the headings; a header (picture, name, kind) and three boxes only: Story (the item's own words;
// up/down scroll it), Characteristics (the D&D numbers), Special features (only when it has one). No keys line, no Rowan line, no price
// outside a shop; in a shop the money line ("15 gp → 14 gp", red when short). Every caller keeps its promise: look (A and B close,
// false), buy / sell / bag (A does it when it can: true; B: false). Self-contained: the layout and the words are set here as the card's
// data-proposal has them.
const STEP = 'step-899';
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL ${STEP}: ${msg}`); } };
const dog = setTimeout(() => { console.log(`FAIL ${STEP}: no answer in 150 s`); process.exit(1); }, 150000);
const g = await openReal();
const J = (x) => JSON.stringify(x);
const press = async (...keys) => { for (const k of keys) { await g.ev(`__main.engine.input.press('${k}'); return 1`); await g.wait(200); } };
const top = () => g.ev(`const t = __main.engine.input.top(); return t ? t.name : null`);
const words = () => g.ev(`return __main.engine.text.drawn().filter((t) => t.layer === 'page').map((t) => ({s: t.text, x: t.x, y: t.y, w: t.w}))`);
const boxes = () => g.ev(`return __main.engine.draw.drawn().filter((d) => d.layer === 'page' && d.kind === 'box').map((d) => [d.x, d.y, d.w, d.h])`);
const pageParts = () => g.ev(`return __main.engine.draw.drawn().filter((d) => d.layer === 'page').length + __main.engine.text.drawn().filter((t) => t.layer === 'page').length`);
const LAY = {"note": "item card v3", "ground": "#e3cf9f", "header": [5, 5, 310, 40], "icon": [13, 9], "icon_scale": 2, "name": [54, 13], "line": [54, 27],
  "x": 5, "w": 310, "story_y": 49, "bottom": 219, "between": 4, "pad_x": 9, "head_y": 7, "rule_y": 17, "first_row": 22, "row": 11,
  "box_pad": 26, "foot_pad": 12, "more_x": 298, "money": [14, 226], "cols": 36,
  "box": {"fill": "#f8f8e8", "edge": "#203020", "alpha": 1, "radius": 0},
  "name_ink": "#8a2a1c", "head_ink": "#8a2a1c", "rule_ink": "#c0604a", "ink": "#203020", "soft": "#587058", "short_ink": "#c03828"};
const WORDS = {"note": "item card v3", "story": "Story", "chars": "Characteristics", "special": "Special features", "quest_special": "Quest item: it cannot be sold.", "reads": "It reads: \"{text}\""};
const LONG = "A slender steel blade with a brass swept hilt, longer and lighter than a soldier's sword. Highmarrow's duellists made it the fashion, and the city watch still drills with it. It wins by speed, not weight. The best of them were forged in the Ember Forges under the old king, and their makers' marks are still sought after by collectors who never mean to draw one in anger.";
function wrap(text, cols) { const out = []; let row = ''; for (const w of text.split(' ')) { if (!row) row = w; else if (row.length + 1 + w.length <= cols) row += ' ' + w; else { out.push(row); row = w; } } if (row) out.push(row); return out; }
const open = (args) => g.ev(`window.__C3 = 'open'; import('/pages/itemcard.js').then((m) => m.openItemCard(__main.engine, ${J(args)})).then((r) => { window.__C3 = r; }, (x) => { window.__C3 = 'threw ' + x.message; }); return 1`);
const result = () => g.ev('return window.__C3');
const noKeys = (ws) => !ws.some((w) => /^A:|^A (buy|sell|wear|wield|drink|read|use|take|act)\b|\bB (back|close|no)\b|START/i.test(w.s));
try {
  await g.ev(`const e = __main.engine, c = e.content; c.layouts.card3 = ${J(LAY)}; c.texts.card3 = ${J(WORDS)};
    c.items.rapier = {...c.items.rapier, story: ${J(LONG)}};
    c.items.shield = {...c.items.shield, story: 'Oak boards bound in an iron rim.', special: 'Every village keeps a few.'};
    e.state.hero.worn = {}; e.state.bag = {rapier: 1, shield: 1, 'fathers-note': 1}; e.state.gold = 15;
    // what the card writes and fills, with its colours (the engine's drawn() lists keep no colour)
    window.__ink = []; window.__fill = [];
    const w = e.text.write; e.text.write = (l, x, y, s, o) => { if (l === 'page') window.__ink.push({x, y, s, ink: o && o.ink}); return w(l, x, y, s, o); };
    const r = e.draw.rect; e.draw.rect = (l, x, y, wd, h, col, a) => { if (l === 'page') window.__fill.push({x, y, w: wd, h, col}); return r(l, x, y, wd, h, col, a); };
    return 1`);
  const base = await pageParts();
  const inks = () => g.ev('return window.__ink'), fills = () => g.ev('return window.__fill');
  const clearLog = () => g.ev('window.__ink = []; window.__fill = []; return 1');

  // 1. The rapier, looked at: parchment, header, Story (scrolls), Characteristics; no Special features, no price, no keys
  await open({ id: 'rapier', ctx: 'look' }); await g.wait(800);
  must(await top() === 'page:card', `the card is the top mode (got ${await top()}, ${await result()})`);
  const F = await fills();
  must(F.some((f) => f.x === 0 && f.y === 0 && f.w === 320 && f.h === 240 && f.col === 0xe3cf9f), `the ground is ochre parchment #e3cf9f (rects ${J(F.slice(0, 3))})`);
  let B = await boxes(), I = await inks(), ws = await words();
  must(B.some((b) => J(b) === J(LAY.header)), `the header box ${J(LAY.header)} (boxes ${J(B)})`);
  must(I.some((t) => t.s === 'Rapier' && t.x === 54 && t.y === 13 && t.ink === LAY.name_ink), `the name "Rapier" at [54, 13] in the books' red ${LAY.name_ink} (${J(I.slice(0, 4))})`);
  const kind = I.find((t) => t.x === 54 && t.y === 27);
  must(kind && kind.s && !/gp/.test(kind.s), `the kind under the name, with no price outside a shop (got ${J(kind)})`);
  const head = (word) => I.find((t) => t.s === word && t.ink === LAY.head_ink);
  must(head('Story') && head('Characteristics'), `the headings Story and Characteristics in ${LAY.head_ink} (${J(I.map((t) => t.s))})`);
  must(!I.some((t) => t.s === 'Special features'), 'no Special features box on a rapier (it has none)');
  const rows = wrap(LONG, 36);
  const storyY = LAY.story_y + LAY.first_row;
  must(ws.some((w) => w.s === rows[0] && w.x === 14 && w.y === storyY), `the story's first row "${rows[0]}" at [14, ${storyY}] (words ${J(ws.map((w) => w.s))})`);
  const dmg = await g.ev(`const {facts} = await import('/core/itemfacts.js'); const e = __main.engine; return facts('rapier', e.state, e.content).facts[0]`);
  must(ws.some((w) => w.s === dmg), `Characteristics lists "${dmg}"`);
  must(!ws.some((w) => /gp|Worth|sells for|Foes need|Rowan|\bI\b/.test(w.s)), `no price, no "how it affects the hero", no Rowan line (words ${J(ws.map((w) => w.s))})`);
  must(noKeys(ws), `no keys line (words ${J(ws.map((w) => w.s))})`);
  // the boxes stack: Characteristics ends at the bottom (219); the story box runs from 49 down to 4 above it
  const charBox = B.find((b) => b[0] === 5 && b[1] + b[3] === LAY.bottom);
  const storyBox = B.find((b) => b[0] === 5 && b[1] === LAY.story_y);
  must(charBox && storyBox && storyBox[1] + storyBox[3] === charBox[1] - LAY.between, `Story [5, 49 ...] ends ${LAY.between} above Characteristics, which ends at ${LAY.bottom} (boxes ${J(B)})`);
  const out = ws.filter((w) => w.x < 0 || w.x + w.w > 320 || w.y < 0 || w.y + 8 > 240);
  must(out.length === 0, `every word on the screen (out: ${J(out)})`);
  const lastFit = storyBox ? storyBox[1] + storyBox[3] - LAY.foot_pad : 0;
  const storyWords = ws.filter((w) => rows.includes(w.s));
  must(storyWords.length > 0 && storyWords.length < rows.length && storyWords.every((w) => w.y <= lastFit), `a long story shows the rows that fit its box (${storyWords.length} of ${rows.length}, last at or above ${lastFit})`);
  must(ws.some((w) => w.s === 'v' && w.x === LAY.more_x), `"v" at x ${LAY.more_x} says there is more below`);
  // down scrolls the story by a row; up brings it back
  await press('down'); ws = await words();
  must(ws.some((w) => w.s === rows[1] && w.y === storyY) && !ws.some((w) => w.s === rows[0]) && ws.some((w) => w.s === '^'), `down scrolls: "${rows[1]}" on the first row, "^" shown`);
  await press('up'); ws = await words();
  must(ws.some((w) => w.s === rows[0] && w.y === storyY) && !ws.some((w) => w.s === '^'), 'up scrolls back to the first row');
  for (let i = 0; i < 30; i++) await g.ev(`__main.engine.input.press('down'); return 1`);
  await g.wait(200); ws = await words();
  must(ws.some((w) => w.s === rows[rows.length - 1]) && !ws.some((w) => w.s === 'v'), 'down stops at the story\'s last row (and the "v" goes)');
  await press('a'); await g.wait(200);
  must(await top() !== 'page:card' && await result() === false, `A closes a look card, resolving false (top ${await top()}, ${J(await result())})`);
  must(await pageParts() === base, `nothing of the card is left on the screen (${await pageParts()} parts, ${base} before)`);

  // 2. Father's note: its story (ITEM-STORIES.md, 30 Nov) carries its written words; the quest item's Special features; no numbers
  await clearLog(); await open({ id: 'fathers-note', ctx: 'look' }); await g.wait(800);
  I = await inks(); ws = await words();
  const txt = ws.map((w) => w.s).join(' ');
  must(/"For the road,/.test(txt), `the note's story carries its written words (words ${J(ws.map((w) => w.s))})`);
  must(head('Special features') && ws.some((w) => w.s === WORDS.quest_special), `a quest item: Special features, "${WORDS.quest_special}"`);
  must(!I.some((t) => t.s === 'Characteristics'), 'no Characteristics box for a note (no numbers, no weight)');
  await press('b'); await g.wait(200);
  must(await top() !== 'page:card' && await result() === false, 'B closes it, resolving false');

  // 3. The shield: its own story and its own special line; Special features at the bottom, Characteristics above it
  await clearLog(); await open({ id: 'shield', ctx: 'look' }); await g.wait(800);
  B = await boxes(); ws = await words();
  must(ws.some((w) => w.s === 'Every village keeps a few.') && ws.some((w) => w.s === 'Oak boards bound in an iron rim.'), 'the shield\'s own story and its special line');
  const sp = B.find((b) => b[0] === 5 && b[1] + b[3] === LAY.bottom && b[3] === LAY.box_pad + LAY.row);
  must(!!sp, `Special features (one row: ${LAY.box_pad + LAY.row} high) ends at ${LAY.bottom} (boxes ${J(B)})`);
  await press('b'); await g.wait(200);

  // 4. A shop's Buy card: the pack's name, the kind and the shop's price, the money line; A buys
  await clearLog(); await open({ id: 'torch', ctx: 'buy', price: 1, pack: 10 }); await g.wait(800);
  I = await inks(); ws = await words();
  must(ws.some((w) => w.s === 'Torch (x10)') && ws.some((w) => w.s === 'Gear · 1 gp'), `the Buy card: "Torch (x10)", "Gear · 1 gp" (words ${J(ws.map((w) => w.s))})`);
  const money = I.find((t) => t.x === LAY.money[0] && t.y === LAY.money[1]);
  must(money && money.s === '15 gp → 14 gp' && money.ink === LAY.ink, `the money line "15 gp → 14 gp" at ${J(LAY.money)} (got ${J(money)})`);
  must(noKeys(ws), 'no keys line on the Buy card');
  await press('a'); await g.wait(200);
  must(await top() !== 'page:card' && await result() === true, `A on a Buy card buys: resolves true (${J(await result())})`);

  // 5. Too poor: the money line in red; A does nothing; B goes back
  await g.ev('__main.engine.state.gold = 0; return 1');
  await clearLog(); await open({ id: 'torch', ctx: 'buy', price: 1, pack: 10 }); await g.wait(800);
  I = await inks();
  const short = I.find((t) => t.x === LAY.money[0] && t.y === LAY.money[1]);
  must(short && /short/.test(short.s) && short.ink === LAY.short_ink, `with 0 gp the money line is red (got ${J(short)})`);
  await press('a'); await g.wait(200);
  must(await top() === 'page:card', 'A does nothing when it cannot buy');
  await press('b'); await g.wait(200);
  must(await top() !== 'page:card' && await result() === false, 'B goes back: false');

  // 6. Sell: the money line; A sells. Bag: A does the thing (wield the rapier)
  await g.ev('__main.engine.state.gold = 15; return 1');
  await clearLog(); await open({ id: 'shield', ctx: 'sell', price: 5 }); await g.wait(800);
  I = await inks();
  const sell = I.find((t) => t.x === LAY.money[0] && t.y === LAY.money[1]);
  must(sell && sell.s === '15 gp → 20 gp', `the Sell card's money line "15 gp → 20 gp" (got ${J(sell)})`);
  await press('a'); await g.wait(200);
  must(await result() === true, 'A on a Sell card sells: true');
  await clearLog(); await open({ id: 'rapier', ctx: 'bag' }); await g.wait(800);
  I = await inks();
  must(!I.some((t) => t.x === LAY.money[0] && t.y === LAY.money[1]), 'no money line from the bag (the price shows only in a shop)');
  await press('a'); await g.wait(200);
  must(await result() === true, 'A on a bag card does the thing: true');
  must(await pageParts() === base, 'nothing of any card is left on the screen');
  const errs = g.errors.filter((e) => !/favicon/.test(e));
  must(errs.length === 0, `no page errors (${J(errs.slice(0, 3))})`);
} catch (e) { failed++; console.log(`FAIL ${STEP}: ${e.stack || e}`); }
clearTimeout(dog); await g.close();
console.log(failed ? `${STEP}: ${failed} failed` : `PASS ${STEP}`);
process.exit(failed ? 1 : 0);
