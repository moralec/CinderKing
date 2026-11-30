// step 543 (pages/parts.js): node plans/v2-walk-b/tests/step-543.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-543: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-543: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-walk-b/assets', rel);
const tmj = (id) => JSON.parse(fs.readFileSync(asset(`game/data/maps/${id}.tmj`), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset("../tests/fakes.mjs")).href);
const json = (rel) => JSON.parse(fs.readFileSync(asset("game/" + rel), "utf8"));
const mkEngine = () => ({config: {SCREEN: {W: 320, H: 240}, TILE: 16}, content: {layouts: json("data/layouts.json"), cast: json("data/cast.json")}, screen: F.fakeScreen(asset("game")), draw: F.fakeDraw(), text: F.fakeText()});
const P = await load('pages/parts.js');
for (const f of ['group', 'panel', 'label', 'bar', 'icon', 'portrait', 'sprite']) must(typeof P[f] === 'function', `pages/parts.js must export ${f}`);
const e = mkEngine();
const pi = P.icon(e, [9, 9], 'ui:heart');
must(pi && typeof pi.then === 'function', 'icon returns a promise (the picture loads first)');
const ic = await pi;
must(e.screen.calls.some((c) => c.kind === 'image' && c.key === 'ui:heart' && c.url === 'assets/ui/heart.png'), `icon "ui:heart" loads assets/ui/heart.png as key "ui:heart" (asked ${JSON.stringify(e.screen.calls)})`);
let h = e.draw.live().find((x) => x.key === 'ui:heart');
must(h && h.kind === 'image' && h.layer === 'page' && h.x === 9 && h.y === 9, `and draws it whole with draw.image on "page" at the point (got ${h && [h.kind, h.layer, h.x, h.y]})`);
must(typeof ic.destroy === 'function', 'icon gives {destroy()}'); ic.destroy(); must(h.destroyed, 'destroy() removes it');
await P.icon(e, [5, 5], 'ui:coin', {layer: 'hud'});
must(e.draw.live().find((x) => x.key === 'ui:coin').layer === 'hud', 'opts.layer');
must(await rejects(P.icon(e, [0, 0], 'heart'), /heart/), 'an icon id without "folder:" rejects naming it');
const pp = await P.portrait(e, [10, 6], 'elder-maren', 'calm');
must(e.screen.calls.some((c) => c.kind === 'image' && c.key === 'portrait:elder-maren:calm' && c.url === 'assets/portraits/elder-maren-calm.png'), 'portrait loads cast.people[who].portrait + "-<mood>.png" as key "portrait:<who>:<mood>"');
h = e.draw.live().find((x) => x.key === 'portrait:elder-maren:calm');
must(h && h.x === 10 && h.y === 6 && h.layer === 'page', 'and draws it at the point'); pp.destroy(); must(h.destroyed, 'portrait destroy()');
await P.portrait(e, [0, 0], 'elder-maren', null);
must(e.screen.calls.some((c) => c.key === 'portrait:elder-maren:calm'), 'no mood is "calm"');
await P.portrait(e, [0, 0], 'rowan', 'happy');
must(e.screen.calls.some((c) => c.key === 'portrait:rowan:happy' && c.url === 'assets/portraits/rowan-happy.png'), "Rowan's portrait is cast.hero.portrait");
must(await rejects(P.portrait(e, [0, 0], 'nobody', 'calm'), /nobody/), 'someone not in the cast rejects naming them');
const sp = await P.sprite(e, [56, 72], 'assets/people/rowan-0.png', 3, 2);
must(e.screen.calls.some((c) => c.kind === 'sheet' && c.key === 'assets/people/rowan-0.png' && c.url === 'assets/people/rowan-0.png' && c.fw === 48 && c.fh === 48), 'sprite loads the sheet (key = its path) with the cast frame size');
h = e.draw.live().find((x) => x.kind === 'sprite');
must(h && h.key === 'assets/people/rowan-0.png' && h.fr === 3 && h.x === 56 && h.y === 72 && h.opts.scale === 2 && h.layer === 'page', `and draws that frame with draw.sprite(layer, key, frame, x, y, {scale}) (got ${h && JSON.stringify([h.key, h.fr, h.x, h.y, h.opts])})`);
sp.destroy(); must(h.destroyed, 'sprite destroy()');
await P.sprite(e, [0, 0], 'assets/people/rowan-0.png', 0);
must(e.draw.live().find((x) => x.kind === 'sprite').opts.scale === 1, 'scale defaults to 1');
} catch (e) { failed++; console.log(`FAIL step-543: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'pages/parts.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-543: pages/parts.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-543' : 'PASS step-543'); process.exit(failed ? 1 : 0);
