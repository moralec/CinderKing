// step 832 (data: the Prologue pack with Old Hollis, the morning light and the text pass): node plans/v2-prologue-pass/tests/step-832.mjs
// (in the build folder; exit 0 = pass). Node: the pack against the asset, then the real walk, story rules and state on the real map and
// pack with a stand-in talk box (Old Hollis on his bench, his tale, Orwyn's dragon reply, the morning light), then test/data-check.mjs.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url'; import {execFileSync} from 'node:child_process';
const load = async (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-832: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const text = (p) => (p == null || typeof p === 'string' ? p : p.text);
try {
const want = fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-prologue-pass/assets/P-832.json'), 'utf8');
let raw = '', pack = null;
try { raw = fs.readFileSync(path.resolve(process.cwd(), 'data/story/P.json'), 'utf8'); pack = JSON.parse(raw); } catch (e) { must(false, `data/story/P.json is not valid JSON: ${e.message}`); }
must(raw === want, 'data/story/P.json is the asset plans/v2-prologue-pass/assets/P-832.json, byte for byte');
if (pack) {
  must(raw === JSON.stringify(pack, null, 1) + '\n', 'P.json keeps its format (one space indent, a newline at the end)');
  const rd = (p) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), p), 'utf8'));
  const cast = rd('data/cast.json'), overlays = rd('data/overlays.json');
  must(cast.people['old-hollis'] && cast.people['old-hollis'].name === 'Old Hollis', 'data/cast.json has old-hollis, "Old Hollis"');
  must(overlays.morning && /^#[0-9a-f]{6}$/i.test(overlays.morning.tint) && overlays.morning.alpha > 0 && overlays.morning.alpha < 0.5, 'data/overlays.json has the morning light (a tint, alpha under 0.5)');
  const tiled = await load('core/tiled.js'); const W = await load('systems/walk.js'); const St = await load('core/state.js'); const story = await load('core/story.js');
  const game = rd('data/game.json'); const rules = rd('data/srd/rules.json');
  const map = tiled.parseMap(rd('data/maps/brindlemere.tmj'));
  const spot = map.spots['hollis-bench'];
  must(spot && spot.x === 5 && spot.y === 31, `the map has the spot hollis-bench at 5,31 (got ${JSON.stringify(spot)})`);
  const state = St.newState(game, rules); state.quests['lost-things'] = {stage: 0, done: false};
  const at = story.placesOn(pack, 'brindlemere', state).find((p) => p.who === 'old-hollis');
  must(at && at.spot === 'hollis-bench' && at.facing === 'down', `Old Hollis stands at his bench, facing down (got ${JSON.stringify(at)})`);
  // one talk with the person at the bench: picks, and what each say returns (true read to the end, false left with B)
  async function talkTo(who, picks, answers = []) {
    const lists = [], says = [], asks = [], overlaysSet = [];
    const e = {config: {WALK_MS: 180, TILE: 16},
      map: {current: () => map, setBlocks() {}, solid: () => false},
      actors: {where: (id) => (id === 'rowan' ? {x: spot.x, y: spot.y + 1, facing: 'up'} : null), face() {},
        at: (cx, cy) => (cx === spot.x && cy === spot.y ? {kind: 'person', id: who, solid: true} : null),
        async setPlaces() {}, async setThings() {}, async put() {}, async step() {}},
      fx: {overlay(d) { overlaysSet.push(d); }, isBlack: () => false, async fade() {}},
      content: {maps: {brindlemere: map}, overlays, pack},
      state, runner: {running: () => false, async run(s) { for (const c of s) { if (c['set-flag']) St.setFlag(state, c['set-flag']); if (c.say) says.push({pages: c.say.map(text), opts: null}); } }},
      talk: {async say(pages, w, mood, opts) { says.push({pages: pages.map(text), opts: opts || null}); return answers.length ? answers.shift() : true; },
        async choose(ask, list) { lists.push([...list]); asks.push(text(ask)); if (lists.length > 12) throw new Error('the talk never ends');
          const i = list.indexOf(picks[lists.length - 1]); return i >= 0 ? i : list.length - 1; }},
      input: {down: () => false}};
    e.walk = W.createWalk(e); await e.walk.refresh(); await e.walk.mode.press('a');
    return {lists, says, asks, overlaysSet};
  }
  const said = (r) => r.says.flatMap((s) => s.pages);
  // Scene 0: his greeting, "Sit and listen?", Sit down / Another time
  let r = await talkTo('old-hollis', ['Another time']);
  must(said(r)[0] === "Sit, sit. You've the look of a boy who's been told this one wrong. Everybody tells it wrong. I tell it right.", `Old Hollis's first words (got ${JSON.stringify(said(r)[0])})`);
  must(r.asks[0] === 'Sit and listen?' && same(r.lists, [['Sit down', 'Another time']]), `"Sit and listen?" over Sit down / Another time (got ${JSON.stringify({asks: r.asks, lists: r.lists})})`);
  must(said(r).includes("Orwyn's been hollering for you, lad. Go on."), '"Another time": Orwyn\'s been hollering for you, lad. Go on.');
  // the tale left with B at once: nothing is set
  r = await talkTo('old-hollis', ['Sit down'], [true, false]);
  must(!state.flags.includes('hollis-tale') && r.says[1] && r.says[1].opts && r.says[1].opts.skip === true, `the tale left with B: hollis-tale is not set (flags ${JSON.stringify(state.flags)})`);
  // Scene 1: Orwyn's mission on, the tale read to the end: the hint after it, and hollis-tale
  state.quests['lost-things'] = {stage: 1, done: false};
  r = await talkTo('old-hollis', ['Sit down']);
  const tale = said(r);
  must(tale.includes('Walked.') && tale.includes('What they don\'t know is Sir Cador.') && tale.includes("Is it true? Of course it's true. The dragon part, anyway. The rest I might have improved."), 'Scene 1, Sit down: the tale, word for word, to its last line');
  must(tale[tale.length - 1] === "Orwyn's things? Wind like that, lad, everything ends up where it shouldn't. Look where nobody looks.", `after the tale, his hint (got ${JSON.stringify(tale[tale.length - 1])})`);
  must(state.flags.includes('hollis-tale'), 'the tale read to the end sets hollis-tale');
  r = await talkTo('old-hollis', []);
  must(r.lists.length === 0 && same(said(r), ["Orwyn's things? Wind like that, lad, everything ends up where it shouldn't. Look where nobody looks."]), `once the tale is heard, the hint alone (got ${JSON.stringify(said(r))})`);
  // Orwyn: "Hollis told me about the dragon" once the tale is heard
  const ot = story.talkFor(pack, 'orwyn', state);
  must(ot && story.repliesFor(ot, state, pack.quests).some((x) => x.say === 'Hollis told me about the dragon'), 'Orwyn offers "Hollis told me about the dragon" once the tale is heard');
  // Mabel keeps her Scene 0 line beside the hint
  const mt = story.talkFor(pack, 'mabel-fenn', state);
  must(mt && mt.turn && same(mt.greet, ["Fenn's Store. Rope, rations, a blade if you must. Coin first, dear.", 'A key, you say? Magpies love a key, dear. Try the trees on the west side.']), `Mabel during the search: her Scene 0 line and the hint (got ${JSON.stringify(mt && mt.greet)})`);
  // Scene 7: the morning: Hollis's bell line, Orwyn's two lines with no choice, the morning light outdoors and at home
  state.quests['lost-things'] = {stage: 5, done: true}; St.setFlag(state, 'chest-opened'); St.setFlag(state, 'storm-night'); St.setFlag(state, 'morning');
  state.quests['the-restless-crypt'] = {stage: 0, done: false};
  r = await talkTo('old-hollis', []);
  must(same(said(r), ["Bells don't ring themselves, lad. Not that one."]), `Old Hollis in the morning (got ${JSON.stringify(said(r))})`);
  must(r.overlaysSet.length > 0 && same(r.overlaysSet[r.overlaysSet.length - 1], overlays.morning), `the walk puts the morning light on brindlemere in the morning (got ${JSON.stringify(r.overlaysSet)})`);
  must(story.lightFor(pack, 'rowan-house', state) === 'morning' && story.lightFor(pack, 'brass-kettle', state) === null, 'the morning light at home, not in the Kettle');
  const om = story.talkFor(pack, 'orwyn', state);
  must(om && om.when === 'morning' && !om.replies && same(om.greet, ['Morning, lad. You heard it too, then.', "The fish can wait. Elder Maren's been asking for you."]), `Orwyn in the morning: two lines, no choice (got ${JSON.stringify(om)})`);
  const night = pack.scenes['p6-night'];
  must(night.some((c) => c.overlay === 'morning') && !night.some((c) => 'overlay' in c && c.overlay === null), 'the night ends in the morning light (p6-night: overlay morning, not none)');
  state.quests['the-restless-crypt'] = {stage: 1, done: false};
  must(story.lightFor(pack, 'brindlemere', state) === null, 'Maren\'s hand-over ends the morning light');
  // V2RA's follow-ups are kept
  let n = 0; for (const lst of Object.values(pack.talks)) for (const t of lst) for (const x of t.replies || []) if (x.once || x.then) n++;
  must(n === 10, `the 10 replies asked once (card V2RA) are kept (got ${n})`);
}
try { execFileSync('node', ['test/data-check.mjs'], {cwd: process.cwd(), stdio: 'pipe'}); } catch (e) { must(false, `test/data-check.mjs fails: ${String(e.stdout || '').split('\n').filter((l) => /FAIL|fail|Error|missing|not in/.test(l)).slice(0, 3).join(' | ')}`); }
} catch (e) { failed++; console.log(`FAIL step-832: ${e && e.stack}`); }
console.log(failed ? 'FAIL step-832' : 'PASS step-832'); process.exit(failed ? 1 : 0);
