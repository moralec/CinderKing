// step 823 (systems/walk.js: picking a reply with an id and once or then marks it asked): node plans/v2-replies-once/tests/step-823.mjs
// (in the build folder; exit 0 = pass). Node: the real walk, story rules and state on the real map file, with a small stand-in engine
// whose talk box picks the replies the test names and records every list of replies it was shown.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-823: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-823: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const text = (p) => (p == null || typeof p === 'string' ? p : p.text);
try {
const src = fs.readFileSync(path.resolve(process.cwd(), 'systems/walk.js'), 'utf8');
must(!/\b(Phaser|window|document)\b/.test(src) && !/export\s+default/.test(src), 'systems/walk.js: named exports only, no Phaser, window or document');
const tiled = await load('core/tiled.js'); const W = await load('systems/walk.js'); const St = await load('core/state.js');
const rd = (p) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), p), 'utf8'));
const game = rd('data/game.json'); const rules = rd('data/srd/rules.json');
const map = tiled.parseMap(rd('data/maps/brindlemere.tmj'));
const orwynTalks = rd('plans/v2-replies-once/assets/talks-824.json').talks.orwyn;
const active = orwynTalks.find((t) => t.when === 'active:lost-things');
const father = active.replies.find((r) => r.say === 'Tell me about my father');
const dragon = active.replies.find((r) => r.say === 'Hollis told me about the dragon');
const where = active.replies.find((r) => r.say === 'Any idea where they went?');
const bench = map.spots['pond-bench'];
const pack = {places: [{who: 'orwyn', at: 'brindlemere#pond-bench', facing: 'down'}], talks: {orwyn: orwynTalks}, things: [],
  quests: {'lost-things': {name: 'Lost things', kind: 'side'}}, gates: [], locks: [], encounters: [], lights: [], triggers: []};
const state = St.newState(game, rules); state.quests['lost-things'] = {stage: 2, done: false};
// one talk with Orwyn: A on him, then each name of `picks` in turn (a name not shown: the last reply, the exit)
async function talkTo(picks) {
  const lists = [], said = [], ran = [], asks = [];
  const rowan = {x: bench.x, y: bench.y + 1, facing: 'up'};
  const e = {config: {WALK_MS: 180, TILE: 16},
    map: {current: () => map, setBlocks() {}, solid: () => false},
    actors: {where: (id) => (id === 'rowan' ? {...rowan} : null), face() {},
      at: (cx, cy) => (cx === bench.x && cy === bench.y ? {kind: 'person', id: 'orwyn', solid: true} : null),
      async setPlaces() {}, async setThings() {}, async put() {}, async step() {}},
    fx: {overlay() {}, isBlack: () => false, async fade() {}},
    content: {cast: {hero: {id: 'rowan'}}, maps: {brindlemere: map}, overlays: rd('data/overlays.json'), pack},
    state, runner: {running: () => false, async run(s) { ran.push(s); }},
    talk: {async say(pages) { said.push(...pages); },
      async choose(ask, says) { lists.push([...says]); asks.push(text(ask)); if (lists.length > 12) throw new Error('the talk never ends');
        const want = picks[lists.length - 1]; const i = says.indexOf(want); return i >= 0 ? i : says.length - 1; }},
    input: {down: () => false}};
  e.walk = W.createWalk(e); await e.walk.refresh(); await e.walk.mode.press('a');
  return {lists, said, ran, asks};
}
// 1. "Tell me about my father" asked: the follow-up stands in its place straight away, and its answer is said when picked
let r = await talkTo(['Tell me about my father', "C'mon, tell me something new.", "I'll keep looking"]);
must(r.lists.length >= 1 && same(r.lists[0], ['Any idea where they went?', 'Tell me about my father', "I'll keep looking"]), `the first replies are Orwyn's three (no dragon before the tale) (got ${JSON.stringify(r.lists[0])})`);
must(same(state.asked, [father.id]), `picking "Tell me about my father" marks its id asked (state.asked ${JSON.stringify(state.asked)}, want ${JSON.stringify([father.id])})`);
must(r.lists[1] && same(r.lists[1], ['Any idea where they went?', "C'mon, tell me something new.", "I'll keep looking"]), `when the replies come back, the follow-up stands in its place (got ${JSON.stringify(r.lists[1])})`);
const fp = father.pages.map(text);
must(fp.slice(0, -1).every((p) => r.said.includes(p)) && r.asks[1] === fp[fp.length - 1], `the reply's own answer is said first, its last page over the replies (asks ${JSON.stringify(r.asks)})`);
must(r.lists.length === 3 && same(r.lists[2], r.lists[1]), `the follow-up can be picked and comes back again (got ${JSON.stringify(r.lists)})`);
const fu = father.then.pages.map(text);
must(fu.slice(0, -1).every((p) => r.said.includes(p)) && r.asks[2] === fu[fu.length - 1], `picking the follow-up says its own pages (said ${JSON.stringify(r.said.slice(-3))}, asks ${JSON.stringify(r.asks)})`);
must(same(state.asked, [father.id]), `picking the follow-up marks nothing more (state.asked ${JSON.stringify(state.asked)})`);
// 2. the next talk: still the follow-up
r = await talkTo(["I'll keep looking"]);
must(same(r.lists[0], ['Any idea where they went?', "C'mon, tell me something new.", "I'll keep looking"]), `in the next talk the follow-up is still there (got ${JSON.stringify(r.lists[0])})`);
must(same(state.asked, [father.id]), `leaving marks nothing (state.asked ${JSON.stringify(state.asked)})`);
// 3. a once reply: after the tale, the dragon is asked once and is gone
St.setFlag(state, 'hollis-tale');
r = await talkTo(['Hollis told me about the dragon', "I'll keep looking"]);
must(same(r.lists[0], ['Any idea where they went?', "C'mon, tell me something new.", 'Hollis told me about the dragon', "I'll keep looking"]), `after the tale the dragon is offered (got ${JSON.stringify(r.lists[0])})`);
must((state.asked || []).includes(dragon.id), `picking it marks its id asked (state.asked ${JSON.stringify(state.asked)})`);
must(r.lists[1] && same(r.lists[1], ['Any idea where they went?', "C'mon, tell me something new.", "I'll keep looking"]), `when the replies come back the dragon is gone (got ${JSON.stringify(r.lists[1])})`);
r = await talkTo(['Any idea where they went?', "I'll keep looking"]);
must(same(r.lists[0], ['Any idea where they went?', "C'mon, tell me something new.", "I'll keep looking"]), `and it stays gone in the next talk (got ${JSON.stringify(r.lists[0])})`);
must(r.lists[1] && same(r.lists[1], [where.then.say, "C'mon, tell me something new.", "I'll keep looking"]), `"Any idea where they went?" asked: "${where.then.say}" in its place (got ${JSON.stringify(r.lists[1])})`);
must(same([...(state.asked || [])].sort(), [father.id, dragon.id, where.id].sort()) && new Set(state.asked).size === (state.asked || []).length, `each id asked once (state.asked ${JSON.stringify(state.asked)})`);
// 4. the exit is never hidden: it is always the last reply
must(r.lists.every((l) => l[l.length - 1] === "I'll keep looking"), '"I\'ll keep looking" is always there');
} catch (e) { failed++; console.log(`FAIL step-823: ${e && e.stack}`); }
console.log(failed ? 'FAIL step-823' : 'PASS step-823'); process.exit(failed ? 1 : 0);
