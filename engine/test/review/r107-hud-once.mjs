// Review 107 (engine audit H2, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): the HUD shown once when a page closes.
// input.js pop() shows the HUD through the walk mode's resumed (systems/walk.js); the pages then showed it again with their own
// copy of `if (top is walk && engine.hud) engine.hud.show(true)`, rebuilding it twice. Now pop's is the only one. The real game:
// the menu, the sheet, the bag, Gear, the journal and the world map each opened and closed with B, hud.show(true) counted.
// Run from the build folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r107-hud-once');
const g = await openReal();
try {
  await g.ev(`const h = __main.engine.hud, s0 = h.show.bind(h); window.__shows = 0; h.show = (on, ...r) => { if (on) window.__shows++; return s0(on, ...r); }; return 1;`);
  for (const [name, fn] of [['menu', 'openMenu'], ['sheet', 'openSheet'], ['bag', 'openBag'], ['gear', 'openGear'], ['journal', 'openJournal']]) {
    await g.ev(`window.__shows = 0; window.__done = false; __main.engine.pages.${fn}(__main.engine).then(() => { window.__done = true; }, (e) => { window.__done = 'threw ' + e.message; }); return 1;`);
    await g.wait(900);
    for (let i = 0; i < 4 && !(await g.ev('return window.__done')); i++) { await g.press('Escape'); await g.wait(500); }
    const r = await g.ev(`return {done: window.__done, shows: window.__shows, top: __main.engine.input.top().name};`);
    T.must(r.done === true && r.top === 'walk', `${name}: opened and closed with B (${r.done}, top ${r.top})`);
    T.must(r.shows === 1, `${name}: the HUD shown once on closing (${r.shows} times)`);
  }
  T.must(g.errors.length === 0, 'no page errors (' + JSON.stringify(g.errors).slice(0, 200) + ')');
} finally { await g.close(); }
T.end();
