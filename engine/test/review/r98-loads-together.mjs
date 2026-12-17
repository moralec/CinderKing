// Review 98 (engine audit F7, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): pictures load together. gfx/screen.js put
// every load on one queue, one Phaser loader batch a file, so entering a map on a phone waited for some 15 files in a row. Now the
// loads asked for while no batch runs go in one batch, and those asked for during a batch in the next; each promise still resolves
// or rejects for its own file, and a file asked for twice is loaded once. The real game. Run from the build folder.
import {openReal} from './_game.mjs';
import {harness} from './_lib.mjs';
const T = harness('r98-loads-together');
const g = await openReal();
try {
  const r = await g.ev(`const s = __main.engine.screen, sc = s.scene; let starts = 0;
    const st = sc.load.start.bind(sc.load); sc.load.start = () => { starts++; return st(); };
    const pics = ['assets/ui/armor.png', 'assets/ui/bottle.png', 'assets/ui/brass-key.png', 'assets/ui/club.png', 'assets/ui/dagger.png'];
    const ok = await Promise.allSettled([...pics.map((p, i) => s.loadImage('r98:' + i, p)), s.loadImage('r98:0', pics[0]), s.loadImage('r98:bad', 'assets/ui/no-such-file.png')]);
    sc.load.start = st;
    return {starts, states: ok.map((o) => o.status), have: pics.map((p, i) => sc.textures.exists('r98:' + i))};`);
  T.must(r.have.every(Boolean), `every picture is loaded (${JSON.stringify(r.have)})`);
  T.must(JSON.stringify(r.states) === JSON.stringify(['fulfilled', 'fulfilled', 'fulfilled', 'fulfilled', 'fulfilled', 'fulfilled', 'rejected']),
    `each promise for its own file: the missing one rejects, the rest resolve (${JSON.stringify(r.states)})`);
  T.must(r.starts <= 2, `seven loads asked at once start at most two loader batches (${r.starts})`);
  T.must(g.errors.filter((e) => !/no-such-file|404|Failed to process file/.test(e)).length === 0, 'no other page errors (' + JSON.stringify(g.errors).slice(0, 300) + ')');
} finally { await g.close(); }
T.end();
