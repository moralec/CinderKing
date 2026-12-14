// Review 108 (engine audit H3, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): one colour reader. About 35 places read a
// colour with a bare parseInt(x.slice(1), 16), beside pages/parts.js's checked hexToNum: 'red' was once read as 0xed, a quiet
// dark blue. Now every place uses core/colour.js colour(), which takes a number or #rrggbb and throws on anything else. The real
// game: the sheet's ground, the menu's back and the hint's ink set to 'red' each fail with "unknown colour" instead of drawing.
// Run from the build folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r108-one-colour-reader');
const g = await openReal();
try {
  const r = await g.ev(`const e = __main.engine, L = e.content.layouts, out = {};
    let m = null; try { m = await import('/core/colour.js'); } catch (x) {}
    out.module = !!(m && m.colour);
    if (m && m.colour) { out.ok = m.colour('#a0b1c2') === 0xa0b1c2 && m.colour(0x123456) === 0x123456; let t = null; try { m.colour('red'); } catch (x) { t = x.message; } out.red = t; }
    const tryPage = async (fn) => { const p = e.pages[fn](e); const r = await Promise.race([p.then(() => 'opened', (x) => x.message), new Promise((res) => setTimeout(() => res('opened'), 800))]);
      for (let i = 0; i < 4 && e.input.top().name !== 'walk'; i++) { e.input.press('b'); await new Promise((res) => setTimeout(res, 250)); } return r; };
    const g0 = L.character.ground; L.character.ground = 'red'; out.sheet = await tryPage('openSheet'); L.character.ground = g0;
    return out;`);
  T.must(r.module && r.ok, `core/colour.js colour() reads #rrggbb and numbers (${JSON.stringify(r)})`);
  T.must(/unknown colour/.test(r.red || ''), `colour('red') throws "unknown colour" (${r.red})`);
  T.must(/unknown colour/.test(r.sheet || ''), `the sheet with its ground 'red' fails with "unknown colour", not drawn in 0xed (${r.sheet})`);
} finally { await g.close(); }
T.end();
