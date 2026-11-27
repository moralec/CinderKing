// step 803 (pages: the page titles in the approved brown): node plans/v2-small-fixes-a/tests/step-803.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-803: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-803: ${msg}`); } };
try {
for (const f of ['pages/sheet.js', 'pages/items.js', 'pages/shop.js']) {
  const src = fs.readFileSync(path.resolve(process.cwd(), f), 'utf8');
  must(!/8a4a1c/i.test(src), `${f}: no colour in code (the brown is layouts.parts.title_ink)`);
  must(/title_ink/.test(src), `${f}: the title is written in layouts.parts.title_ink`);
}
const {mkEngine, texts, F} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-small-fixes-a/tests/engine.mjs')).href);
const flush = async () => { for (let i = 0; i < 12; i++) await F.flush(); };
const BROWN = '#8a4a1c', INK = '#203020';
const S = await load('pages/sheet.js'), I = await load('pages/items.js'), P = await load('pages/shop.js');
// open a page, read its texts, close it with B
async function open(fn) { const e = await mkEngine(); const p = fn(e); let closed = false; p.then(() => { closed = true; }, (x) => { closed = x; }); await flush(); return {e, p, closed: () => closed}; }
const close = async (o) => { o.e.input.press('b'); await flush(); };
// 1. Party (the sheet): its heading "Rowan, Ranger" in brown; the level and the rest in the ink
{
  const o = await open((e) => S.openSheet(e));
  const t = texts(o.e); const head = t.find((x) => x.str === 'Rowan, Ranger'); const lvl = t.find((x) => /^Level /.test(x.str));
  must(head && head.ink === BROWN, `the sheet's heading "Rowan, Ranger" in ${BROWN} (got ${JSON.stringify(head)})`);
  must(head && head.x === 92 && head.y === 16, 'the heading where it was (92, 16)');
  must(lvl && lvl.ink !== BROWN, `"Level 1" is not a title: not brown (got ${JSON.stringify(lvl)})`);
  must(t.filter((x) => x.ink === BROWN).length === 1, `only the heading is brown on the sheet (got ${JSON.stringify(t.filter((x) => x.ink === BROWN))})`);
  await close(o); must(o.closed() === true, 'B still closes the sheet');
}
// 2. Items and Gear: the page title in brown
for (const [fn, title] of [['openItems', 'Items'], ['openGear', 'Gear']]) {
  const o = await open((e) => I[fn](e));
  const t = texts(o.e); const head = t.find((x) => x.str === title);
  must(head && head.ink === BROWN, `${fn}: the title "${title}" in ${BROWN} (got ${JSON.stringify(head)})`);
  must(head && head.x === 20 && head.y === 16, `${fn}: the title where it was (20, 16)`);
  await close(o); must(o.closed() === true, `B still closes ${fn}`);
}
// 3. the shop: "Buy" in brown, and still brown when Right turns it to "Sell"
{
  const shop = 'fenn-store';
  const o = await open((e) => P.openShop(e, {shop}));
  let head = texts(o.e).find((x) => x.str === 'Buy');
  must(head && head.ink === BROWN, `the shop's title "Buy" in ${BROWN} (got ${JSON.stringify(head)})`);
  const gold = texts(o.e).find((x) => / gp$/.test(x.str));
  must(gold && gold.ink === INK, `the gold is not a title: in the ink (got ${JSON.stringify(gold)})`);
  o.e.input.press('right'); await flush();
  head = texts(o.e).find((x) => x.str === 'Sell');
  must(head && head.ink === BROWN, `Right: "Sell" in ${BROWN} (got ${JSON.stringify(head)})`);
  await close(o);
}
} catch (e) { failed++; console.log(`FAIL step-803: ${e && e.stack}`); }
console.log(failed ? 'FAIL step-803' : 'PASS step-803'); process.exit(failed ? 1 : 0);
