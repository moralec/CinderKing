// step 880 (pages/itemcard.js: a look-only card): node plans/v2-item-screen/tests/step-880.mjs (build folder)
// The item screen's Look closer (step 881) opens the full card only to show the thing: openItemCard(engine, {id, ctx: 'look'}) draws
// the card as from the bag, with no action on its keys line (texts.card.keys_back), and A and B both close it, resolving false. The
// other contexts are unchanged. Self-contained: it needs only the build and test/review/_game.mjs.
import { openReal } from '../../../test/review/_game.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-880: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-880: no answer in 120 s'); process.exit(1); }, 120000);
const g = await openReal();
const press = async (k) => { await g.ev(`__main.engine.input.press('${k}'); return 1`); await g.wait(200); };
const top = () => g.ev(`const t = __main.engine.input.top(); return t ? t.name : null`);
// open a card; window.__C.r holds what it resolved to ('err: ...' when it rejected)
const open = (ctx) => g.ev(`const C = window.__C = {r: 'open'}; const m = await import('/pages/itemcard.js');
  m.openItemCard(__main.engine, {id: window.__ID, ctx: '${ctx}'}).then((v) => { C.r = v; }, (e) => { C.r = 'err: ' + e.message; }); return 1`);
const res = () => g.ev(`return window.__C.r`);
try {
  // a thing Rowan could wield from the bag, so the bag card offers an action
  const id = await g.ev(`const e = __main.engine, it = e.content.items; const F = await import('/core/itemfacts.js');
    const id = Object.keys(it).find((k) => it[k].kind === 'weapon' && F.facts(k, e.state, e.content).act); e.state.bag[id] = 1; window.__ID = id; return id`);
  must(!!id, 'set-up: a weapon with an action from the bag');
  const back = await g.ev(`return __main.engine.content.texts.card.keys_back`);
  const keysAt = () => g.ev(`const L = __main.engine.content.layouts.card; const at = L.foot[2];
    const t = __main.engine.text.drawn().filter((x) => x.x === at[0] && x.y === at[1]); return t.length ? t[t.length - 1].text : null`);
  // look: the keys line has no action; A closes, resolving false
  await open('look'); await g.wait(400);
  must(await top() === 'page:card', `ctx look opens the card (top ${await top()}, ${await res()})`);
  must(await keysAt() === back, `ctx look: the keys line is "${back}" (got "${await keysAt()}")`);
  const name = await g.ev(`return __main.engine.content.items[window.__ID].name`);
  must((await g.texts()).some((t) => t.startsWith(name)), `ctx look: the card shows the thing's name "${name}"`);
  await press('a');
  must(await res() === false && await top() !== 'page:card', `ctx look: A closes it and it resolves false (got ${await res()}, top ${await top()})`);
  must(await g.ev(`return __main.engine.state.bag[window.__ID] === 1 && !Object.values(__main.engine.state.hero.worn).includes(window.__ID)`), 'ctx look: nothing was worn or taken from the bag');
  await open('look'); await g.wait(400);
  await press('b');
  must(await res() === false && await top() !== 'page:card', `ctx look: B closes it and it resolves false (got ${await res()})`);
  // bag: unchanged, A does the thing (resolves true)
  await open('bag'); await g.wait(400);
  must(await keysAt() !== back, `ctx bag still offers its action on the keys line (got "${await keysAt()}")`);
  await press('a');
  must(await res() === true, `ctx bag: A resolves true as before (got ${await res()})`);
  must(g.errors.length === 0, 'no page errors: ' + g.errors.join('; '));
} catch (e) { failed++; console.log('FAIL step-880: ' + (e.stack || e)); }
clearTimeout(dog); await g.close();
console.log(failed ? `step-880: ${failed} failed` : 'step-880: ok'); process.exit(failed ? 1 : 0);
