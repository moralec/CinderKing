// step 802 (systems/talk.js: the speaker's name in the approved brown): node plans/v2-small-fixes-a/tests/step-802.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-802: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-802: ${msg}`); } };
try {
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/talk.js'), 'utf8');
must(!/\b(Phaser|window|document)\b/.test(src) && !/export\s+default/.test(src), 'systems/talk.js: named exports only, no Phaser, window or document');
must(!/8a4a1c/i.test(src), 'no colour in code: the brown comes from layouts.talk.name_ink');
const {mkEngine, F} = await import(pathToFileURL(path.resolve(process.cwd(), 'plans/v2-small-fixes-a/tests/engine.mjs')).href);
const {createTalk} = await load('systems/talk.js');
must(typeof createTalk === 'function', 'systems/talk.js still exports createTalk');
const flush = async () => { for (let i = 0; i < 12; i++) await F.flush(); };
const BROWN = 0x8a4a1c, INK = 0x203020;
// the texts in the box now, top to bottom: [{str, x, y, ink}]
const box = (e) => e.text.live().filter((h) => h.visible && h.layer === 'box' && h.str !== '').sort((a, b) => a.y - b.y || a.x - b.x).map((h) => ({str: h.str, x: h.x, y: h.y, ink: h.opts.ink}));
async function page(setup, run) {
  const e = await mkEngine(); if (setup) setup(e);
  const t = createTalk(e); const p = run(t); let done = false; p.then(() => { done = true; }, () => { done = true; });
  await flush(); const shown = box(e); e.input.press('a'); await flush();
  return {shown, done};
}
// 1. a person's line: the name (the first row) in layouts.talk.name_ink, the words in layouts.talk.ink
let r = await page(null, (t) => t.say(['How are you getting on, lad?'], 'orwyn'));
must(r.shown.length === 2 && r.shown[0].str === 'Orwyn' && r.shown[0].ink === BROWN, `Orwyn's name in the approved brown 0x8a4a1c (got ${JSON.stringify(r.shown)})`);
must(r.shown[1] && r.shown[1].str === 'How are you getting on, lad?' && r.shown[1].ink === INK, `his words stay in the box's ink 0x203020 (got ${JSON.stringify(r.shown[1])})`);
must(r.shown[0] && r.shown[0].x === 80 && r.shown[1] && r.shown[1].x === 80, 'the name and the words where they were (x 80, beside the face)');
must(r.done, 'A still turns the last page and say resolves');
// a short name (Pella) and Rowan himself
r = await page(null, (t) => t.say(['Evening, love.'], 'pella-thrushcombe'));
must(r.shown[0] && r.shown[0].str === 'Pella' && r.shown[0].ink === BROWN, `Pella's short name in brown (got ${JSON.stringify(r.shown)})`);
r = await page(null, (t) => t.say(['I should go.'], 'rowan'));
must(r.shown[0] && r.shown[0].str === 'Rowan' && r.shown[0].ink === BROWN && r.shown[1] && r.shown[1].ink === INK, `Rowan's name in brown (got ${JSON.stringify(r.shown)})`);
// 2. narration has no name: every row in the box's ink
r = await page(null, (t) => t.say([{text: 'An old signpost on the Thornreach road.'}], null));
// since V2LK (29 Nov, the author: one look for game messages, white text): a page with no speaker is white (layouts talk.game.ink)
const TL = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data/layouts.json'), 'utf8')).talk;
const WHITE = parseInt((TL.game ? TL.game.ink : '#203020').slice(1), 16);
must(r.shown.length >= 1 && r.shown[0].str === 'An old signpost on the Thornreach' && r.shown.every((x) => x.ink === WHITE), `narration: no name, its words in the game-message ink (got ${JSON.stringify(r.shown)})`);
// a long line of a person: only the first row (the name) is brown
r = await page(null, (t) => t.say(['I had a bad night of it. The wind took my things clean across the village: my old oak shield, a moonpetal draught, and a little brass key.'], 'orwyn'));
must(r.shown[0] && r.shown[0].ink === BROWN && r.shown.slice(1).length >= 3 && r.shown.slice(1).every((s) => s.ink === INK), `a long line: the name brown, every row of words in the ink (got ${JSON.stringify(r.shown)})`);
// 3. a choice with a speaker: the name in brown, the replies and the cursor in the ink
{
  const e = await mkEngine(); const t = createTalk(e);
  const p = t.choose('How are you getting on, lad?', ['Any idea where they went?', 'I\'ll keep looking'], 'orwyn'); await flush();
  const s = box(e);
  must(s[0] && s[0].str === 'Orwyn' && s[0].ink === BROWN, `choose: the name in brown (got ${JSON.stringify(s[0])})`);
  must(s.filter((x) => x.str !== 'Orwyn').every((x) => x.ink === INK), `choose: the ask, the replies and the cursor in the ink (got ${JSON.stringify(s)})`);
  e.input.press('a'); await flush(); must(await p === 0, 'choose still resolves with the reply picked');
}
// 4. a layout with no name_ink: the name falls back to the box's ink (old data still draws)
r = await page((e) => { e.content.layouts = {...e.content.layouts, talk: {...e.content.layouts.talk}}; delete e.content.layouts.talk.name_ink; }, (t) => t.say(['Hm.'], 'orwyn'));
must(r.shown[0] && r.shown[0].str === 'Orwyn' && r.shown[0].ink === INK, `no layouts.talk.name_ink: the name in the ink (got ${JSON.stringify(r.shown[0])})`);
} catch (e) { failed++; console.log(`FAIL step-802: ${e && e.stack}`); }
console.log(failed ? 'FAIL step-802' : 'PASS step-802'); process.exit(failed ? 1 : 0);
