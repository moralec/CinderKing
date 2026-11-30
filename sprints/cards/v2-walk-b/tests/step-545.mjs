// step 545 (pages/hud.js): node plans/v2-walk-b/tests/step-545.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-545: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-545: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-walk-b/assets', rel);
const tmj = (id) => JSON.parse(fs.readFileSync(asset(`game/data/maps/${id}.tmj`), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const throws = (f, re) => { try { f(); } catch (e) { return re.test(e && e.message); } return false; };
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset("../tests/fakes.mjs")).href);
const json = (rel) => JSON.parse(fs.readFileSync(asset("game/" + rel), "utf8"));
const Hero = await load("core/hero.js");
const mkEngine = () => ({config: {SCREEN: {W: 320, H: 240}, TILE: 16}, content: {layouts: json("data/layouts.json"), cast: json("data/cast.json"), items: {}, srd: {rules: json("data/srd/rules.json")}},
  state: {hero: {name: "Rowan", cls: "Ranger", level: 1, xp: 0, hp: null, stats: {str: 16, dex: 14, con: 15, int: 9, wis: 13, cha: 11}, worn: {}}, gold: 15},
  map: {current: () => ({id: "brindlemere", name: "Brindlemere"})}, screen: F.fakeScreen(asset("game")), draw: F.fakeDraw(), text: F.fakeText()});
const hud = (e) => ({boxes: e.draw.live().filter((h) => h.kind === "box" && h.layer === "hud"), rects: e.draw.live().filter((h) => h.kind === "rect" && h.layer === "hud"),
  icons: e.draw.live().filter((h) => h.kind === "image" && h.layer === "hud"), texts: e.text.live().filter((h) => h.layer === "hud")});
const rectAt = (e, x, y) => hud(e).rects.filter((r) => r.x === x && r.y === y);
const Hd = await load('pages/hud.js');
must(typeof Hd.createHud === 'function', 'pages/hud.js must export createHud');
const e = mkEngine(), h = Hd.createHud(e);
must(typeof h.refresh === 'function' && typeof h.show === 'function', 'createHud(engine) returns {refresh(), show(on)}');
const p = h.refresh(); must(p && typeof p.then === 'function', 'refresh() returns a promise (the icons load)'); await p;
const maxHp = Hero.derive(e.state.hero, e.content.items, e.content.srd.rules).maxHp;
let H = hud(e);
must(H.boxes.some((b) => b.x === 4 && b.y === 4 && b.w === 112 && b.h === 34), `the left panel: parts.panel at layouts.hud.left.panel [4, 4, 112, 34] on the layer "hud" (boxes: ${JSON.stringify(H.boxes.map((b) => [b.x, b.y, b.w, b.h]))})`);
must(H.icons.some((i) => i.key === 'ui:heart' && i.x === 9 && i.y === 9) && H.icons.some((i) => i.key === 'ui:star' && i.x === 9 && i.y === 23), `the heart icon ("ui:heart") at [9, 9] and the star ("ui:star") at [9, 23] (icons: ${JSON.stringify(H.icons.map((i) => [i.key, i.x, i.y]))})`);
let hp = rectAt(e, 20, 10);
must(hp.length === 2 && hp[0].w === 90 && hp[0].h === 6 && hp[1].w === 90 && hp[1].colour === 0x58a048, `the HP bar at [20, 10, 90, 6]: a new game (hp null) is full HP, ${maxHp} of ${maxHp}: full, in layouts.hud.inks.hp (got ${JSON.stringify(hp.map((r) => [r.w, r.h, r.colour]))})`);
const lv = H.texts.find((t) => t.str === '1');
must(lv && lv.x === 20 && lv.y === 22 && lv.opts.ink === '#f8f8e8', `the level, "1", at [20, 22] in inks.text (got ${lv && JSON.stringify([lv.x, lv.y, lv.opts])})`);
let xp = rectAt(e, 31, 25);
must(xp.length === 2 && xp[0].w === 79 && xp[0].h === 4 && xp[1].w === 1 && xp[1].colour === 0x58a0d8, `the XP bar starts gap (5) after the level's text width (text.width): x 31, up to right 110 (w 79), y 25, h 4; at 0 XP it shows 1 px (min 1) in inks.xp (got ${JSON.stringify(xp.map((r) => [r.x, r.w, r.h, r.colour]))}; hud rects: ${JSON.stringify(hud(e).rects.map((r) => [r.x, r.y, r.w]))})`);
e.state.hero.hp = 3; await h.refresh();
hp = rectAt(e, 20, 10);
must(hp.length === 2 && hp[1].w === Math.round(90 * 3 / maxHp) && hp[1].colour === 0xc84830, `at 3 of ${maxHp} HP (at most inks.low, 0.3, of the max) the bar is ${Math.round(90 * 3 / maxHp)} px in inks.hp_low (got ${JSON.stringify(hp.map((r) => [r.w, r.colour]))})`);
const left = () => ({boxes: hud(e).boxes.filter((b) => b.x === 4).length, icons: hud(e).icons.filter((i) => i.key === 'ui:heart' || i.key === 'ui:star').length});
must(left().boxes === 1 && left().icons === 2, `each refresh frees what the last one drew (left panels ${left().boxes}, heart and star icons ${left().icons})`);
e.state.hero.level = 2; e.state.hero.xp = 600; e.state.hero.hp = 1000; await h.refresh();
xp = rectAt(e, 31, 25); hp = rectAt(e, 20, 10);
must(xp.length === 2 && xp[1].w === 40, `level 2 with 600 XP: the bar is the part between level 2 (300) and the next (derive xpNext, 900): half, 40 px (got ${JSON.stringify(xp.map((r) => r.w))})`);
must(hp[1].w === 90 && hud(e).texts.some((t) => t.str === '2'), 'HP above the max is full; the level shows 2');
e.state.hero.level = 20; e.state.hero.xp = 400000; await h.refresh();
must(rectAt(e, 37, 25).some((r) => r.w === 73 && r.colour === 0x58a0d8), `at the last level (xpNext null) the XP bar is full (level "20" is 12 px wide: the bar is x 37, 73 px; hud rects: ${JSON.stringify(hud(e).rects.map((r) => [r.x, r.y, r.w]))})`);
h.show(false);
must(hud(e).boxes.length === 0 && hud(e).icons.length === 0 && hud(e).rects.length === 0 && hud(e).texts.length === 0, 'show(false) removes everything the HUD drew');
await h.refresh(); must(hud(e).boxes.length === 0, 'refresh while hidden draws nothing');
const s = h.show(true); if (s && s.then) await s;
must(left().boxes === 1 && left().icons === 2, 'show(true) draws it again');
} catch (e) { failed++; console.log(`FAIL step-545: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'pages/hud.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-545: pages/hud.js must not use Phaser, window, document or a default export (engine rule D0)'); }
console.log(failed ? 'FAIL step-545' : 'PASS step-545'); process.exit(failed ? 1 : 0);
