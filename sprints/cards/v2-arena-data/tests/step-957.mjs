// step 957 (test/data-check.mjs: the arena's pictures): node plans/v2-arena-data/tests/step-957.mjs   (in the build folder; exit 0 = pass)
// Design action-battle, "Data": the data check lists the foes with no frames (their still portrait bobs) and the backdrops with no
// arena picture (they use arenas.default), and fails a frame number outside its sheet (the sheet's frames come from the PNG's
// size), a missing arena picture, and start spots so close that the hero could reach a foe still entering (rule 11). A game
// without the arena's fields is checked as before.
import path from 'node:path'; import fs from 'node:fs'; import os from 'node:os'; import zlib from 'node:zlib'; import { execFileSync } from 'node:child_process';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-957: ${msg}`); } };
const dog = setTimeout(() => { console.log('FAIL step-957: the test froze (no answer in 120 s)'); process.exit(1); }, 120000);
const SAMPLE = path.resolve(process.cwd(), 'test/sample-game'), CHECK = path.resolve(process.cwd(), 'test/data-check.mjs');
// a real PNG of w x h (transparent), so the check reads its size from the file
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
const png = (w, h) => { const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]); };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'step957-'));
// a copy of the sample game, edited by fn(game, battle, backdrops, dir); the check's lines and its exit code
const run = (label, fn) => {
  const dir = path.join(tmp, label.replace(/[^a-z0-9]+/gi, '-')); fs.cpSync(SAMPLE, dir, { recursive: true });
  const rd = (p) => JSON.parse(fs.readFileSync(path.join(dir, p), 'utf8')), wr = (p, o) => fs.writeFileSync(path.join(dir, p), JSON.stringify(o, null, 1));
  const g = rd('data/game.json'), b = rd(g.files.battle), d = rd(g.files.backdrops);
  if (fn) { fn(g, b, d, dir); wr('data/game.json', g); wr(g.files.battle, b); wr(g.files.backdrops, d); }
  let out = '', code = 0;
  try { out = execFileSync(process.execPath, [CHECK, '--content', dir], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (x) { out = (x.stdout || '') + (x.stderr || ''); code = x.status; }
  return { out, code, lines: out.split('\n'), fails: out.split('\n').filter((l) => l.startsWith('FAIL ')), gaps: out.split('\n').filter((l) => l.startsWith('  gap: ')) };
};
const pic = (dir, p, w, h) => { fs.mkdirSync(path.dirname(path.join(dir, p)), { recursive: true }); fs.writeFileSync(path.join(dir, p), png(w, h)); };
// good arena data: the rat (the sample game's one encounter foe, on the "town" backdrop) with a 2-frame sheet; the spots 200 px apart,
// more than 2 x 34 + 90 x 0.8 = 140
const good = (g, b, d, dir) => {
  g.battle = 'arena';
  b.arena = { round: 1.3, room: { w: 320, h: 200, wall: 16, hero: [60, 100], foe: [260, 100] }, hero: { speed: 90, reach: 34, swing: 0.25 } };
  b.moves = { default: { speed: 40, reach: 26, enter: 0.8, tell: 0.5, recover: 0.6, bold: 4 },
    rat: { speed: 70, frames: { sheet: 'assets/foes/rat-sheet.png', size: [32, 32], walk: [0, 1], tell: [1], hurt: [0] } } };
  d.arenas = { default: { picture: 'assets/arenas/default.png' }, bosses: {} };
  pic(dir, 'assets/foes/rat-sheet.png', 64, 32); pic(dir, 'assets/arenas/default.png', 320, 200); };
try {
  // 1. no arena fields: as before, nothing about the arena
  let r = run('as before', null);
  must(r.code === 0 && /data-check: all good/.test(r.out), `the sample game as it is passes (exit ${r.code}; ${r.fails.slice(0, 2).join(' | ')})`);
  must(!/arena/i.test(r.out), `without the arena's fields the check says nothing about the arena (got ${JSON.stringify(r.lines.filter((l) => /arena/i.test(l)).slice(0, 2))})`);
  // 2. good data: passes; lists the town backdrop (no arena picture); the rat has frames, so it is not listed
  r = run('good', good);
  must(r.code === 0 && /data-check: all good/.test(r.out), `good arena data passes (exit ${r.code}; ${r.fails.slice(0, 3).join(' | ')})`);
  must(r.gaps.some((l) => /backdrop "town"/.test(l) && /arenas\.default/.test(l)), `a gap line lists the backdrop "town" as using arenas.default (gaps: ${JSON.stringify(r.gaps.filter((l) => /arena|frames/.test(l)))})`);
  must(!r.gaps.some((l) => /foe "rat"/.test(l)), 'the rat has frames: it is not listed as a foe with no frames');
  must(/arena checked: /.test(r.out), 'the check prints "arena checked: ..."');
  // 3. a foe with no frames is listed, not failed; a backdrop with its arena picture is not listed
  r = run('no frames', (g, b, d, dir) => { good(g, b, d, dir); delete b.moves.rat.frames; d.arenas.town = { picture: 'assets/arenas/town.png' }; pic(dir, 'assets/arenas/town.png', 320, 200); });
  must(r.code === 0, `a foe with no frames does not fail the check (exit ${r.code}; ${r.fails.slice(0, 2).join(' | ')})`);
  must(r.gaps.some((l) => /foe "rat"/.test(l) && /frames/.test(l)), `a gap line lists the foe "rat" as having no frames (gaps: ${JSON.stringify(r.gaps.filter((l) => /arena|frames/.test(l)))})`);
  must(!r.gaps.some((l) => /backdrop "town"/.test(l)), 'the town backdrop has its arena picture: it is not listed');
  // 4. failures
  const fails = (label, fn, re, what) => { const x = run(label, fn); must(x.code !== 0 && x.fails.some((l) => re.test(l)), `${what} fails the check (exit ${x.code}; ${JSON.stringify(x.fails.slice(0, 3))})`); };
  fails('frame outside', (g, b, d, dir) => { good(g, b, d, dir); b.moves.rat.frames.hurt = [2]; }, /moves\.rat\.frames\.hurt/, 'hurt frame 2 on a 64 x 32 sheet of 32 x 32 frames (2 frames)');
  fails('frame outside tall', (g, b, d, dir) => { good(g, b, d, dir); b.moves.rat.frames.size = [16, 16]; b.moves.rat.frames.walk = [0, 8]; }, /moves\.rat\.frames\.walk/, 'walk frame 8 on a 64 x 32 sheet of 16 x 16 frames (8 frames)');
  fails('not whole frames', (g, b, d, dir) => { good(g, b, d, dir); b.moves.rat.frames.size = [24, 32]; }, /moves\.rat\.frames/, 'a 64 x 32 sheet that is not whole 24 x 32 frames');
  fails('no sheet', (g, b, d, dir) => { good(g, b, d, dir); b.moves.rat.frames.sheet = 'assets/foes/none.png'; }, /assets\/foes\/none\.png/, 'a missing frame sheet');
  fails('no arena picture', (g, b, d, dir) => { good(g, b, d, dir); d.arenas.default.picture = 'assets/arenas/none.png'; }, /arenas\.default\.picture/, 'a missing arenas.default picture');
  fails('no boss picture', (g, b, d, dir) => { good(g, b, d, dir); d.arenas.bosses.rat = { picture: 'assets/arenas/boss-none.png' }; }, /arenas\.bosses\.rat\.picture/, 'a missing boss arena picture');
  // rule 11: 120 px apart is more than twice the longest reach (68, so core/content.js loads it) but not more than 68 + 90 x 0.8 = 140
  fails('too close', (g, b, d, dir) => { good(g, b, d, dir); b.arena.room.foe = [180, 100]; }, /arena\.room/, 'start spots 120 px apart (rule 11 needs more than 140)');
  fails('too close enter', (g, b, d, dir) => { good(g, b, d, dir); b.moves.rat.enter = 1.5; }, /arena\.room/, 'start spots 200 px apart with a rat entering for 1.5 s (rule 11 needs more than 68 + 90 x 1.5 = 203)');
} catch (x) { failed++; console.log(`FAIL step-957: ${x && x.stack || x}`); }
fs.rmSync(tmp, { recursive: true, force: true }); clearTimeout(dog);
console.log(failed ? 'FAIL step-957' : 'PASS step-957'); process.exit(failed ? 1 : 0);
