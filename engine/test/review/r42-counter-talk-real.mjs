// r42: talking across a counter in the real game (author, 27 Nov: "we need to make sure that the bars themselves is something you can
// activate to talk to the characters"). From New game: outside the Kettle's door in Brindlemere, the arrow into the door, up the lane
// to the bar, A: Pella's words are drawn on the box; the same at Fenn's Store with Mabel behind her counter. Keys only once outside
// each door. Then (27 Nov, "Anywhere standing next to the bar") along the lane to the far end of the counter, away from the keeper,
// and A there still draws their words. Real game, headless Chromium. Run from game-v2/: node test/review/r42-counter-talk-real.mjs
import { harness } from './_lib.mjs';
import { openReal } from './_game.mjs';
const T = harness('review-r42-counter-talk-real');
const dog = setTimeout(() => { console.log('FAIL review-r42-counter-talk-real: no answer in 120 s'); process.exit(1); }, 120000);
const g = await openReal();
const KEY = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const where = () => g.ev('return {...window.__game.player};');
const key = async (k) => { await g.press(k); await g.wait(60); await g.idle(4000); };
const squash = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
try {
  for (const [door, room, who, bar0, farX] of [['kettle', 'brass-kettle', 'pella-thrushcombe', { x: 9, y: 5 }, 12], ['fenn', 'fenn-store', 'mabel-fenn', { x: 8, y: 5 }, 11]]) {
    // outside the door, then the arrow into it (the door cell is next to its out cell)
    const dir = await g.ev(`const e = __main.engine; await e.walk.enter('brindlemere#${door}', null);
      const d = e.map.current().doors['${door}']; return d.y < d.out.y ? 'up' : d.y > d.out.y ? 'down' : d.x < d.out.x ? 'left' : 'right';`);
    await key(KEY[dir]);
    await g.waitFor(`window.__game.player && window.__game.player.map === '${room}' && window.__game.idle`, 6000);
    let p = await where();
    T.must(p.map === room, `the arrow ${dir} into Brindlemere's ${door} door leads into ${room} (at ${JSON.stringify(p)})`);
    if (p.map !== room) continue;
    const bar = { x: farX, y: bar0.y };
    // up the lane to the bar: the lane is clear, so only up (and sideways onto the bar's column if the doorway put him beside it)
    for (let i = 0; i < 4 && p.x !== bar0.x; i++) { await key(p.x < bar0.x ? 'ArrowRight' : 'ArrowLeft'); p = await where(); }
    for (let i = 0; i < 14 && p.y > bar0.y; i++) { await key('ArrowUp'); p = await where(); }
    // along the lane in front of the counter to its far end (the keeper is not across from it)
    for (let i = 0; i < 6 && p.x < farX; i++) { await key('ArrowRight'); p = await where(); }
    await key('ArrowUp');   // against the counter: he only turns
    p = await where();
    T.must(p.x === bar.x && p.y === bar.y && p.facing === 'up', `Rowan stands at the ${room} counter ${bar.x},${bar.y} facing up (at ${JSON.stringify(p)})`);
    const want = await g.ev(`const e = __main.engine; const { talkFor } = await import('/core/story.js');
      const t = talkFor(e.content.pack, '${who}', e.state); const p = t && t.greet && t.greet[0]; return typeof p === 'string' ? p : p && p.text;`);
    T.must(!!want, `the pack gives ${who} words now`);
    await g.press('Space'); await g.wait(500);
    const box = await g.ev(`return __main.engine.text.drawn().filter((t) => t.layer === 'box').map((t) => t.text).join(' ');`);
    const head = squash(want).slice(0, 24);
    T.must(head && squash(box).includes(head), `A at the ${room} counter draws ${who}'s words ${JSON.stringify(String(want).slice(0, 50))} (box: ${JSON.stringify(box.slice(0, 120))})`);
    if (process.env.SHOT) await g.D.screenshot(g.page, `${process.env.SHOT}-${room}.png`);
    for (let i = 0; i < 12 && (await g.ev('return !!window.__game.dialogueOpen;')); i++) { await g.press('Escape'); await g.wait(150); await g.press('Space'); await g.wait(200); }
    await g.idle(4000);
  }
  T.must(g.errors.length === 0, `no page errors (${g.errors.slice(0, 2).join('; ')})`);
} catch (x) { T.must(false, 'threw: ' + (x && x.stack || x)); }
clearTimeout(dog); await g.close(); T.end();
