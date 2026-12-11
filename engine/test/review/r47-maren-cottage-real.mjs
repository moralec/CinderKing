// r47: Maren's cottage, the pilot house (CK-165, wired 28 Nov at the author's "wire everything now", to review). From New game:
// outside Maren's door in Brindlemere, the arrow into the door leads into maren-cottage; keys only, Rowan walks to the painting, the
// hearth and the ledger, and A at each draws its first page (the words of story/drafts/MAREN-COTTAGE.md, from the pack); then down
// out of the door, back in Brindlemere by her door. Real game, headless Chromium. Run from engine/: node test/review/r47-maren-cottage-real.mjs
import { harness } from './_lib.mjs';
import { openReal } from './_game.mjs';
const T = harness('review-r47-maren-cottage-real');
const dog = setTimeout(() => { console.log('FAIL review-r47-maren-cottage-real: no answer in 120 s'); process.exit(1); }, 120000);
const g = await openReal();
const where = () => g.ev('return {...window.__game.player};');
const key = async (k) => { await g.press(k); await g.wait(60); await g.idle(4000); };
const squash = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const ARROW = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
// walk with single arrows: [dir, times] in order
const walk = async (steps) => { for (const [d, n] of steps) for (let i = 0; i < n; i++) await key(ARROW[d]); return where(); };
try {
  const dir = await g.ev(`const e = __main.engine; await e.walk.enter('brindlemere#maren', null);
    const d = e.map.current().doors['maren']; return d.y < d.out.y ? 'up' : d.y > d.out.y ? 'down' : d.x < d.out.x ? 'left' : 'right';`);
  await key(ARROW[dir]);
  await g.waitFor(`window.__game.player && window.__game.player.map === 'maren-cottage' && window.__game.idle`, 6000);
  let p = await where();
  T.must(p.map === 'maren-cottage' && p.x === 7 && p.y === 9, `the arrow ${dir} into Brindlemere's maren door leads into maren-cottage at 7,9 (at ${JSON.stringify(p)})`);
  if (p.map === 'maren-cottage') {
    const firstPage = (id) => g.ev(`const t = __main.engine.content.pack.things.find((x) => x.id === '${id}'); const pg = t && (t.says[0].pages ? t.says[0].pages[0] : t.says[0].do.find((d) => d.say).say[0]); return pg && (pg.text || pg);`);
    for (const [id, steps, at] of [
      ['maren-painting', [['up', 6], ['left', 2], ['up', 1]], { x: 5, y: 2 }],
      ['maren-hearth', [['down', 1], ['right', 5]], { x: 10, y: 3 }],
      ['maren-ledger', [['left', 6], ['down', 4], ['left', 2]], { x: 2, y: 7 }]]) {
      p = await walk(steps);
      await key('ArrowUp');   // against the piece: he only turns
      p = await where();
      T.must(p.x === at.x && p.y === at.y && p.facing === 'up', `${id}: Rowan stands at ${at.x},${at.y} facing up (at ${JSON.stringify(p)})`);
      const want = await firstPage(id);
      T.must(!!want, `the pack has the thing ${id} with words`);
      await g.press('Space'); await g.wait(500);
      // a look that opens on a painting (a vista step, Maren's painting since 11 Dec) shows it full screen first: A skips it, then
      // the words come after the fade in
      if (await g.ev(`const t = __main.engine.content.pack.things.find((x) => x.id === '${id}'); return !!(t && t.says.some((s) => (s.do || []).some((d) => d.vista)));`)) {
        await g.wait(700); await g.press('Space'); await g.wait(1200);
      }
      const box = await g.ev(`return __main.engine.text.drawn().filter((t) => t.layer === 'box').map((t) => t.text).join(' ');`);
      const head = squash(want).slice(0, 24);
      T.must(head && squash(box).includes(head), `A at ${id} draws its first page ${JSON.stringify(String(want).slice(0, 50))} (box: ${JSON.stringify(box.slice(0, 120))})`);
      if (process.env.SHOT) await g.D.screenshot(g.page, `${process.env.SHOT}-${id}.png`);
      for (let i = 0; i < 12 && (await g.ev('return !!window.__game.dialogueOpen;')); i++) { await g.press('Space'); await g.wait(200); }
      await g.idle(4000);
    }
    // out: to the door's out cell 7,9, then down through the door
    p = await walk([['right', 5], ['down', 2]]);
    T.must(p.x === 7 && p.y === 9, `back at the door's out cell 7,9 (at ${JSON.stringify(p)})`);
    await key('ArrowDown');
    await g.waitFor(`window.__game.player && window.__game.player.map === 'brindlemere' && window.__game.idle`, 6000);
    p = await where();
    T.must(p.map === 'brindlemere' && p.x === 6 && p.y === 18, `down through the door: back in Brindlemere at Maren's door's out cell 6,18 (at ${JSON.stringify(p)})`);
  }
  T.must(g.errors.length === 0, `no page errors (${g.errors.slice(0, 2).join('; ')})`);
} catch (x) { T.must(false, 'threw: ' + (x && x.stack || x)); }
clearTimeout(dog); await g.close(); T.end();
