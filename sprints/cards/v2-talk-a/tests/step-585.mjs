// step 585 (systems/talk.js): node plans/v2-talk-a/tests/step-585.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-585: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-585: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-talk-a/assets', rel);
const json = (rel) => JSON.parse(fs.readFileSync(asset('game/' + rel), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
const tick = () => new Promise((r) => setImmediate(r));
try {
const {talkEngine, settle} = await import(pathToFileURL(asset('../tests/talkfix.mjs')).href);
const B = await import(pathToFileURL(asset('../tests/browser.mjs')).href);
const Tk = await load('systems/talk.js');
const {engine, hc, F, L} = await talkEngine(), hex = F.hex;
const talk = Tk.createTalk(engine);
must(typeof talk.hint === 'function' && typeof talk.choose === 'function' && typeof talk.say === 'function', 'createTalk(engine) returns hint() (and keeps say and choose)');
const line = 'It fits. Almost.', w = engine.text.width(line), x = Math.floor((320 - w) / 2);
let done = false; talk.hint(line, 2000).then(() => { done = true; }, (e) => { done = e; });
await settle();
const t = engine.text.drawn();
must(same(t.map((a) => [a.text, a.x, a.y, a.layer]), [[line, x, 196, 'box']]), `the hint is one line centred across the screen (x ${x}) at hint.y 196 on the box layer (got ${JSON.stringify(t)})`);
must(engine.text.all[0] && hex(engine.text.all[0].opts.ink) === 0xf8f8e8, 'written in hint.ink');
const r = engine.draw.drawn();
must(r.length === 1 && r[0].kind === 'rect' && same([r[0].x, r[0].y, r[0].w, r[0].h], [x - 4, 192, w + 8, 16]) && hex(r[0].colour) === 0x101810 && r[0].alpha === 0.8, `behind it a rect hint.pad (4) larger on every side than the 8 px row, hint.back at hint.alpha (got ${JSON.stringify(r.map((a) => [a.kind, a.x, a.y, a.w, a.h, a.colour, a.alpha]))})`);
must(engine.input.top() === null && talk.open() === false, 'a hint takes no keys (no mode pushed) and the box is not open');
await hc.advance(1900);
must(done === false && engine.text.drawn().length === 1, 'it stays for the time given (still there after 1900 of 2000 ms, by engine.clock)');
await hc.advance(150);
must(done === true, `after the time given the promise resolves (got ${done})`);
must(engine.text.drawn().length === 0 && engine.draw.drawn().length === 0, 'and the line and its back are gone');
done = false; talk.hint('Hm.').then(() => { done = true; }); await settle();
await hc.advance(2400);
must(done === false, 'with no time given it stays config.HINT_MS (2500 ms)');
await hc.advance(150);
must(done === true, 'and is gone after HINT_MS');
// a hint over an open box does not disturb it
let said = false; talk.say(['Hello there.'], 'orwyn', null).then(() => { said = true; }); await settle();
done = false; talk.hint('Hm.', 100).then(() => { done = true; }); await settle(); await hc.advance(150);
must(done === true && talk.open() === true && engine.text.drawn().some((a) => a.text === 'Hello there.'), 'a hint while the box is open goes and leaves the box as it was');
engine.input.press('a'); await settle();
must(said === true, 'and A still turns the page');
// in the browser: the real clock
let st = null;
try {
  st = await B.openStage();
  const t0 = Date.now();
  const res = await st.ev(`const e = __stage.engine; e.talk = (await __stage.use('systems/talk.js')).createTalk(e);
    const p = e.talk.hint('It fits. Almost.', 600); await new Promise((r) => setTimeout(r, 200)); const mid = e.text.drawn().map((t) => [t.text, t.x, t.y]);
    await p; return {mid, after: e.text.drawn().length + e.draw.drawn().length};`);
  const ms = Date.now() - t0;
  must(same(res.mid, [['It fits. Almost.', 96, 196]]), `in the browser the hint is centred: 16 letters of 8 px at x 96, y 196 (got ${JSON.stringify(res.mid)})`);
  must(res.after === 0 && ms >= 550, `and gone after its 600 ms (${ms} ms; ${res.after} parts left)`);
  must(st.errors.length === 0, `no errors in the page (${st.errors.slice(0, 3).join(' | ')})`);
} catch (e) { must(false, 'browser: ' + (e && e.message)); } finally { if (st) await st.close(); }
} catch (e) { failed++; console.log(`FAIL step-585: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/talk.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-585: systems/talk.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-585' : 'PASS step-585'); process.exit(failed ? 1 : 0);
