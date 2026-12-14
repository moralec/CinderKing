// Review 106 (engine audit H1, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): the two dead pages are gone. pages/items.js
// and pages/shop.js were wired in main.js though nothing opened them (the menu's Bag and Gear are pages/itemscreen.js and gear.js;
// every shop step in the story says buy or sell). They are removed; a shop step with no mode now fails with a clear error instead
// of opening the old page. The real game. Run from the build folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r106-dead-pages-gone');
const g = await openReal();
try {
  const r = await g.ev(`const P = __main.engine.pages;
    const files = {};
    for (const f of ['items', 'shop']) files[f] = (await fetch('/pages/' + f + '.js')).status;
    let err = null;
    const step = __main.engine.runner.inPlace([{open: 'shop', with: {shop: 'fenn-store'}}]).then(() => 'closed', (e) => { err = String(e && e.message || e); return 'threw'; });
    const how = await Promise.race([step, new Promise((res) => setTimeout(() => res('still open after 3 s'), 3000))]);
    if (how !== 'threw') { err = how + ' (top ' + __main.engine.input.top().name + ')'; for (let i = 0; i < 4 && __main.engine.input.top().name !== 'walk'; i++) { __main.engine.input.press('b'); await new Promise((res) => setTimeout(res, 300)); } }
    return {items: typeof P.openItems, shop: typeof P.openShop, files, err, top: __main.engine.input.top().name};`);
  T.must(r.items === 'undefined' && r.shop === 'undefined', `engine.pages has no openItems or openShop (${r.items}, ${r.shop})`);
  T.must(r.files.items === 404 && r.files.shop === 404, `pages/items.js and pages/shop.js are not served (${JSON.stringify(r.files)})`);
  T.must(/mode "buy" or "sell"/.test(r.err || ''), `a shop step with no mode fails with a clear error (${r.err})`);
  T.must(r.top === 'walk', `and the walk is on top (${r.top})`);
} finally { await g.close(); }
T.end();
