// step 670 (systems/battle.js): node plans/v2-battle-a/tests/step-670.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-670: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-670: ${msg}`); } };
const asset = (rel) => path.resolve(process.cwd(), 'plans/v2-battle-a/assets', rel);
const rejects = async (p, re) => { try { await p; } catch (e) { return re.test(e && e.message); } return false; };
try {
const F = await import(pathToFileURL(asset('../tests/fakes.mjs')).href);
const M = await import(pathToFileURL(asset('../tests/mk.mjs')).href);
const B = await load('systems/battle.js'); const parts = await load('pages/parts.js');
must(typeof B.createBattle === 'function', 'systems/battle.js must export createBattle');
const e = await M.mkEngine({parts}); e.state.hero.worn = {weapon: 'rapier'};
const b = B.createBattle(e);
must(b && typeof b.fight === 'function' && typeof b.active === 'function' && typeof b.view === 'function', 'createBattle returns {fight, active, view}');
must(b.active() === false, 'active() is false before a fight');
let settled = false; const p = b.fight('bat', {backdrop: 'town'}); p.then(() => { settled = true; }, () => { settled = true; });
for (let i = 0; i < 10; i++) await F.flush();
must(!settled, 'fight() stays pending while the fight goes on (it waits for keys)');
must(e.input.top() && e.input.top().name === 'battle', `the mode "battle" is on top of the input stack (got ${e.input.top() && e.input.top().name})`);
must(e.hud.calls[0] === 'hide', 'the HUD is hidden (engine.hud.show(false))');
must(b.active() === true, 'active() is true during the fight');
const rects = M.pageDraw(e).filter((h) => h.kind === 'rect');
const has = (x, y, w, h, c) => rects.some((r) => r.x === x && r.y === y && r.w === w && r.h === h && r.colour === c);
must(has(0, 0, 320, 32, 0xcfe6f0), 'backdrop: the town sky[0] from y 0 to bands.sky (rect 0,0,320,32 in 0xcfe6f0, a number) on "page"');
must(has(0, 32, 320, 40, 0xe6f0e0), 'backdrop: sky[1] from bands.sky to the horizon 72');
const ridge = rects.filter((r) => r.colour === 0x9cc0a0 && r.w === 20);
must(ridge.length === 16 && ridge.every((r, i) => r.y + r.h === 72), `backdrop: 16 ridge columns 20 px wide standing on the horizon in "far" (got ${ridge.length})`);
must(ridge.some((r) => r.x === 40 && r.h === 14), 'ridge column 2 is at x 40 and 14 px high (town ridge[2])');
must(has(0, 72, 320, 32, 0x98bc70) && has(0, 104, 320, 136, 0xa8cc80), 'backdrop: ground[1] from the horizon to bands.near, ground[0] from bands.near to the bottom');
must(e.screen.calls.some((c) => c.kind === 'sheet' && c.key === 'assets/foes/portraits.png' && c.fw === 32 && c.fh === 32), 'the foe portraits sheet is loaded with frames of portraits.size');
const sp = M.pageDraw(e).filter((h) => h.kind === 'sprite');
const foe = sp.find((h) => h.key === 'assets/foes/portraits.png');
must(foe && foe.fr === 0 && foe.x === 242 && foe.y === 28 && foe.opts.scale === 2, `the bat's portrait: frame 0 at foe.at 242,28, scale 2 (got ${foe && JSON.stringify([foe.fr, foe.x, foe.y, foe.opts])})`);
const me = sp.find((h) => h.key === 'assets/people/rowan-0.png');
must(me && me.fr === 5 && me.x === -12 && me.y === 72 && me.opts.scale === 2, `Rowan: his own sheet (outfit rowan-0), frame stand.right 5, at feet 36,160 minus (24*2, 44*2), scale 2 (got ${me && JSON.stringify([me.fr, me.x, me.y, me.opts])})`);
const boxes = M.pageDraw(e).filter((h) => h.kind === 'box');
for (const r of [[3, 3, 142, 30], [79, 143, 110, 30], [239, 135, 78, 52], [3, 189, 314, 50]])
  must(boxes.some((x) => x.x === r[0] && x.y === r[1] && x.w === r[2] && x.h === r[3] && x.style.fill === 0xf8f8e8 && x.style.edge === 0x203020), `a cream panel (parts.card) at ${r}`);
const t = (x, y) => M.textAt(e, x, y);
must(t(10, 8) && t(10, 8).str === 'Bat', 'the foe\'s name at foe.name 10,8');
must(t(135, 18) && t(135, 18).str === 'AC 12' && t(135, 18).opts.right === true, '"AC 12" right-aligned at foe.ac');
must(t(86, 148) && t(86, 148).str === 'Rowan Lv 1', '"Rowan Lv 1" at hero.name');
must(t(181, 158) && t(181, 158).str === '12/12' && t(181, 158).opts.right === true, `"12/12" right-aligned at hero.hp (a new game: HP is the max) (got ${t(181, 158) && t(181, 158).str})`);
must(rects.some((r) => r.x === 10 && r.y === 21 && r.w === 84 && r.h === 4 && r.colour === 0x58a048), 'the foe\'s HP bar, full, at foe.bar in inks.hp');
must(rects.some((r) => r.x === 86 && r.y === 161 && r.w === 36 && r.h === 4 && r.colour === 0x58a048), 'Rowan\'s HP bar, full, at hero.bar in inks.hp');
must(t(245, 141) && t(245, 141).str === '>Attack' && t(245, 155) && t(245, 155).str === ' Item' && t(245, 169) && t(245, 169).str === ' Run', 'the command list Attack / Item / Run at menu.list, rows 14 apart, cursor on Attack');
const starts = e.content.battle.lines.start.map((s) => s.replace(/\{Foe\}/g, 'Bat'));
must(t(12, 195) && starts.includes(t(12, 195).str), `the log's first row (log.at) tells the start line (got ${t(12, 195) && JSON.stringify(t(12, 195).str)})`);
const v = b.view();
must(v.active === true && Array.isArray(v.log) && v.log.length === 1 && v.log[0] === (t(12, 195) && t(12, 195).str) && v.lastRoll === null && v.result === null, `view() is {active: true, log: [the start line], lastRoll: null, result: null} (got ${JSON.stringify(v)})`);
await F.keys(e.input, 'down'); must(t(245, 155) && t(245, 155).str === '>Item', 'down moves the cursor to Item');
await F.keys(e.input, 'up', 'up'); must(t(245, 169) && t(245, 169).str === '>Run', 'up from Attack wraps to Run');
must(e.input.top().name === 'battle' && !settled, 'arrows do not end the fight');
const e2 = await M.mkEngine({parts}); const b2 = B.createBattle(e2);
b2.fight('rat'); for (let i = 0; i < 10; i++) await F.flush();
must(M.pageDraw(e2).some((h) => h.kind === 'rect' && h.x === 0 && h.y === 0 && h.colour === 0xd8e8c8), 'no backdrop given: backdrops.default');
const e3 = await M.mkEngine({parts}); const b3 = B.createBattle(e3);
must(await rejects(b3.fight('dragon'), /dragon/), 'an unknown foe rejects naming it');
must(await rejects(b3.fight('bandit'), /bandit/), 'a foe with no entry in battle.portraits rejects naming it');
must(e3.input.top().name === 'walk', 'a rejected fight pushes no mode');
} catch (e) { failed++; console.log(`FAIL step-670: ${e && e.message}`); }
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/battle.js'), 'utf8');
if (/\bPhaser\b|\bwindow\.|\bdocument\.|export default/.test(src)) { failed++; console.log('FAIL step-670: systems/battle.js must not use Phaser, window, document or a default export (engine rule D0)'); }
if (/pages\/parts/.test(src)) { failed++; console.log('FAIL step-670: systems/battle.js draws with engine.pages.parts, it does not import pages/parts.js'); }
console.log(failed ? 'FAIL step-670' : 'PASS step-670'); process.exit(failed ? 1 : 0);
