// lift.mjs - the `lift` part (design docs/designs/engine-rework/design.md, "Guards" and "Tests during the rework"). Loaded only by
// `node tests/run.mjs --v2`. Its ids:
//
//   lift.boundary         no game's name in the engine: CinderKing's words and the sample game's, as whole words, in the engine's
//                         files with their comments blanked (strings, names and regular expressions are searched). It first checks
//                         itself on planted text. Waits while tools/build.mjs does not exist (due from Phase 1.2).
//   lift.saves.<name>     a kept save (tests/saves/, made by `--save-at` on the frozen code) read back in Node by core/store.js
//                         readSave: nothing dropped, and the state equal to the file's but for the time stamp
//   lift.saves.load       each kept save loaded in the browser through the hook: the map and the hero's cell are the file's
//   lift.sample.data      the data checker passes on the sample game, and fails, naming the row, on a copy with one row broken
//   lift.sample.compile   the sample game compiled from its sources (tools/story/tests/sample-game) is its committed packs
//                         (engine/test/sample-game/data/story/S.json and S2.json), byte for byte
//   lift.sample.play      the sample game built into a temporary folder and played by keys in its own browser session, seven steps,
//                         with its chapter 2 listed (it must not leak into chapter 1). Waits while tools/build.mjs does not exist.
//   lift.sample.chapter2  the sample game's chapter 2 (design docs/designs/sample-chapter-2/DESIGN.md): chapter 1 played by keys (the
//                         same helper), the stair shut until then, then across the boundary for real: the flag, the shore's thought (once) and
//                         the quest on, the flask, the lamp room, the locker's loot and opened picture, Wren's kept facing, the quest
//                         done, save and Continue, no schema warning. Waits while tools/build.mjs does not exist.
//   lift.boundary.compiler  the same check on the story compiler (tools/story/*.py; design compiler-any-game, G7): a # comment and a
//                         docstring are blanked, every other string is searched. And on the schema file, engine/core/schema.json
//   lift.compiler.gate    the byte gate (design docs/designs/compiler-any-game/design.md, G5): the Prologue compiled into a scratch
//                         folder is the committed pack and items file, byte for byte (tools/story/tests/test_gate.py), with no old
//                         build of the game on the machine
//   lift.compiler.unit    the story compiler's unit tests (`python3 -m unittest` in tools/story/tests)
//   lift.chapters.saves   chapters hand over (design compiler-any-game, G11): with the stub Chapter 1 compiled and listed in a scratch
//                         tree (tools/story/tests/stub.py), the two packs load through the engine's loader and the eight kept saves
//                         read with nothing dropped
//   lift.chapters.play    the Prologue play-through (tests/play.mjs) in its own session, with the tree's data/game.json and
//                         data/story/C1.json served over the game folder's own: the later chapter does not leak into the Prologue
//   lift.chapters.data    the data checker passes on the tree, and names the row for each of four breaks of a pack's `begins`
//   lift.schema.engine    the schema file and the engine agree (design docs/designs/schema-check/DESIGN.md, D10): every command is a
//                         handler of systems/handlers.js buildHandlers or the runner's own, every handler a command; each trigger kind, map object
//                         kind, page and condition form the file lists is one the engine takes (probes). Node only.
//   lift.schema.clean     the schema check at load (same design, D3): CinderKing (served over the engine) and the sample game (built)
//                         boot with window.__game.warnings empty and no schema line on the console; a faulty pack served over
//                         CinderKing's is reported ('warn') or stops the load ('error'), naming its file and path.
//                         Both wait while the engine has no core/schema-check.js (card V2SC).
//   lift.wander           a wandering person (design docs/designs/behaviour-pieces/DESIGN.md D6, D7, D10; card V2PE): a scratch copy
//                         of the sample game with a zone "nook" in the hall, `walk: {wander: nook}` on the keeper's place and cast.json
//                         `wander`, built and played by keys: she moves within the zone; A on her talks; after the talk she is not sent
//                         home; leaving the hall and coming back puts her on her spot. Waits while the engine has no systems/people.js.
//
// The allow-list of the boundary check, tests/boundary-allow.txt: one line each, `word, file, reason` (file from the repository root);
// empty lines and lines starting with # are skipped. A line that matches nothing fails the check.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { KEPT, playPrologue } from './play.mjs';
import { Session, sleep } from './lib/harness.mjs';
import { loadV2, resolve } from './lib/v2data.mjs';
import { pos, idle, walkTo, faceTo, readTalk, squash } from './lib/v2play.mjs';

/** the kept saves' test names: P-1-start.json -> lift.saves.P-1-start */
const savesName = (file) => file.replace(/\.json$/, '');
// a word of these kinds counts only when it is this long or longer (short ids such as a five-letter map id are left out)
const LONG_WORD = 6;
// the old bundle name, looked for with every game's words
const OLD_BUNDLE = 'CinderKing';
const TRIES = 4;            // fights or Takes tried before a step of the sample play gives up
const ZONE_WALKS = 120;     // walks across the zone before no fight counts as a failure (as story.play.P does)

/** a source file with only its comments blanked (lengths and lines kept): one pass finds comments and strings together, so that
 *  `//` inside a string is not taken for a comment (the pattern of engine/test/data-check.mjs, with template strings added) */
export function blankComments(src, kind = 'js') {
  if (kind === 'json') return src;
  if (kind === 'py') return blankPython(src);
  if (kind === 'html') return src.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, ' '));
  return src.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g,
    (c) => (c[0] === '/' ? c.replace(/[^\n]/g, ' ') : c));
}
/** Python: a `#` to the end of the line is blanked, and so is a docstring (a string that is the first statement of a module, a class
 *  or a function). Both are found in the same single pass that finds strings, so a `#` inside a string is not taken for a comment.
 *  Every other string is searched. */
function blankPython(src) {
  const blank = (c) => c.replace(/[^\n]/g, ' ');
  const re = /#[^\n]*|[rRbBfFuU]{0,2}(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')/g;
  let out = '', last = 0;
  for (const m of src.matchAll(re)) {
    out += src.slice(last, m.index); last = m.index + m[0].length;
    if (m[0][0] === '#') { out += blank(m[0]); continue; }
    // a docstring: alone at the start of its line, and before it only the module's start, or the header of a def or a class
    const lineStart = out.lastIndexOf('\n') + 1, alone = !out.slice(lineStart).trim();
    const lines = out.slice(0, lineStart).split('\n').filter((l) => l.trim());
    let doc = false;
    if (alone && !lines.length) doc = true;
    else if (alone && /:\s*$/.test(lines[lines.length - 1])) {
      // walk back to the line that opens the header: every line after it must be inside its brackets
      for (let i = lines.length - 1; i >= 0 && i >= lines.length - 12; i--) {
        if (/^\s*(async\s+def|def|class)\b/.test(lines[i])) { const head = lines.slice(i).join('\n');
          const depth = (t) => (t.match(/[([{]/g) || []).length - (t.match(/[)\]}]/g) || []).length;
          doc = depth(head) === 0 && lines.slice(i, -1).every((_, k) => depth(lines.slice(i, i + k + 1).join('\n')) > 0); break; }
      }
    }
    out += doc ? blank(m[0]) : m[0];
  }
  return out + src.slice(last);
}
const kindOf = (file) => (file.endsWith('.html') ? 'html' : file.endsWith('.json') ? 'json' : file.endsWith('.py') ? 'py' : 'js');
const reEscape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** the whole word, in any case; the spaces of a title match any run of spaces */
const wordRe = (w) => new RegExp('\\b' + reEscape(w).replace(/ +/g, '\\s+') + '\\b', 'gi');

/** the words of a game folder that must not be in the engine */
export function gameWords(dir) {
  const j = (rel) => JSON.parse(fs.readFileSync(path.join(dir, rel), 'utf8'));
  const g = j('data/game.json'), F = g.files || {}, cast = j(F.cast), words = new Set([OLD_BUNDLE]);
  for (const w of [cast.hero.id, cast.hero.name, g.start && g.start.hero && g.start.hero.name, g.title, g.save_key, ...Object.keys(cast.people || {})])
    if (w) words.add(w);
  const long = [...(g.maps || [])];
  for (const p of g.packs || []) long.push(...Object.keys(j(p.file).quests || {}));
  long.push(...Object.keys(j(F.shops)).filter((k) => k !== 'shops'));
  long.push(...(j(F.items).list || []).map((x) => x.id));
  for (const w of long) if (w.length >= LONG_WORD) words.add(w);
  return [...words];
}

/** every match of the words in the texts: [{ word, file, line }] */
export function findWords(files, words) {
  const out = [];
  for (const [file, src] of Object.entries(files)) {
    const text = blankComments(src, kindOf(file));
    for (const w of words) for (const m of text.matchAll(wordRe(w))) out.push({ word: w, file, line: text.slice(0, m.index).split('\n').length });
  }
  return out;
}

/** the allow-list's lines, and which matches they leave; a line that matches nothing is stale */
export function applyAllow(hits, lines) {
  const allow = lines.map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => { const [word, file, ...why] = l.split(',').map((x) => x.trim()); return { word, file, why: why.join(', '), used: false }; });
  const left = hits.filter((h) => { const a = allow.find((x) => x.word.toLowerCase() === h.word.toLowerCase() && x.file === h.file); if (a) a.used = true; return !a; });
  return { left, stale: allow.filter((a) => !a.used), bad: allow.filter((a) => !a.word || !a.file || !a.why) };
}

/** the engine's files the boundary check reads (design "The boundary check", "Files read"), from the repository root */
function engineFiles(root) {
  const E = path.join(root, 'engine'), out = {};
  const add = (abs) => { if (fs.existsSync(abs)) out[path.relative(root, abs)] = fs.readFileSync(abs, 'utf8'); };
  const jsIn = (dir, deep) => { if (!fs.existsSync(dir)) return; for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, f.name); if (f.isDirectory()) { if (deep) jsIn(abs, deep); } else if (f.name.endsWith('.js')) add(abs); } };
  jsIn(E, false); for (const d of ['core', 'systems', 'pages', 'gfx']) jsIn(path.join(E, d), true);
  for (const f of ['index.html', 'index-bundle.html', 'package.json', 'test/data-check.mjs']) add(path.join(E, f));
  for (const f of fs.readdirSync(path.join(root, 'tests', 'lib'))) if (f.endsWith('.mjs')) add(path.join(root, 'tests', 'lib', f));
  add(path.join(root, 'tools', 'build.mjs'));
  add(path.join(root, 'engine', 'build.mjs'));
  return out;
}

/** the story compiler's files the boundary check reads (design compiler-any-game, "The boundary check on the compiler"): tools/story/*.py,
 *  not its tests and not its outputs; and engine/core/schema.json */
export function compilerFiles(root) {
  const dir = path.join(root, 'tools', 'story'), out = {};
  for (const f of fs.readdirSync(dir).sort()) if (f.endsWith('.py')) out[path.join('tools', 'story', f)] = fs.readFileSync(path.join(dir, f), 'utf8');
  // and the engine's schema file, which the compiler reads: what the engine understands names no game either
  const schema = path.join('engine', 'core', 'schema.json');
  if (fs.existsSync(path.join(root, schema))) out[schema] = fs.readFileSync(path.join(root, schema), 'utf8');
  return out;
}

/** the boundary check's own cases (design, "Named test cases"), on planted text */
function selfCheck() {
  const words = ['rowan', 'Rowan', 'chapel'];   // a hero's id and name, and a six-letter map id
  const say = (src, file = 'x.js') => findWords({ [file]: src }, words).map((h) => h.word);
  const must = (c, m) => { if (!c) throw new Error('the boundary check checking itself: ' + m); };
  must(say("const a = 'rowan';").length, "a planted 'rowan' string is not reported");
  must(say('let rowan = 1;').length, 'a variable named rowan is not reported');
  must(say('const r = /^Rowan\\b/;').length, 'the regular expression /^Rowan\\b/ is not reported');
  must(!say('const a = 1; // rowan walks').length, 'rowan in a // comment is reported');
  must(!say('/* rowan\n walks */ const a = 1;').length, 'rowan in a /* */ comment is reported');
  must(!say('<!-- rowan --><p>x</p>', 'x.html').length, 'rowan in an HTML comment is reported');
  must(say("const u = 'http://x/rowan';").length, "a // inside a string was taken for a comment");
  must(!findWords({ 'x.js': "const m = 'crypt';" }, gameWordsFrom({ maps: ['crypt'] })).length, 'a five-letter map id is reported');
  // Python (the story compiler's files): a # comment and a docstring are blanked; every other string is searched
  must(say('x = "rowan"\n', 'x.py').length, "a planted \"rowan\" string in a Python file is not reported");
  must(!say('x = 1  # rowan walks\n', 'x.py').length, 'rowan in a # comment is reported');
  must(!say('"""The module: rowan."""\nimport os\n', 'x.py').length, 'rowan in a module docstring is reported');
  must(!say('def f(a,\n      b):\n    """Rowan\n    walks."""\n    return 1\n', 'x.py').length, 'rowan in a function docstring is reported');
  must(!say('class A:\n    \'\'\'rowan\'\'\'\n', 'x.py').length, 'rowan in a class docstring is reported');
  must(say('x = "# rowan"\n', 'x.py').length, 'a # inside a Python string was taken for a comment');
  must(say('def f():\n    x = 1\n    """rowan"""\n', 'x.py').length, 'a string that is not the first statement was taken for a docstring');
  must(say('if a:\n    "rowan"\n', 'x.py').length, 'a string after an if was taken for a docstring');
  must(say('def f():\n    """doc"""\n    return "chapel-candles-"\n', 'x.py').length, 'a game word at a - inside a Python string is not reported');
  const hits = findWords({ 'a.js': "const a = 'rowan';" }, ['rowan']);
  must(!applyAllow(hits, ['rowan, a.js, planted for the check']).left.length, 'a word on the allow-list for that file is reported');
  must(applyAllow([], ['rowan, a.js, planted for the check']).stale.length, 'an allow-list line that matches nothing is not reported as stale');
}
/** the long-word rule alone, for the self-check */
const gameWordsFrom = ({ maps }) => maps.filter((w) => w.length >= LONG_WORD);

// ---- the kept saves ----------------------------------------------------------------------------------------------------------
const canon = (x) => (Array.isArray(x) ? x.map(canon) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, canon(x[k])])) : x);
const withoutStamp = (s) => { const o = { ...s }; delete o.saved; return JSON.stringify(canon(o)); };
// the engine's code from the engine folder (a built folder holds only the bundle), the game's data from `dir`
const ENGINE_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'engine');
// (engineDir: a folder with core/, else the engine folder; contentDir: the folder with data/, the same one unless given)
async function engineOf(engineDir, contentDir = engineDir) {
  const imp = (rel) => import(pathToFileURL(path.join(fs.existsSync(path.join(engineDir, 'core', 'store.js')) ? engineDir : ENGINE_DIR, rel)).href);
  const [{ loadContent }, store] = await Promise.all([imp('core/content.js'), imp('core/store.js')]);
  const content = await loadContent(async (p) => JSON.parse(fs.readFileSync(path.join(contentDir, p), 'utf8')));
  return { content, readSave: store.readSave };
}
/** a store that holds one text under the game's own save name */
const storeWith = (key, text) => ({ getItem: (k) => (k === key ? text : null), setItem() {} });

// ---- the sample game played by keys (lift.sample.play; lift.sample.chapter2, design sample-chapter-2) -----------------------------
// the thing that opens the loot screen
const opensLoot = (th) => (th.says || []).some((e) => (e.do || []).some((c) => c.open === 'loot'));
/** What both sample play-throughs use, read from the built game's data D (its first pack, D.pack, is chapter 1's): the keeper, the
 *  errand, the chest and the parcel, the hook's readings, and the key presses that go through a door, fight out and take from a loot
 *  screen. A door is picked by where it leads (`to`), not by its place in the map: the hall has two since chapter 2. */
function sampleKit(t, D) {
  const need = (c, m) => { if (!c) throw new Error(m); };
  const errand = Object.keys(D.pack.quests)[0], keeper = Object.keys(D.cast.people)[0];
  const hall = D.game.start.at.split('#')[0], yard = D.pack.encounters[0].map;
  const place = (who) => { const p = D.pack.places.find((x) => x.who === who); return p && resolve(D, p.at); };
  // the chest is the thing that opens the loot screen; the parcel is the errand's fetch thing (the compiled pack, phase 7 of compiler-any-game)
  const chest = D.pack.things.find(opensLoot), parcel = D.pack.things.find((th) => !opensLoot(th) && (th.says || []).some((e) => (e.do || []).some((c) => c.quest === errand)));
  const quest = (id = errand) => t.ev(`(window.__game.quests || {})[${JSON.stringify(id)}] || null`);
  const xp = () => t.ev('(window.__game.party || [{}])[0].xp');
  const bag = () => t.ev('(window.__game.inventory || []).map((r) => r.id || (r.item && r.item.id))');
  const throughDoor = async (toMap) => { const p = await pos(t), d = D.maps[p.map].doors.find((q) => q.to && q.to.split('#')[0] === toMap);
    need(d, `no door of ${p.map} leads to ${toMap}`); const r = await walkTo(t, D, d.out.x, d.out.y); need(r.ok, r.why);
    const dir = d.y > d.out.y ? 'down' : d.y < d.out.y ? 'up' : d.x > d.out.x ? 'right' : 'left'; await t.arrow(dir, 60);
    await t.ev(`T.until(() => window.__game.player.map !== ${JSON.stringify(p.map)} && window.__game.idle, 5000)`); await idle(t, 4000); };
  const fightOut = async () => { for (let i = 0; i < 300 && (await t.ev('window.__game.mode === "battle"')); i++) await t.A(150);
    for (let i = 0; i < 8 && (await t.ev('!!window.__game.dialogueOpen')); i++) await t.A(150); await idle(t, 4000); };
  /** A on a container: its look is read, the loot screen opens, the first item is taken (A, the cursor to Take, A), B leaves */
  const loot = async (th) => { const at = resolve(D, th.at); const f = await faceTo(t, D, at.x, at.y); need(f.ok, f.why); await t.A(120);
    for (let i = 0; i < TRIES * 2 && !(await t.ev('window.__game.mode === "page:loot"')); i++) { if (await t.ev('!!window.__game.dialogueOpen')) await t.A(150); else await sleep(150); }
    need(await t.ev('window.__game.mode === "page:loot"'), `the loot screen did not open (mode ${await t.ev('window.__game.mode')})`);
    const item = th.says[0].do.find((c) => c.open === 'loot').with.items[0];
    // A on the item opens its choices, Look first: the cursor down to Take, then A
    for (let i = 0; i < TRIES && !(await bag()).includes(item); i++) { await t.A(250); await t.cursorTo('/^\\s*take\\b/i', { max: 4 }); await t.A(250); }
    need((await bag()).includes(item), `the bag does not hold ${item}`); for (let i = 0; i < TRIES && (await t.ev('window.__game.mode === "page:loot"')); i++) await t.B(150); await idle(t, 3000);
    return item; };
  return { need, errand, keeper, hall, yard, place, chest, parcel, quest, xp, bag, throughDoor, fightOut, loot };
}

/** Chapter 1 of the sample game by keys, steps 1-6 of "The sample play-through": boot and New game; A on the keeper; through the door;
 *  a fight in the zone, won; the chest's loot and the parcel; back through the door and A on the keeper, the errand done.
 *  step(n, what, fn) runs and names each step; after[n], when given, runs right after step n inside it (lift.sample.chapter2's
 *  checks at the boundary). */
async function playSampleChapter1(t, D, k, step, after = {}) {
  const { need, errand, keeper, place, quest, xp, throughDoor, fightOut, chest, parcel } = k;
  const heroId = D.cast.hero.id, heroName = D.game.start.hero.name;
  const then = async (n) => { if (after[n]) await after[n](); };
  await step(1, 'boot; New game', async () => {
    need(await t.ev('T.onTitle()'), 'no title page'); await t.START(400); need(!(await t.ev('T.onTitle()')), 'START on New game did not leave the title');
    await readTalk(t, { max: 8 }); need(await t.ev('T.until(() => !!window.__game.player && window.__game.idle, 6000)'), 'the game never became idle');
    need((await t.ev('window.__game.party[0].name')) === heroName, `the hook's party[0].name is not ${heroName}`);
    need(await t.ev(`window.__game.drawn().some((x) => x.id && x.id.startsWith(${JSON.stringify('sheet:' + heroId + '-')}))`), `no sheet of ${heroId} is drawn`); await then(1); });
  await step(2, `A on ${keeper}`, async () => { const at = place(keeper); const f = await faceTo(t, D, at.x, at.y); need(f.ok, f.why); await t.A(120);
    const pages = await readTalk(t); need(pages.length, 'no talk played'); const q = await quest(); need(q && !q.done && q.stage >= 1, `${errand} is ${JSON.stringify(q)}, not on`); await then(2); });
  await step(3, 'through the door', async () => { await throughDoor(k.yard); need((await pos(t)).map === k.yard, `the map is ${(await pos(t)).map}`); await then(3); });
  await step(4, 'a fight in the zone, won', async () => { const enc = D.pack.encounters[0], z = D.maps[enc.map].zones.filter((q) => q.name === enc.zone).flatMap((q) => q.cells);
    const xp0 = await xp(); let won = false;
    for (let tries = 0; tries < TRIES && !won; tries++) { if ((await pos(t)).map !== enc.map) await throughDoor(enc.map); let fought = false;
      for (let i = 0; i < ZONE_WALKS && !fought; i++) { const c = z[(i * 7) % z.length]; await walkTo(t, D, c[0], c[1]); fought = await t.ev('window.__game.mode === "battle"'); }
      need(fought, `no fight started in ${ZONE_WALKS} walks across the zone`); await fightOut(); won = (await xp()) > xp0; }
    need(won, `XP is still ${xp0} after ${TRIES} fights`); await then(4); });
  await step(5, 'A on the chest; the loot screen; take the item; A on the parcel', async () => { await k.loot(chest);
    // the parcel is a thing on its own spot, picked up with A: the errand moves on
    need(parcel, 'the pack has no fetch thing of the errand'); const q0 = await quest();
    const pa = resolve(D, parcel.at); const fp = await faceTo(t, D, pa.x, pa.y); need(fp.ok, fp.why); await t.A(120);
    const pages = await readTalk(t); need(pages.length, 'A on the parcel said nothing'); await idle(t, 3000);
    const q1 = await quest(); need(q1 && !q1.done && q1.stage === q0.stage + 1, `after the parcel ${errand} is ${JSON.stringify(q1)}, was ${JSON.stringify(q0)}`); await then(5); });
  await step(6, `back through the door; A on ${keeper}`, async () => { await throughDoor(k.hall); const at = place(keeper); const f = await faceTo(t, D, at.x, at.y); need(f.ok, f.why); await t.A(120);
    await readTalk(t); const q = await quest(); need(q && q.done, `${errand} is ${JSON.stringify(q)}, not done`); await then(6); });
}

export default function (suite, ctx) {
  const ROOT = path.resolve(ctx.here, '..'), SAVES = path.join(ctx.here, 'saves'), ALLOW = path.join(ctx.here, 'boundary-allow.txt');
  const SAMPLE = path.join(ROOT, 'engine', 'test', 'sample-game'), CHECKER = path.join(ROOT, 'engine', 'test', 'data-check.mjs');
  const BUILD = path.join(ROOT, 'tools', 'build.mjs');
  const PYTESTS = path.join(ROOT, 'tools', 'story', 'tests');
  /** `python3 -m unittest [module]` in the compiler's tests folder: { ok, last, tail } (unittest writes its result to stderr) */
  const unittest = (...mod) => { const r = spawnSync('python3', ['-m', 'unittest', ...mod], { cwd: PYTESTS, encoding: 'utf8', timeout: 280000 });
    const lines = ((r.stderr || '') + (r.stdout || '')).trim().split('\n');
    return { ok: r.status === 0, last: lines[lines.length - 1] || '', ran: lines.find((l) => /^Ran \d+ test/.test(l)) || '', tail: lines.filter((l) => /^(FAIL|ERROR):|Error\b/.test(l)).slice(0, 4).join(' | ') }; };

  suite.test('lift.boundary', 'no game name in the engine: CinderKing\'s and the sample game\'s words, outside comments (design "The boundary check")', async () => {
    selfCheck();
    const files = engineFiles(ROOT);
    const hits = [ctx.content, SAMPLE].flatMap((g) => findWords(files, gameWords(g)));
    const seen = new Set(), uniq = hits.filter((h) => { const k = `${h.word}|${h.file}|${h.line}`.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
    const { left, stale, bad } = applyAllow(uniq, fs.existsSync(ALLOW) ? fs.readFileSync(ALLOW, 'utf8').split('\n') : []);
    const list = (xs) => xs.slice(0, 12).map((h) => `${h.word} at ${h.file}:${h.line}`).join('; ') + (xs.length > 12 ? `; and ${xs.length - 12} more` : '');
    if (!fs.existsSync(BUILD)) suite.wait(`until Phase 1.2 (tools/build.mjs does not exist); the check checks itself: good; today it finds ${left.length} game word(s) in ${Object.keys(files).length} files${left.length ? ': ' + list(left) : ''}`);
    if (bad.length) throw new Error(`tests/boundary-allow.txt: a line needs word, file and reason: ${bad.map((a) => a.word || '(empty)').join(', ')}`);
    if (stale.length) throw new Error(`tests/boundary-allow.txt: a line matches nothing: ${stale.map((a) => `${a.word}, ${a.file}`).join('; ')}`);
    if (left.length) throw new Error(`${left.length} game word(s) in the engine: ${list(left)}`);
    return `${Object.keys(files).length} files, no game word`;
  }, { browser: false });

  suite.test('lift.boundary.compiler', 'no game name in the story compiler: CinderKing\'s and the sample game\'s words in tools/story/*.py, outside # comments and docstrings (design compiler-any-game, G7)', async () => {
    selfCheck();
    const files = compilerFiles(ROOT), words = [ctx.content, SAMPLE].flatMap((g) => gameWords(g));
    const hits = findWords(files, words);
    const seen = new Set(), uniq = hits.filter((h) => { const k = `${h.word}|${h.file}|${h.line}`.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
    // the allow-list is the engine check's file too: only its lines for the compiler's files count here
    const mine = (fs.existsSync(ALLOW) ? fs.readFileSync(ALLOW, 'utf8').split('\n') : []).filter((l) => l.split(',')[1] && l.split(',')[1].trim() in files);
    const { left, stale, bad } = applyAllow(uniq, mine);
    const list = (xs) => xs.slice(0, 14).map((h) => `${h.word} at ${h.file}:${h.line}`).join('; ') + (xs.length > 14 ? `; and ${xs.length - 14} more` : '');
    if (bad.length) throw new Error(`tests/boundary-allow.txt: a line needs word, file and reason: ${bad.map((a) => a.word || '(empty)').join(', ')}`);
    if (stale.length) throw new Error(`tests/boundary-allow.txt: a line matches nothing: ${stale.map((a) => `${a.word}, ${a.file}`).join('; ')}`);
    if (left.length) throw new Error(`${left.length} game word(s) in the story compiler: ${list(left)}`);
    // a planted name in a scratch copy of the emitter is reported; in a comment or a docstring it is not
    const E = path.join('tools', 'story', 'emit_engine.py'), src = files[E];
    const planted = (text) => findWords({ [E]: src + text }, words).length;
    if (!planted('\nPLANTED = "rowan"\n')) throw new Error('a planted "rowan" string in a copy of emit_engine.py is not reported');
    if (planted('\n# rowan\n') || planted('\ndef planted():\n    """rowan"""\n')) throw new Error('rowan in a # comment or a docstring of a copy of emit_engine.py is reported');
    if (!planted('\nPLANTED = "# rowan"\n')) throw new Error('"# rowan" inside a string of a copy of emit_engine.py is not reported');
    return `${Object.keys(files).length} files, ${words.length} words of two games, no game word, no allow-list line`;
  }, { browser: false });

  for (const [, file] of KEPT) suite.test(`lift.saves.${savesName(file)}`, `kept save ${file}: readSave drops nothing and gives the file's state (design "Kept saves")`, async () => {
    const f = path.join(SAVES, file);
    if (!fs.existsSync(f)) throw new Error(`tests/saves/${file} is missing (made by \`node tests/run.mjs --v2 --only story.play.P --save-at tests/saves\` on the frozen code)`);
    const text = fs.readFileSync(f, 'utf8'), { content, readSave } = await engineOf(ctx.dir, ctx.content);
    const r = readSave(storeWith(content.game.save_key, text), content);
    if (!r) throw new Error(`readSave gave null for ${file}: the save does not read`);
    if (r.dropped.length) throw new Error(`readSave dropped ${r.dropped.join(', ')} from ${file}`);
    if (withoutStamp(r.state) !== withoutStamp(JSON.parse(text))) throw new Error(`the state readSave gives for ${file} is not the file's (time stamp left out)`);
    // and a copy of save 3 with an unknown item: that item is dropped (design, "Named test cases")
    if (file === 'P-3-chest.json') {
      const odd = 'no-such-item-for-the-check', copy = JSON.parse(text); copy.bag[odd] = 1;
      const r2 = readSave(storeWith(content.game.save_key, JSON.stringify(copy)), content);
      if (!r2 || !r2.dropped.includes(`item:${odd}`)) throw new Error(`a copy of ${file} with the unknown item "${odd}" did not drop it (dropped: ${JSON.stringify(r2 && r2.dropped)})`);
    }
    return `nothing dropped`;
  }, { browser: false });

  suite.test('lift.saves.load', 'each kept save loads through the hook: the map and the hero\'s cell are the file\'s (design "Kept saves")', async (t) => {
    const key = ctx.data.game && ctx.data.game.save_key;
    if (!key) throw new Error('data/game.json has no save_key');
    await t.play();
    const done = [];
    for (const [, file] of KEPT) {
      const f = path.join(SAVES, file); if (!fs.existsSync(f)) throw new Error(`tests/saves/${file} is missing`);
      const text = fs.readFileSync(f, 'utf8'), at = JSON.parse(text).at;
      await t.ev(`localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(text)})`);
      t.must(await t.ev('window.__game.actions.load()'), `the hook did not load ${file}`);
      await t.ev('T.idle(3000)');
      const p = await pos(t);
      t.must(p.map === at.map && p.x === at.x && p.y === at.y, `after loading ${file} the hero is at ${p.map} ${p.x},${p.y}, the file says ${at.map} ${at.x},${at.y}`);
      done.push(savesName(file));
    }
    return `${done.length} saves loaded`;
  });

  suite.test('lift.sample.data', 'the data checker passes on the sample game and names the row on a copy with one row broken (design "Named test cases")', async () => {
    const run = (dir) => spawnSync(process.execPath, [CHECKER, '--content', dir], { encoding: 'utf8' });
    const ok = run(SAMPLE);
    if (ok.status !== 0) throw new Error(`the data checker fails on the sample game: ${(ok.stdout + ok.stderr).split('\n').filter((l) => /FAIL|Error/.test(l)).slice(0, 4).join(' | ')}`);
    for (const ic of ['heart', 'star', 'pin', 'coin']) if (fs.existsSync(path.join(SAMPLE, 'assets', 'ui', ic + '.png'))) throw new Error(`the sample game ships assets/ui/${ic}.png: it must pass on the engine's own picture`);
    const json = (dir, rel, fn) => { const f = path.join(dir, rel), o = JSON.parse(fs.readFileSync(f, 'utf8')); fn(o); fs.writeFileSync(f, JSON.stringify(o)); };
    const cases = [
      ['data/game.json', (d) => json(d, 'data/game.json', (o) => { delete o.save_key; })],
      ['The files game.json lists', (d) => json(d, 'data/game.json', (o) => { delete o.files.audio; })],
      ['data/srd/', (d) => fs.rmSync(path.join(d, 'data/srd/monsters.json'))],
      ['data/maps/<id>.tmj', (d) => json(d, 'data/maps/sample-yard.tmj', (o) => { o.properties.find((p) => p.name === 'id').value = 'another-map'; })],
      ['Each pack', (d) => json(d, 'data/story/S.json', (o) => { delete o.journal; })],
      ['data/cast.json', (d) => json(d, 'data/cast.json', (o) => { delete o.hero.outfits.shield; })],
      ['Pictures', (d) => fs.rmSync(path.join(d, 'assets/containers/box.png'))],
      ['data/texts.json, data/layouts.json', (d) => json(d, 'data/layouts.json', (o) => { delete o.title.back; })],
    ];
    for (const [row, breakIt] of cases) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ck-sample-row-')); fs.cpSync(SAMPLE, tmp, { recursive: true });
      try { breakIt(tmp); const r = run(tmp), out = r.stdout + r.stderr;
        if (r.status === 0) throw new Error(`with the row "${row}" broken the data checker passes`);
        if (!out.includes(`[${row}]`)) throw new Error(`with the row "${row}" broken the data checker fails without naming it: ${out.split('\n').filter((l) => /FAIL/.test(l)).slice(0, 3).join(' | ')}`);
      } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
    }
    return `passes; ${cases.length} broken rows each named; the engine's own pictures come from the engine`;
  }, { browser: false, timeout: 300000 });

  suite.test('lift.compiler.gate', 'the byte gate: the Prologue compiles to the committed pack and items, byte for byte (design compiler-any-game, G5)', async () => {
    const r = unittest('test_gate');
    if (!r.ok) throw new Error(`the byte gate fails: ${r.tail || r.last}`);
    return `${r.ran}: P.json and items.P.json are the committed bytes`;
  }, { browser: false, timeout: 300000 });

  suite.test('lift.compiler.unit', 'the story compiler\'s unit tests pass (python3 -m unittest in tools/story/tests)', async () => {
    const r = unittest();
    if (!r.ok) throw new Error(`the compiler's unit tests fail: ${r.tail || r.last}`);
    return `${r.ran}; ${r.last}`;
  }, { browser: false, timeout: 300000 });

  // ---- chapters hand over: the stub Chapter 1, compiled and listed in a scratch tree (python3 tools/story/tests/stub.py <tmp>)
  const STUB = path.join(PYTESTS, 'stub.py');
  const stubTree = () => { const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ck-stub-'));
    const r = spawnSync('python3', [STUB, tmp], { encoding: 'utf8', timeout: 120000 });
    if (r.status !== 0) { fs.rmSync(tmp, { recursive: true, force: true }); throw new Error(`the stub Chapter 1 does not build: ${(r.stderr || r.stdout).trim().split('\n').slice(0, 3).join(' | ')}`); }
    return { tmp, ...JSON.parse(r.stdout) }; };

  suite.test('lift.chapters.saves', 'with the stub Chapter 1 listed, the two packs load and the eight kept saves read with nothing dropped (design compiler-any-game, G11)', async () => {
    const tree = stubTree();
    try {
      const { content, readSave } = await engineOf(ctx.dir, tree.content);
      if (content.chapters.length !== 2) throw new Error(`the tree lists ${content.chapters.join(', ')}, not two packs`);
      for (const [, file] of KEPT) { const text = fs.readFileSync(path.join(SAVES, file), 'utf8');
        const r = readSave(storeWith(content.game.save_key, text), content);
        if (!r) throw new Error(`readSave gave null for ${file} with the stub listed`);
        if (r.dropped.length) throw new Error(`with the stub listed readSave dropped ${r.dropped.join(', ')} from ${file}`);
        if (withoutStamp(r.state) !== withoutStamp(JSON.parse(text))) throw new Error(`with the stub listed the state readSave gives for ${file} is not the file's`); }
      return `${content.chapters.join(' + ')} load; ${KEPT.length} saves, nothing dropped`;
    } finally { fs.rmSync(tree.tmp, { recursive: true, force: true }); }
  }, { browser: false, timeout: 300000 });

  suite.test('lift.chapters.play', 'with the stub Chapter 1 listed, the Prologue play-through passes: the later chapter does not leak into it (design compiler-any-game, G11)', async () => {
    const tree = stubTree();
    const overlay = { '/data/game.json': path.join(tree.content, 'data', 'game.json'), '/data/story/C1.json': tree.pack };
    const D2 = loadV2(tree.content);
    const s = await Session.start(ctx.dir, { v2: true, overlay, data: D2, content: ctx.content });
    try {
      const note = await playPrologue(s.t, D2, { wait: suite.wait, shared: {}, args: {}, out: path.join(ctx.here, 'out', 'v2-chapters') });
      // the page that was played is the one with both packs: it is served the tree's game.json and the stub's pack
      const listed = await s.t.ev('fetch("data/game.json").then((r) => r.json()).then((g) => g.packs.map((p) => p.chapter).join(",")).catch((e) => "error: " + e)');
      if (listed !== 'P,C1') throw new Error(`the page is served the packs ${listed}, not P,C1: the tree's game.json is not over the folder's own`);
      const stub = await s.t.ev('fetch("data/story/C1.json").then((r) => r.json()).then((p) => p.chapter).catch((e) => "error: " + e)');
      if (stub !== 'C1') throw new Error(`the page is not served the stub's pack (data/story/C1.json gives ${stub})`);
      const errs = s.newErrors(); if (errs.length) throw new Error('console errors on the page: ' + errs.slice(0, 3).join(' | '));
      return `P + C1 listed; ${String(note).split(':')[0]}`;
    } finally { await s.close(); fs.rmSync(tree.tmp, { recursive: true, force: true }); }
  }, { browser: false, timeout: 900000 });

  suite.test('lift.chapters.data', 'the data checker passes on the stub\'s tree and names the row for each of four breaks of `begins` (design compiler-any-game, "The data checker\'s part")', async () => {
    const tree = stubTree();
    const run = (dir) => spawnSync(process.execPath, [CHECKER, '--content', dir], { encoding: 'utf8' });
    const json = (dir, rel, fn) => { const f = path.join(dir, rel), o = JSON.parse(fs.readFileSync(f, 'utf8')); fn(o); fs.writeFileSync(f, JSON.stringify(o)); };
    const strip = (v, flag) => { if (Array.isArray(v)) { for (let i = v.length - 1; i >= 0; i--) { if (v[i] && typeof v[i] === 'object' && v[i]['set-flag'] === flag) v.splice(i, 1); else strip(v[i], flag); } }
      else if (v && typeof v === 'object') for (const x of Object.values(v)) strip(x, flag); };
    try {
      const ok = run(tree.content);
      if (ok.status !== 0) throw new Error(`the data checker fails on the stub's tree: ${(ok.stdout + ok.stderr).split('\n').filter((l) => /FAIL|Error/.test(l)).slice(0, 4).join(' | ')}`);
      const flag = JSON.parse(fs.readFileSync(path.join(tree.content, 'data', 'game.json'), 'utf8')).packs[1].begins;
      const cases = [
        ['data.begins.first', 'data/game.json', 'first pack', (d) => json(d, 'data/game.json', (o) => { o.packs[0].begins = flag; })],
        ['data.begins.none', 'data/game.json', 'begins', (d) => json(d, 'data/game.json', (o) => { delete o.packs[1].begins; })],
        ['data.begins.undeclared', 'Each pack', flag, (d) => json(d, 'data/story/P.json', (o) => { o.flags = o.flags.filter((f) => f !== flag); })],
        ['data.begins.unset', 'Each pack', flag, (d) => json(d, 'data/story/P.json', (o) => { strip(o, flag); })],
      ];
      for (const [name, row, word, breakIt] of cases) {
        const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ck-begins-')); fs.cpSync(tree.content, tmp, { recursive: true, verbatimSymlinks: true });
        try { breakIt(tmp); const r = run(tmp), out = r.stdout + r.stderr, lines = out.split('\n').filter((l) => l.includes(`[${row}]`));
          if (r.status === 0) throw new Error(`${name}: with the break the data checker passes`);
          if (!lines.some((l) => /begins/.test(l) && l.includes(word))) throw new Error(`${name}: the data checker fails without a line of the row "${row}" that says begins and "${word}": ${out.split('\n').filter((l) => /FAIL/.test(l)).slice(0, 3).join(' | ')}`);
        } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
      }
      return `passes on P + C1; ${cases.map((c) => c[0]).join(', ')} each named`;
    } finally { fs.rmSync(tree.tmp, { recursive: true, force: true }); }
  }, { browser: false, timeout: 300000 });

  suite.test('lift.sample.compile', 'the sample game compiles from its sources to its committed packs S and S2, byte for byte (design compiler-any-game, G6; design sample-chapter-2)', async () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ck-sample-compile-'));
    try {
      const chapters = JSON.parse(fs.readFileSync(path.join(SAMPLE, 'data', 'game.json'), 'utf8')).packs.map((p) => p.chapter);
      if (chapters.join(',') !== 'S,S2') throw new Error(`the sample game lists the packs ${chapters.join(', ')}, not S and S2`);
      for (const ch of chapters) {
        const r = spawnSync('python3', [path.join(ROOT, 'tools', 'story', 'compile.py'), ch, '--root', path.join(PYTESTS, 'sample-game'), '--content', SAMPLE, '--out', out], { encoding: 'utf8', timeout: 120000 });
        if (r.status !== 0) throw new Error(`the sample game's ${ch} does not compile: ${(r.stderr || r.stdout).trim().split('\n').slice(0, 3).join(' | ')}`);
        const same = fs.existsSync(path.join(out, ch + '.json')) && fs.readFileSync(path.join(out, ch + '.json')).equals(fs.readFileSync(path.join(SAMPLE, 'data', 'story', ch + '.json')));
        if (!same) throw new Error(`the compiled ${ch}.json is not engine/test/sample-game/data/story/${ch}.json (compile it from tools/story/tests/sample-game and install it, or change the sources)`);
        const items = JSON.parse(fs.readFileSync(path.join(out, `items.${ch}.json`), 'utf8'));
        if (items.list.length) throw new Error(`the sample's chapter ${ch} has new items (${items.list.map((i) => i.id).join(', ')}): they are not in its data/items.json by this test's knowledge`);
      }
      return `${chapters.join(' and ')} are the committed bytes; no new items`;
    } finally { fs.rmSync(out, { recursive: true, force: true }); }
  }, { browser: false, timeout: 300000 });

  suite.test('lift.sample.play', 'the sample game built and played by keys in its own session, seven steps, with chapter 2 listed (design "The sample play-through"; design sample-chapter-2)', async () => {
    if (!fs.existsSync(BUILD)) suite.wait('until Phase 1.2 (tools/build.mjs does not exist)');
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ck-sample-'));
    execFileSync(process.execPath, [BUILD, '--content', SAMPLE, '--out', out], { stdio: 'inherit' });
    const D = loadV2(out), KEY = D.game.save_key;
    const otherKey = JSON.parse(fs.readFileSync(path.join(ctx.content, 'data', 'game.json'), 'utf8')).save_key;
    const s = await Session.start(out, { v2: true, page: 'index-bundle.html', data: D });
    const notes = [];
    try {
      const t = s.t, k = sampleKit(t, D), need = k.need;
      const step = async (n, what, fn) => { try { await fn(); notes.push(n); } catch (e) { throw new Error(`step ${n} (${what}): ${e.message}`); } };
      await t.open();
      await playSampleChapter1(t, D, k, step);
      await step(7, 'save, reload, Continue', async () => { const before = await pos(t); await t.menu('Save'); await t.A(300); for (let i = 0; i < TRIES; i++) await t.B(150);
        await t.open({ clear: false }); need(await t.ev('T.onTitle() && T.sees(/continue/i)'), 'after a reload the title offers no Continue');
        await t.START(500); await t.ev('T.until(() => window.__game.player && window.__game.idle, 6000)'); const p = await pos(t);
        need(p.map === before.map && p.x === before.x && p.y === before.y, `Continue put the hero at ${p.map} ${p.x},${p.y}, saved at ${before.map} ${before.x},${before.y}`);
        need(await t.ev(`localStorage.getItem(${JSON.stringify(KEY)}) !== null`), `the store holds no ${KEY}`);
        need(await t.ev(`localStorage.getItem(${JSON.stringify(otherKey)}) === null`), `the store holds ${otherKey}`); });
      const errs = s.newErrors(); if (errs.length) throw new Error('console errors on the page: ' + errs.slice(0, 3).join(' | '));
    } finally { await s.close(); fs.rmSync(out, { recursive: true, force: true }); }
    return `${notes.length} steps; packs ${D.game.packs.map((p) => p.chapter).join(', ')} listed`;
  }, { browser: false, timeout: 900000 });

  // ---- the sample game's chapter 2 (design docs/designs/sample-chapter-2/DESIGN.md, R5) ----------------------------------------
  // Solarus's testing quest drives the real game: chapter 1 is played by keys (the helper lift.sample.play uses), the boundary is
  // crossed for real, then chapter 2 is played to its end. A failure here is chapter 2's, named apart from lift.sample.play.
  suite.test('lift.sample.chapter2', 'the sample game played by keys across the chapter boundary: the stair shut in chapter 1, Wren\'s last talk sets the flag, the shore\'s thought turns the lamp quest on, the flask, the lamp room, the locker\'s loot and its opened picture, Wren keeps her facing, the quest done, save and Continue (design sample-chapter-2)', async () => {
    if (!fs.existsSync(BUILD)) suite.wait('until Phase 1.2 (tools/build.mjs does not exist)');
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ck-sample-ch2-'));
    execFileSync(process.execPath, [BUILD, '--content', SAMPLE, '--out', out], { stdio: 'pipe' });
    const D = loadV2(out), entry = D.game.packs[1], P2 = entry && D.packs[entry.chapter];
    if (!P2) throw new Error(`the built sample game lists no second pack (packs: ${D.game.packs.map((p) => p.chapter).join(', ')})`);
    const flag = entry.begins, lampQ = Object.keys(P2.quests)[0];
    const flask = P2.things.find((th) => !opensLoot(th) && (th.says || []).some((e) => (e.do || []).some((c) => c.quest === lampQ)));
    const locker = P2.things.find(opensLoot), thought = P2.triggers[0].do.find((c) => c.say).say[0];
    const lamp = P2.places[0].at.split('#')[0], wrenId = P2.places[0].who;
    // the hall's door to the lamp room and its shut line, from the map file (its `shut` names a line of data/texts.json `shut`)
    const hallId = D.game.start.at.split('#')[0], hallTmj = JSON.parse(fs.readFileSync(path.join(out, 'data', 'maps', hallId + '.tmj'), 'utf8'));
    const stairObj = hallTmj.layers.filter((l) => l.type === 'objectgroup').flatMap((l) => l.objects).find((o) => o.type === 'door' && (o.properties || []).some((p) => p.name === 'to' && p.value.startsWith(lamp + '#')));
    if (!stairObj) throw new Error(`the hall has no door to ${lamp}`);
    const shutLine = D.texts.shut[(stairObj.properties.find((p) => p.name === 'shut') || {}).value];
    if (!shutLine) throw new Error('the hall\'s door to the lamp room has no shut line in data/texts.json');
    const s = await Session.start(out, { v2: true, page: 'index-bundle.html', data: D });
    const notes = [];
    try {
      const t = s.t, k = sampleKit(t, D), need = k.need;
      const step = async (n, what, fn) => { try { await fn(); notes.push(n); } catch (e) { throw new Error(`${n} (${what}): ${e.message}`); } };
      const has = (id) => t.ev(`window.__game.drawn().some((x) => x.layer === 'actors' && x.id === ${JSON.stringify(id)})`);
      const flags = () => t.ev('window.__game.flags');
      const said = (pages, line) => pages.some((p) => squash(p).includes(squash(line)));
      const fa = resolve(D, flask.at);
      await t.open();
      await playSampleChapter1(t, D, k, async (n, what, fn) => step(`chapter 1 step ${n}`, what, fn), {
        1: () => step('1', 'at the start the stair is shut: its line, and Tamsin stays in the hall', async () => {
          const d = D.maps[hallId].doors.find((q) => q.name === stairObj.name); const w = await walkTo(t, D, d.out.x, d.out.y); need(w.ok, w.why);
          await t.arrow(d.y < d.out.y ? 'up' : 'down', 60); const pages = await readTalk(t);
          need(said(pages, shutLine), `walking up the stair said ${JSON.stringify(pages)}, not the line "${shutLine}"`);
          need((await pos(t)).map === hallId, `walking up the stair took Tamsin to ${(await pos(t)).map}`);
          need(!(await flags()).includes(flag), `${flag} is set at the start`); }),
        3: () => step('1b', 'in chapter 1 the flask is not on the shore: not drawn, its cell free', async () => {
          need(!(await has(flask.sprite)), `${flask.sprite} is drawn on the shore in chapter 1`);
          need(!(await t.ev(`window.__game.blocked(${fa.x}, ${fa.y})`)), `the flask's cell ${fa.x},${fa.y} is blocked in chapter 1`); }),
      });
      await step('2', `after ${k.keeper}'s last talk ${flag} is set`, async () => { need((await flags()).includes(flag), `the flags are ${JSON.stringify(await flags())}`); });
      await step('3', 'out to the shore: the thought, the lamp quest on, the flask drawn; A on it moves the quest on', async () => {
        await k.throughDoor(k.yard); need((await pos(t)).map === k.yard, `the map is ${(await pos(t)).map}`);
        const pages = await readTalk(t); need(said(pages, thought), `the shore said ${JSON.stringify(pages)}, not the thought "${thought}"`);
        const q0 = await k.quest(lampQ); need(q0 && !q0.done && q0.stage === 0, `${lampQ} is ${JSON.stringify(q0)}, not on at stage 0`);
        need(await has(flask.sprite), `${flask.sprite} is not drawn on the shore`);
        const f = await faceTo(t, D, fa.x, fa.y); need(f.ok, f.why); await t.A(120);
        const read = await readTalk(t); need(read.length, 'A on the flask said nothing');
        const q1 = await k.quest(lampQ); need(q1 && !q1.done && q1.stage === 1, `after the flask ${lampQ} is ${JSON.stringify(q1)}`); });
      await step('3b', 'the shore\'s thought plays once: through the hall and back out, it is not said again', async () => {
        await k.throughDoor(k.hall); need((await pos(t)).map === k.hall, `the map is ${(await pos(t)).map}`);
        await k.throughDoor(k.yard); need((await pos(t)).map === k.yard, `the map is ${(await pos(t)).map}`);
        const pages = await readTalk(t); need(!said(pages, thought), `back on the shore the thought played again: ${JSON.stringify(pages)}`); });
      await step('4', `back in the hall ${wrenId} is gone; up the stair to ${lamp}`, async () => {
        await k.throughDoor(k.hall); need((await pos(t)).map === k.hall, `the map is ${(await pos(t)).map}`);
        need((await t.ev(`window.__game.where(${JSON.stringify(wrenId)})`)) === null, `${wrenId} is still in the hall`);
        await k.throughDoor(lamp); need((await pos(t)).map === lamp, `the stair took Tamsin to ${(await pos(t)).map}, not ${lamp}`); });
      await step('5', 'A on the locker: the loot screen, the rope taken, the opened picture drawn', async () => {
        need(await has(locker.sprite), `the locker (${locker.sprite}) is not drawn`);
        await k.loot(locker);
        need(await has(locker.sprite_used), `after the locker is emptied ${locker.sprite_used} is not drawn`); });
      await step('6', `A on ${wrenId}: her facing kept, the quest done, XP up`, async () => {
        const w0 = await t.ev(`window.__game.where(${JSON.stringify(wrenId)})`); need(w0, `${wrenId} is not in ${lamp}`);
        const xp0 = await k.xp(); const f = await faceTo(t, D, w0.x, w0.y); need(f.ok, f.why); await t.A(120);
        const pages = await readTalk(t); need(pages.length, `A on ${wrenId} said nothing`);
        const w1 = await t.ev(`window.__game.where(${JSON.stringify(wrenId)})`);
        need(w1 && w1.facing === w0.facing, `${wrenId} faced ${w0.facing} and now ${w1 && w1.facing}: her place says face keep`);
        const q = await k.quest(lampQ); need(q && q.done, `${lampQ} is ${JSON.stringify(q)}, not done`);
        need((await k.xp()) > xp0, `XP is still ${xp0}`); });
      await step('7', 'save, reload, Continue: in the lamp room, the quest done, the flag set; no schema warning', async () => {
        const before = await pos(t); need(before.map === lamp, `saving on ${before.map}, not ${lamp}`);
        await t.menu('Save'); await t.A(300); for (let i = 0; i < TRIES; i++) await t.B(150);
        await t.open({ clear: false }); need(await t.ev('T.onTitle() && T.sees(/continue/i)'), 'after a reload the title offers no Continue');
        await t.START(500); await t.ev('T.until(() => window.__game.player && window.__game.idle, 6000)'); const p = await pos(t);
        need(p.map === before.map && p.x === before.x && p.y === before.y, `Continue put the hero at ${p.map} ${p.x},${p.y}, saved at ${before.map} ${before.x},${before.y}`);
        const q = await k.quest(lampQ); need(q && q.done, `after Continue ${lampQ} is ${JSON.stringify(q)}`);
        need((await flags()).includes(flag), `after Continue ${flag} is not set`);
        const w = await t.ev('window.__game.warnings'); need(Array.isArray(w) && !w.length, `the schema check warns: ${JSON.stringify(w)}`); });
      const errs = s.newErrors(); if (errs.length) throw new Error('console errors on the page: ' + errs.slice(0, 3).join(' | '));
    } finally { await s.close(); fs.rmSync(out, { recursive: true, force: true }); }
    return `${notes.length} steps (chapter 1 by keys, then chapter 2 to its end)`;
  }, { browser: false, timeout: 900000 });
  // ---- the schema check (design docs/designs/schema-check/DESIGN.md; cards V2SC, V2SX) ------------------------------------------
  const SCHEMA_CHECK_JS = path.join(ctx.dir, 'core', 'schema-check.js');
  const schemaWait = () => { if (!fs.existsSync(SCHEMA_CHECK_JS)) suite.wait(`until card V2SC lands: the engine (${path.relative(ROOT, ctx.dir) || '.'}) has no core/schema-check.js`); };

  suite.test('lift.schema.engine', 'the schema file and the engine agree: every command is a handler or the runner\'s own, every handler a command; each trigger kind, object kind, page and condition form the file lists is one the engine takes (design schema-check, D10)', async () => {
    schemaWait();
    const ENGINE = ctx.dir;
    const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
    const S = JSON.parse(fs.readFileSync(path.join(ENGINE, 'core', 'schema.json'), 'utf8'));
    const { buildHandlers } = await imp('systems/handlers.js');
    const { triggersFor } = await imp('core/story.js');
    const { parseMap } = await imp('core/tiled.js');
    const { parse } = await imp('core/cond.js');
    const bad = [];
    // commands, both ways: the runner handles if, run and choice itself (systems/runner.js runInPlace); scene is the helper run calls
    const RUNNER_OWN = ['if', 'run', 'choice'], NOT_COMMANDS = ['scene'];
    const stubPages = {};
    for (const k of ['openShop', 'openBuy', 'openSell', 'openLoot', 'openBook']) stubPages[k] = async () => {};
    const H = buildHandlers({ pages: stubPages, content: {}, state: {}, config: {} });
    const handlers = Object.keys(H);
    for (const c of Object.keys(S.commands)) if (!handlers.includes(c) && !RUNNER_OWN.includes(c)) bad.push(`the schema's command ${c} has no handler and is not the runner's own`);
    for (const h of handlers) if (!NOT_COMMANDS.includes(h) && !(h in S.commands)) bad.push(`the handler ${h} is not a command of the schema`);
    // triggers: each kind accepted, an unlisted one refused (which proves the probe works)
    for (const k of S.triggers) { try { triggersFor({ triggers: [] }, k, null, {}); } catch (e) { bad.push(`triggersFor refuses the schema's trigger kind ${k}: ${e.message}`); } }
    { let threw = false; try { triggersFor({ triggers: [] }, 'no-such-kind', null, {}); } catch { threw = true; } if (!threw) bad.push('triggersFor accepts any kind: the probe proves nothing'); }
    // objects: a 4 x 4 map with one object of the kind parses; an unlisted kind is refused
    const map = (types) => ({ type: 'map', width: 4, height: 4, tilewidth: 16, tileheight: 16, properties: [{ name: 'id', type: 'string', value: 'probe' }],
      layers: [{ type: 'imagelayer', name: 'ground', image: 'g.png' }, { type: 'tilelayer', name: 'walk', width: 4, height: 4, data: Array(16).fill(1) },
        { type: 'objectgroup', name: 'things', objects: types.map((t, i) => ({ name: `o${i}`, type: t, x: 16, y: 16, width: 16, height: 16,
          properties: t === 'door' ? [{ name: 'out', type: 'string', value: '1,1' }] : [] })) }] });
    for (const t of S.objects) { try { parseMap(map([t])); } catch (e) { bad.push(`parseMap refuses the schema's object kind ${t}: ${e.message}`); } }
    { let threw = false; try { parseMap(map(['no-such-kind'])); } catch { threw = true; } if (!threw) bad.push('parseMap accepts any kind: the probe proves nothing'); }
    // pages: the open handler opens each; an unlisted one is refused
    // a shop opens to buy or to sell (engine audit H1, 9a535f5: a shop step without a mode is refused, by design)
    for (const p of S.pages) { try { await H.open({ open: p, with: p === 'shop' ? { mode: 'buy' } : {} }); } catch (e) { bad.push(`the open handler refuses the schema's page ${p}: ${e.message}`); } }
    { let threw = false; try { await H.open({ open: 'no-such-page', with: {} }); } catch { threw = true; } if (!threw) bad.push('the open handler accepts any page: the probe proves nothing'); }
    // conditions: one example text per form parses to a listed form, and every listed form has an example
    const EXAMPLES = ['a-flag', 'done:q', 'active:q', 'stage:q:1', 'stage:q:1-2', 'chapter-2', 'chapter:c1', 'not:a-flag', 'has:i', 'used:t', 'armed', 'gold:5', 'hurt', 'seen:book:book-hearth.8'];
    const seen = new Set();
    for (const t of EXAMPLES) { try { const f = parse(t).form; seen.add(f); if (!S.conditions.includes(f)) bad.push(`cond.js parses "${t}" to ${f}, which the schema does not list`); } catch (e) { bad.push(`cond.js refuses "${t}": ${e.message}`); } }
    for (const f of S.conditions) if (!seen.has(f)) bad.push(`the schema lists the form ${f}, which no example gives (add one to EXAMPLES)`);
    if (bad.length) throw new Error(bad.join('; '));
    return `${Object.keys(S.commands).length} commands (${handlers.length} handlers; the runner's own: ${RUNNER_OWN.join(', ')}), ${S.triggers.length} trigger kinds, ${S.objects.length} object kinds, ${S.pages.length} pages, ${S.conditions.length} forms: no drift`;
  }, { browser: false });

  suite.test('lift.schema.clean', 'the schema check at load: both games boot with no warning, and a faulty pack is reported or stops the load, naming its file and path (design schema-check, D3, D9)', async () => {
    schemaWait();
    const { SCHEMA_CONFIG } = await import(pathToFileURL(SCHEMA_CHECK_JS).href);
    const MODE = SCHEMA_CONFIG.SCHEMA_CHECK;
    const schemaLines = (s) => ((s.page && s.page.warnings) || []).filter((l) => l.startsWith('schema check:'));
    const clean = async (s, what) => {
      await s.t.open();
      const w = await s.t.ev('window.__game.warnings');
      if (!Array.isArray(w) || w.length) throw new Error(`${what}: window.__game.warnings is ${JSON.stringify(w)}, not []`);
      if (schemaLines(s).length) throw new Error(`${what}: the console says ${JSON.stringify(schemaLines(s))}`);
      const errs = s.newErrors(); if (errs.length) throw new Error(`${what}: console errors: ${errs.slice(0, 3).join(' | ')}`);
    };
    // CinderKing, served over the engine (unbundled: the schema is a JSON module)
    const D = loadV2(ctx.content);
    { const s = await Session.start(ctx.dir, { v2: true, data: D, content: ctx.content });
      try { await clean(s, 'the game folder'); } finally { await s.close(); } }
    // the sample game, built with this engine (the bundle holds the schema: the handheld's path)
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ck-schema-sample-'));
    try {
      execFileSync(process.execPath, [path.join(ctx.dir, 'build.mjs'), '--content', SAMPLE, '--out', out], { stdio: 'pipe' });
      const s = await Session.start(out, { v2: true, page: 'index-bundle.html', data: loadV2(out) });
      try { await clean(s, 'the sample game, built'); } finally { await s.close(); }
    } finally { fs.rmSync(out, { recursive: true, force: true }); }
    // a faulty pack served over the game folder's own: an unknown verb first in `start`
    const packFile = D.game.packs[0].file, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ck-schema-faulty-'));
    const pack = JSON.parse(fs.readFileSync(path.join(ctx.content, packFile), 'utf8'));
    pack.start = [{ dance: 'jig' }].concat(pack.start || []);
    const faulty = path.join(tmp, 'pack.json'); fs.writeFileSync(faulty, JSON.stringify(pack));
    const s = await Session.start(ctx.dir, { v2: true, data: D, content: ctx.content, overlay: { ['/' + packFile]: faulty } });
    try {
      if (MODE === 'warn') {
        await s.t.open();
        const w = await s.t.ev('window.__game.warnings');
        if (!Array.isArray(w) || w.length !== 1 || w[0].file !== packFile || w[0].path !== 'start[0]') throw new Error(`the faulty pack gives window.__game.warnings ${JSON.stringify(w)}, not one warning on ${packFile} start[0]`);
        const lines = schemaLines(s);
        if (!lines.length || !/^schema check: 1 warning/.test(lines[0])) throw new Error(`the console's schema lines are ${JSON.stringify(lines)}, not a count line for 1 warning`);
        return `both games boot with no warning; a faulty pack is reported ('warn'): ${lines[0]}`;
      }
      let ready = true; try { await s.t.open(); } catch { ready = false; }
      if (ready) throw new Error(`the mode is '${MODE}', and the game booted with the faulty pack`);
      const named = s.errors().filter((e) => e.includes(packFile) && e.includes('start[0]'));
      if (!named.length) throw new Error(`the load stopped, but no page error names ${packFile} and start[0]: ${s.errors().slice(0, 3).join(' | ')}`);
      return `both games boot with no warning; a faulty pack stops the load ('${MODE}'): ${named[0].slice(0, 160)}`;
    } finally { await s.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
  }, { browser: false, timeout: 300000 });

  // ---- a wandering person (design docs/designs/behaviour-pieces/DESIGN.md D6, D7, D10; card V2PE) -----------------------------------
  // Solarus's testing quest (solarus.md:496-505): the proof is a scratch game folder made here, not a change to the sample game.
  suite.test('lift.wander', 'a wanderer on a scratch copy of the sample game: moves within its zone, talks on A, is not sent home by the talk, and is back on its spot when the map is entered again (design behaviour-pieces, D10)', async () => {
    if (!fs.existsSync(path.join(ctx.dir, 'systems', 'people.js'))) suite.wait(`until card V2PE lands: the engine (${path.relative(ROOT, ctx.dir) || '.'}) has no systems/people.js`);
    const NOOK = { x0: 1, y0: 5, x1: 5, y1: 6 }, PAUSE = [1200, 2000];   // the hall's floor west of the keeper's desk; a pause long enough to read her spot
    const inNook = (c) => !!c && c.x >= NOOK.x0 && c.x <= NOOK.x1 && c.y >= NOOK.y0 && c.y <= NOOK.y1;
    const src = fs.mkdtempSync(path.join(os.tmpdir(), 'ck-wander-src-')), out = fs.mkdtempSync(path.join(os.tmpdir(), 'ck-wander-'));
    fs.cpSync(SAMPLE, src, { recursive: true });
    const rd = (p) => JSON.parse(fs.readFileSync(path.join(src, p), 'utf8')), wr = (p, j) => fs.writeFileSync(path.join(src, p), JSON.stringify(j, null, 1));
    const G0 = rd('data/game.json'), packFile = G0.packs[0].file, castFile = G0.files.cast, hallId = G0.start.at.split('#')[0];
    const pack = rd(packFile), cast = rd(castFile), hall = rd(`data/maps/${hallId}.tmj`);
    const keeper = pack.places[0].who, spotName = pack.places[0].at.split('#')[1];
    pack.places[0].walk = { wander: 'nook' }; wr(packFile, pack);
    cast.wander = { pause_ms: PAUSE }; wr(castFile, cast);
    const layer = hall.layers.find((l) => l.type === 'objectgroup');
    layer.objects.push({ id: 900, name: 'nook', type: 'zone', x: NOOK.x0 * 16, y: NOOK.y0 * 16, width: (NOOK.x1 - NOOK.x0 + 1) * 16, height: (NOOK.y1 - NOOK.y0 + 1) * 16, rotation: 0, visible: true });
    wr(`data/maps/${hallId}.tmj`, hall);
    const chk = spawnSync(process.execPath, [CHECKER, '--content', src], { encoding: 'utf8' });
    if (chk.status !== 0) throw new Error('the scratch game does not pass the data checker: ' + (chk.stdout || '').split('\n').filter((l) => l.startsWith('FAIL')).join(' | '));
    execFileSync(process.execPath, [BUILD, '--content', src, '--out', out], { stdio: 'pipe' });
    const D = loadV2(out), spot = resolve(D, `${hallId}#${spotName}`);
    const s = await Session.start(out, { v2: true, page: 'index-bundle.html', data: D });
    try {
      const t = s.t, need = (c, m) => { if (!c) throw new Error(m); };
      const where = () => t.ev(`window.__game.where(${JSON.stringify(keeper)})`);
      const facedCell = async () => { const p = await pos(t), f = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.facing]; return { x: p.x + f[0], y: p.y + f[1] }; };
      await t.open();
      need(await t.ev('T.onTitle()'), 'no title page'); await t.START(400);
      await readTalk(t, { max: 8 }); need(await t.ev('T.until(() => !!window.__game.player && window.__game.idle, 6000)'), 'the game never became idle');
      // 1. she moves within the zone
      const seen = [];
      for (let i = 0; i < 60 && new Set(seen.map((c) => c.x + ',' + c.y)).size < 3; i++) { seen.push(await where()); await sleep(250); }
      const out1 = seen.filter((c) => !inNook(c));
      need(!out1.length, `she left the zone: ${JSON.stringify(out1[0])}`);
      need(new Set(seen.map((c) => c.x + ',' + c.y)).size >= 3, `she stood on fewer than 3 cells in 15 s: ${JSON.stringify(seen.slice(-3))}`);
      // 2. A on her talks (she does not step out of the cell the hero faces), off her spot so that 3 means something
      let talked = null;
      for (let tries = 0; tries < 12 && !talked; tries++) {
        const c = await where(); if (c.x === spot.x && c.y === spot.y) { await sleep(500); continue; }
        const f = await faceTo(t, D, c.x, c.y); if (!f.ok) { await sleep(300); continue; }
        const fc = await facedCell(), now = await where();
        if (fc.x !== now.x || fc.y !== now.y || (now.x === spot.x && now.y === spot.y)) continue;
        await t.A(120); const pages = await readTalk(t);
        if (pages.length) talked = { at: now, pages };
      }
      need(talked, 'A on her never gave a talk in 12 tries');
      // 3. after the talk she is not sent home
      const after = await where();
      need(after.x === talked.at.x && after.y === talked.at.y, `after the talk she is at ${after.x},${after.y}, not where she was talked to (${talked.at.x},${talked.at.y}; her spot is ${spot.x},${spot.y})`);
      // 4. out through the door and back: she is on her spot
      const door = D.maps[hallId].doors[0];
      const w = await walkTo(t, D, door.out.x, door.out.y); need(w.ok, w.why);
      await t.arrow(door.y > door.out.y ? 'down' : 'up', 60);
      need(await t.ev(`T.until(() => window.__game.player.map !== ${JSON.stringify(hallId)} && window.__game.idle, 5000)`), 'the hall door did not lead out');
      const yard = (await pos(t)).map, back = D.maps[yard].doors.find((d) => d.to && d.to.startsWith(hallId + '#'));
      const p0 = await pos(t), dir = back.y < p0.y ? 'up' : back.y > p0.y ? 'down' : back.x < p0.x ? 'left' : 'right';
      await t.arrow(dir, 60);
      need(await t.ev(`T.until(() => window.__game.player.map === ${JSON.stringify(hallId)} && window.__game.idle, 5000)`), 'the yard door did not lead back to the hall');
      const home = await where();
      need(home && home.x === spot.x && home.y === spot.y, `back in the hall she is at ${JSON.stringify(home)}, not on her spot ${spot.x},${spot.y}`);
      const errs = s.newErrors(); if (errs.length) throw new Error('console errors on the page: ' + errs.slice(0, 3).join(' | '));
      return `she stood on ${new Set(seen.map((c) => c.x + ',' + c.y)).size} cells of the nook; talked to at ${talked.at.x},${talked.at.y} (${talked.pages.length} pages) and left there; back on ${spot.x},${spot.y} after the yard`;
    } finally { await s.close(); fs.rmSync(out, { recursive: true, force: true }); fs.rmSync(src, { recursive: true, force: true }); }
  }, { browser: false, timeout: 300000 });
}
