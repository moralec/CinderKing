#!/usr/bin/env node
// tools/perf/shots.mjs: screenshots of a fixed list of screens in the real game (docs/AUDIT-LOOP.md, round 0.1 (a)), so a round that
// must not change what is seen (visual-neutral) can be compared pixel for pixel with the baseline of round 0.2.
//
//   node tools/perf/shots.mjs <dir>                      save <dir>/<screen>.png (and <dir>/shots.json: the list, the page errors)
//   node tools/perf/shots.mjs <dir> --compare <base>     also compare each with <base>/<screen>.png: differing pixels per screen, and
//                                                        <dir>/diff-<screen>.png (differing pixels red over a dimmed copy) where any differ
//   node tools/perf/shots.mjs --compare-only <a> <b>     compare two saved folders, no browser
//   --only <name,...>                                    only these screens
//
// The game runs with a seeded Math.random (lib.mjs), so people, herds and dice repeat. What still moves with time (a flame's flicker,
// rain, the gold arrow's bob, the fight's frames) can differ between two runs: the baseline is taken twice and the second compared
// with the first, which gives each screen's noise; a round compares against the baseline and explains anything above that noise.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { D, H, openGame, newGame, goTo, backToWalk } from './lib.mjs';

const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const only = opt('--only') ? opt('--only').split(',') : null;

// ---- comparing ----
function encodePng(w, h, rgba) {   // 8-bit RGBA, no filter
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/** {name: {differ, of, ratio}} for the screens in both folders; writes diff-<name>.png into outDir where pixels differ */
export function compare(dirA, dirB, outDir = dirA) {
  const res = {};
  for (const f of fs.readdirSync(dirB).filter((x) => x.endsWith('.png') && !x.startsWith('diff-'))) {
    const name = f.slice(0, -4), a = path.join(dirA, f);
    if (!fs.existsSync(a)) { res[name] = { missing: true }; continue; }
    const A = H.decodePng(fs.readFileSync(a)), B = H.decodePng(fs.readFileSync(path.join(dirB, f)));
    if (A.w !== B.w || A.h !== B.h) { res[name] = { size: `${A.w}x${A.h} vs ${B.w}x${B.h}` }; continue; }
    const out = Buffer.alloc(A.w * A.h * 4); let n = 0;
    for (let i = 0; i < A.w * A.h; i++) {
      const o = i * A.bpp, q = i * B.bpp, same = A.px[o] === B.px[q] && A.px[o + 1] === B.px[q + 1] && A.px[o + 2] === B.px[q + 2];
      if (!same) n++;
      out[i * 4] = same ? A.px[o] >> 2 : 255; out[i * 4 + 1] = same ? A.px[o + 1] >> 2 : 0; out[i * 4 + 2] = same ? A.px[o + 2] >> 2 : 0; out[i * 4 + 3] = 255;
    }
    res[name] = { differ: n, of: A.w * A.h, ratio: +(n / (A.w * A.h)).toFixed(5) };
    if (n) fs.writeFileSync(path.join(outDir, `diff-${name}.png`), encodePng(A.w, A.h, out));
  }
  return res;
}
const printCompare = (r) => { for (const [k, v] of Object.entries(r)) console.log(`  ${k.padEnd(18)} ${v.missing ? 'missing' : v.size ? 'size ' + v.size : v.differ === 0 ? 'identical' : `${v.differ} px differ (${(v.ratio * 100).toFixed(3)}%)`}`); };

if (argv[0] === '--compare-only') { const r = compare(argv[1], argv[2]); printCompare(r); process.exit(0); }

// ---- the screens ----
// each: [name, async (g) => set the screen up]; they run in this order on one game, each leaving the walk on top for the next
const E = '__main.engine';
const open = (fn, arg = '') => (g) => g.ev(`${E}.pages.${fn}(${E}${arg}).catch((e) => console.error(e)); return 1;`);
const settled = (g, ms = 900) => g.waitFor('window.__game.idle', 8000).then(() => D.wait(ms));
const SCREENS = [
  ['title', async () => {}],
  ['walk-brindlemere', async (g) => { await newGame(g); await goTo(g, 'brindlemere#well'); }],
  ['talk-face', async (g) => { await g.ev(`${E}.talk.say(['The well is deep and cold. Nobody has drawn from it since the bell went quiet.'], 'elder-maren', null).catch((e) => console.error(e)); return 1;`); await D.wait(1500); }],
  ['start-menu', async (g) => { await backToWalk(g); await g.press('Enter'); await settled(g); }],
  ['bag', async (g) => { await backToWalk(g); await open('openBag')(g); await settled(g); }],
  ['gear', async (g) => { await backToWalk(g); await open('openGear')(g); await settled(g); }],
  ['sheet', async (g) => { await backToWalk(g); await open('openSheet')(g); await settled(g); }],
  ['journal', async (g) => { await backToWalk(g); await g.ev(`__game.actions.setQuest('the-restless-crypt', 1); return 1;`); await open('openJournal')(g); await settled(g); }],
  ['bookshelf', async (g) => { await backToWalk(g); await open('openBook', `, {shelf: ['book-aldermoor', 'book-wardens-greenway', 'book-hearth']}`)(g); await settled(g, 1500); }],
  ['book-open', async (g) => { await g.press('Space'); await settled(g, 1500); }],
  ['worldmap', async (g) => { await backToWalk(g); await open('openWorldMap')(g); await settled(g, 1500); }],
  ['fight-tray', async (g) => {
    await backToWalk(g);
    await g.ev(`__game.actions.startBattle('giant-rat', {}); return 1;`);
    if (!(await g.waitFor('!!(window.__game.battle && window.__game.battle.arena)', 15000))) throw new Error('no fight (mode ' + (await D.tryEval(g.page, 'window.__game.mode', '?')) + ')');
    await D.wait(3000);   // past the intro bars
    for (let i = 0; i < 10 && (await g.ev(`return !!${E}.arena.view().help;`)); i++) { await g.press('Space'); await D.wait(500); }   // the first fight's (i) help
    // step by hand from here (the hook's arenaStep: the frames no longer step it), A on each try until the tray shows a roll
    for (let i = 0; i < 400; i++) {
      const r = await g.ev(`const r = __game.actions.arenaStep(1, {a: true, dx: 1}); return r.ok ? !!(r.arena.tray) : 'stop:' + r.why;`);
      if (r === true) break; if (typeof r === 'string') throw new Error(r);
    }
    await g.ev(`__game.actions.arenaStep(20, {}); return 1;`); await D.wait(400);
  }],
  ['catacombs-dark', async (g) => {
    await g.ev(`__game.actions.winBattle(); return 1;`);
    for (let i = 0; i < 20 && !(await D.tryEval(g.page, 'window.__game.mode === "walk" && window.__game.idle', false)); i++) { await g.press('Escape'); await D.wait(400); }
    await g.ev(`${E}.walk.encounters(false); ${E}.state.flags.push('left-for-thornwood'); __game.actions.setQuest('the-restless-crypt', 4); return 1;`);
    await goTo(g, 'catacombs#camp', 2500);
  }],
  ['sunken-room', async (g) => { await backToWalk(g); await goTo(g, 'sunken-room#foot', 2500); }],
];

const dir = path.resolve(argv[0] || 'shots');
fs.mkdirSync(dir, { recursive: true });
const g = await openGame();
const done = [], failed = {};
try {
  for (const [name, setup] of SCREENS) {
    try { await setup(g); } catch (e) { failed[name] = e.message; console.log(`  ${name}: set-up failed: ${e.message}`); continue; }
    if (only && !only.includes(name)) continue;
    await D.screenshot(g.page, path.join(dir, name + '.png')); done.push(name);
    console.log(`  ${name}`);
  }
} finally { await g.close(); }
fs.writeFileSync(path.join(dir, 'shots.json'), JSON.stringify({ at: new Date().toISOString(), screens: done, failed, errors: g.errors }, null, 1));
if (g.errors.length) console.log('page errors: ' + [...new Set(g.errors)].join(' | '));
const base = opt('--compare');
if (base) { console.log(`compared with ${base}:`); const r = compare(dir, path.resolve(base)); printCompare(r); fs.writeFileSync(path.join(dir, 'compare.json'), JSON.stringify(r, null, 1)); }
process.exit(Object.keys(failed).length ? 1 : 0);
