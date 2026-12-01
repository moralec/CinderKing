// step 831 (systems/walk.js: a reply with skip is read with B allowed; left with B, its do is not run and the talk ends):
// node plans/v2-prologue-pass/tests/step-831.mjs   (in the build folder; exit 0 = pass). Node: the real walk, story rules and state on the
// real map file, with a small stand-in engine whose talk box picks the replies the test names, records every say (with its fourth
// argument) and answers a say with what the test tells it (true: read to the end with A; false: left with B).
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-831: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-831: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const text = (p) => (p == null || typeof p === 'string' ? p : p.text);
try {
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/walk.js'), 'utf8');
must(!/\b(Phaser|window|document)\b/.test(src) && !/export\s+default/.test(src), 'systems/walk.js: named exports only, no Phaser, window or document');
const tiled = await load('core/tiled.js'); const W = await load('systems/walk.js'); const St = await load('core/state.js');
const rd = (p) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), p), 'utf8'));
const game = rd('data/game.json'); const rules = rd('data/srd/rules.json');
const map = tiled.parseMap(rd('data/maps/brindlemere.tmj'));
const asset = rd('plans/v2-prologue-pass/assets/P-832.json');
const hollis = asset.talks['old-hollis'], orwyn = asset.talks.orwyn;
const scene0 = hollis.find((t) => t.when === undefined && t.replies);
const sit = scene0.replies.find((r) => r.say === 'Sit down'), later = scene0.replies.find((r) => r.say === 'Another time');
must(sit && sit.skip === true && sit.leave === true && same(sit.do, [{'set-flag': 'hollis-tale'}]) && later, 'the asset has Old Hollis\'s talk (Sit down: skip, leave, do set-flag hollis-tale)');
const spot = map.spots['hollis-bench'] || {x: 5, y: 31};
const pack = {places: [{who: 'old-hollis', at: 'brindlemere#hollis-bench', facing: 'down'}, {who: 'orwyn', at: 'brindlemere#hollis-bench', facing: 'down'}],
  talks: {'old-hollis': hollis, orwyn}, things: [],
  quests: {'lost-things': {name: 'Lost things', kind: 'side'}}, gates: [], locks: [], encounters: [], lights: [], triggers: []};
const state = St.newState(game, rules); state.quests['lost-things'] = {stage: 0, done: false};
// one talk with `who`: A on them, then each name of `picks` in turn (a name not shown: the last reply); `answers`: what each say returns
async function talkTo(who, picks, answers = []) {
  const lists = [], says = [], ran = [], asks = [];
  const rowan = {x: spot.x, y: spot.y + 1, facing: 'up'};
  const e = {config: {WALK_MS: 180, TILE: 16},
    map: {current: () => map, setBlocks() {}, solid: () => false},
    actors: {where: (id) => (id === 'rowan' ? {...rowan} : null), face() {},
      at: (cx, cy) => (cx === spot.x && cy === spot.y ? {kind: 'person', id: who, solid: true} : null),
      async setPlaces() {}, async setThings() {}, async put() {}, async step() {}},
    fx: {overlay() {}, isBlack: () => false, async fade() {}},
    content: {cast: {hero: {id: 'rowan'}}, maps: {brindlemere: map}, overlays: rd('data/overlays.json'), pack},
    state, runner: {running: () => false, async run(s) { ran.push(s); for (const c of s) if (c['set-flag']) St.setFlag(state, c['set-flag']); }},
    talk: {async say(pages, w, mood, opts) { says.push({pages: pages.map(text), opts: opts === undefined ? null : opts}); return answers.length ? answers.shift() : undefined; },
      async choose(ask, list) { lists.push([...list]); asks.push(text(ask)); if (lists.length > 12) throw new Error('the talk never ends');
        const i = list.indexOf(picks[lists.length - 1]); return i >= 0 ? i : list.length - 1; }},
    input: {down: () => false}};
  e.walk = W.createWalk(e); await e.walk.refresh(); await e.walk.mode.press('a');
  return {lists, says, ran, asks};
}
const tale = sit.pages.map(text);
// 1. the tale read to the end: its pages said with {skip: true}, then its do (hollis-tale), and the talk ends
let r = await talkTo('old-hollis', ['Sit down'], [undefined, true]);
must(same(r.lists, [['Sit down', 'Another time']]) && r.asks[0] === 'Sit and listen?', `Old Hollis: "Sit and listen?" over Sit down / Another time, once (got ${JSON.stringify({lists: r.lists, asks: r.asks})})`);
const told = r.says.find((s) => s.pages[0] === tale[0]);
must(told && same(told.pages, tale), `"Sit down": the whole tale is said in one say (${tale.length} pages) (got ${JSON.stringify(r.says.map((s) => s.pages.length))})`);
must(told && told.opts && told.opts.skip === true, `the tale's say gets {skip: true} as its fourth argument (got ${JSON.stringify(told && told.opts)})`);
must(same(r.ran, [[{'set-flag': 'hollis-tale'}]]) && state.flags.includes('hollis-tale'), `read to the end, its do runs: hollis-tale is set (ran ${JSON.stringify(r.ran)}, flags ${JSON.stringify(state.flags)})`);
// 2. the tale left with B: its do is not run, the talk ends at once (no more replies, no more pages)
state.flags = state.flags.filter((f) => f !== 'hollis-tale');
r = await talkTo('old-hollis', ['Sit down'], [undefined, false]);
const told2 = r.says.find((s) => s.pages[0] === tale[0]);
must(told2 && told2.opts && told2.opts.skip === true, 'the tale is said with {skip: true} again');
must(r.ran.length === 0 && !state.flags.includes('hollis-tale'), `left with B: its do is not run, hollis-tale is not set (ran ${JSON.stringify(r.ran)}, flags ${JSON.stringify(state.flags)})`);
must(r.lists.length === 1 && r.says[r.says.length - 1] === told2, `left with B: the talk ends there (lists ${r.lists.length}, says after the tale ${r.says.length - 1 - r.says.indexOf(told2)})`);
// 3. "Another time" (no skip): its page is said with no {skip: true}, and the talk ends
r = await talkTo('old-hollis', ['Another time']);
const last = r.says[r.says.length - 1];
must(last && same(last.pages, later.pages.map(text)) && !(last.opts && last.opts.skip), `"Another time": its page, said without skip (got ${JSON.stringify(last)})`);
must(r.lists.length === 1 && r.ran.length === 0, `"Another time" ends the talk and runs nothing (lists ${r.lists.length}, ran ${JSON.stringify(r.ran)})`);
// 4. a talk with replies that have no skip goes on as before (Orwyn after the key: father, then the exit with no pages)
state.quests['lost-things'] = {stage: 5, done: true};
r = await talkTo('orwyn', ['Tell me about my father', "I'm going"], [undefined, false, false, false]);
must(r.lists.length === 2 && r.lists.every((l) => l[l.length - 1] === "I'm going"), `Orwyn after the key: the replies come back after his answer, a say answering false changes nothing without skip (got ${JSON.stringify(r.lists)})`);
must(r.says.every((s) => !(s.opts && s.opts.skip)), `no say of a reply without skip gets {skip: true} (got ${JSON.stringify(r.says.map((s) => s.opts))})`);
} catch (e) { failed++; console.log(`FAIL step-831: ${e && e.stack}`); }
console.log(failed ? 'FAIL step-831' : 'PASS step-831'); process.exit(failed ? 1 : 0);
