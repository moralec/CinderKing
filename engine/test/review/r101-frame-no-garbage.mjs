// Review 101 (engine audit F10, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): less garbage every frame. core/clock.js
// tick() filtered its waits into new arrays every frame even with nothing due, and input.js poll() made a new Set and a list of
// the pad's buttons every frame. Now a frame with nothing due and no change makes none of these. The real game: 200 frames' worth
// of clock.tick() and input.poll() with Set, Array.prototype.filter and Object.entries counted. Run from the build folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r101-frame-no-garbage');
const g = await openReal();
try {
  const r = await g.ev(`const e = __main.engine; const n = {set: 0, filter: 0, entries: 0};
    const S0 = window.Set, F0 = Array.prototype.filter, E0 = Object.entries;
    window.Set = class extends S0 { constructor(...a) { super(...a); n.set++; } };
    Array.prototype.filter = function (...a) { n.filter++; return F0.apply(this, a); };
    Object.entries = (o) => { n.entries++; return E0(o); };
    try { for (let i = 0; i < 200; i++) { e.clock.tick(); e.input.poll(); } }
    finally { window.Set = S0; Array.prototype.filter = F0; Object.entries = E0; }
    return n;`);
  T.must(r.filter === 0, `clock.tick() with nothing due filters nothing (${r.filter} filters in 200 frames)`);
  T.must(r.set === 0 && r.entries === 0, `input.poll() makes no new Set or entries list a frame (${JSON.stringify(r)})`);
  T.must(g.errors.length === 0, 'no page errors (' + JSON.stringify(g.errors).slice(0, 200) + ')');
} finally { await g.close(); }
T.end();
