// r48: the village's things to look at (the author, 28 Nov: "map secondary elements in the map (the well, the fields, etc) and have an
// option to interact with them. Same exactly as the signposts"; wired 28 Nov, to review). From New game, for each thing of
// story/drafts/SCENERY.md: Rowan put on the cell he faces it from, facing it; A draws its first page (from the pack); A to the end
// closes the box (the first look is Rowan's thought alone, a `do` say, since 28 Nov). Real game, headless Chromium. Run from engine/: node test/review/r48-village-things-real.mjs
import { harness } from './_lib.mjs';
import { openReal } from './_game.mjs';
const T = harness('review-r48-village-things-real');
const dog = setTimeout(() => { console.log('FAIL review-r48-village-things-real: no answer in 170 s'); process.exit(1); }, 170000);
const g = await openReal();
const squash = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
// [thing, the cell Rowan stands on, facing]. The honey jar is left out since 29 Nov: it holds the candle (a container, story/drafts/
// KEEPSAKES-V2.md), so its first A finds that; r52 checks it.
// The two wheat fields are left out since 11 Dec: they lost their looks (the author: "nothing special on it and will be visited
// frequently for battles").
const AT = [['well', 37, 27, 'up'], ['hay', 6, 9, 'left'],
  ['kettle-cart', 36, 21, 'up'], ['fenn-barrow', 50, 21, 'up'], ['garden-bed', 47, 28, 'right'],
  ['pond', 14, 25, 'down'], ['mill-wheel', 25, 41, 'up'], ['waystation-ruin', 54, 41, 'up'], ['woodpile', 4, 32, 'down']];
try {
  for (const [id, x, y, facing] of AT) {
    await g.ev(`await __main.engine.walk.enter({ map: 'brindlemere', x: ${x}, y: ${y}, facing: '${facing}' }, null); return true;`);
    await g.idle(5000);
    const want = await g.ev(`const t = __main.engine.content.pack.things.find((x) => x.id === '${id}'); const e = t && t.says[0]; const said = e && (e.pages || ((e.do || []).find((d) => d.say) || {}).say); const pg = said && said[0]; return pg && (pg.text || pg);`);
    T.must(!!want, `the pack has the thing ${id} with words`);
    await g.press('Space'); await g.wait(500);
    const box = await g.ev(`return __main.engine.text.drawn().filter((t) => t.layer === 'box').map((t) => t.text).join(' ');`);
    const head = squash(want).slice(0, 24);
    T.must(head && squash(box).includes(head), `A at ${id} from ${x},${y} facing ${facing} draws ${JSON.stringify(String(want).slice(0, 40))} (box: ${JSON.stringify(box.slice(0, 80))})`);
    if (process.env.SHOT) await g.D.screenshot(g.page, `${process.env.SHOT}-${id}.png`);
    for (let i = 0; i < 12 && (await g.ev('return !!window.__game.dialogueOpen;')); i++) { await g.press('Space'); await g.wait(200); }
    await g.idle(4000);
    T.must(!(await g.ev('return !!window.__game.dialogueOpen;')), `${id}: A to the end closes the box`);
  }
  T.must(g.errors.length === 0, `no page errors (${g.errors.slice(0, 2).join('; ')})`);
} catch (x) { T.must(false, 'threw: ' + (x && x.stack || x)); }
clearTimeout(dog); await g.close(); T.end();
