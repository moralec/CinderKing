// step 824 (data: Pella's and Orwyn's talks with the replies asked once): node plans/v2-replies-once/tests/step-824.mjs
// (in the build folder; exit 0 = pass). Node: the pack against the asset and the reply rules, then the real walk, story rules and state
// on the real map and pack, with a stand-in talk box.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url'; import {execFileSync} from 'node:child_process';
const load = async (rel) => import(pathToFileURL(path.resolve(process.cwd(), rel)).href);
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-824: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
try {
const want = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-replies-once/assets/talks-824.json'), 'utf8')).talks;
let pack = null, raw = '';
try { raw = fs.readFileSync(path.resolve(process.cwd(), 'data/story/P.json'), 'utf8'); pack = JSON.parse(raw); } catch (e) { must(false, `data/story/P.json is not valid JSON: ${e.message}`); }
if (pack) {
  must(raw === JSON.stringify(pack, null, 1) + '\n', 'P.json keeps its format (one space indent, a newline at the end)');
  const talks = pack.talks || {};
  for (const who of ['pella-thrushcombe', 'orwyn']) must(same(talks[who], want[who]), `talks["${who}"] is the asset's list, exactly`);
  must(same(Object.keys(talks), ['elder-maren', 'mabel-fenn', 'pella-thrushcombe', 'orwyn']), `the persons of talks keep their order (got ${JSON.stringify(Object.keys(talks))})`);
  must(Array.isArray(talks['elder-maren']) && talks['elder-maren'].length > 0 && Array.isArray(talks['mabel-fenn']) && talks['mabel-fenn'].length > 0, 'Elder Maren\'s and Mabel\'s talks are kept');
  must(JSON.stringify([talks['elder-maren'], talks['mabel-fenn']]).match(/"(once|then|id)"/) === null, 'Elder Maren\'s and Mabel\'s talks are not changed (no id, once or then)');
  for (const id of ['oak-shield', 'moonpetal-bottle', 'brass-key-nest', 'ham-thief', 'fathers-chest', 'hearth', 'bookshelf', 'bed', 'crossroads-sign', 'notice-sign']) must((pack.things || []).some((t) => t.id === id), `the thing "${id}" is kept`);
  must(pack.pack && pack.chapter === 'P' && pack.places && pack.scenes && pack.quests && pack.journal && pack.texts && pack.triggers, 'the other keys of the pack are kept');
  // the reply rules: an exit is never hidden; once/then carry an id; a follow-up is a reply of its own
  let n = 0;
  for (const who of ['pella-thrushcombe', 'orwyn']) for (const t of talks[who] || []) for (const r of t.replies || []) {
    if (r.leave) must(!('once' in r) && !('then' in r), `${who}: the exit "${r.say}" is never hidden (no once, no then)`);
    else { n++; must(typeof r.id === 'string' && (r.once === true) !== !!r.then, `${who}: "${r.say}" has an id and once or then (got ${JSON.stringify({id: r.id, once: r.once, then: !!r.then})})`); }
    if (r.then) must(typeof r.then.say === 'string' && r.then.say.length <= 29 && Array.isArray(r.then.pages) && r.then.pages.length > 0, `${who}: the follow-up of "${r.say}" is a reply with its own pages, at most 29 letters`);
  }
  must(n === 10, `10 replies that do not end a talk carry once or then (got ${n})`);
  // A on Pella: the noise downstairs asked once, then "Still those rats?" in its place, also in the next talk; "See you, Pella" always
  const tiled = await load('core/tiled.js'); const W = await load('systems/walk.js'); const St = await load('core/state.js');
  const rd = (p) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), p), 'utf8'));
  const game = rd('data/game.json'); const rules = rd('data/srd/rules.json');
  const map = tiled.parseMap(rd('data/maps/brindlemere.tmj'));
  const state = St.newState(game, rules);
  async function talkTo(who, picks) {
    const lists = [], said = [];
    const e = {config: {WALK_MS: 180, TILE: 16},
      map: {current: () => map, setBlocks() {}, solid: () => false},
      actors: {where: (id) => (id === 'rowan' ? {x: 10, y: 11, facing: 'up'} : null), face() {},
        at: (cx, cy) => (cx === 10 && cy === 10 ? {kind: 'person', id: who, solid: true} : null),
        async setPlaces() {}, async setThings() {}, async put() {}, async step() {}},
      fx: {overlay() {}, isBlack: () => false, async fade() {}},
      content: {maps: {brindlemere: map}, overlays: rd('data/overlays.json'), pack},
      state, runner: {running: () => false, async run() {}},
      talk: {async say(pages) { said.push(...pages); },
        async choose(ask, says) { lists.push([...says]); if (lists.length > 12) throw new Error('the talk never ends');
          const i = says.indexOf(picks[lists.length - 1]); return i >= 0 ? i : says.length - 1; }},
      input: {down: () => false}};
    e.walk = W.createWalk(e); await e.walk.refresh(); await e.walk.mode.press('a');
    return {lists, said};
  }
  let r = await talkTo('pella-thrushcombe', ["What's that noise downstairs?", 'Still those rats?', 'See you, Pella']);
  must(same(r.lists[0], ["What's that noise downstairs?", 'Anything to eat?', 'See you, Pella']), `Pella in the morning: her three replies (got ${JSON.stringify(r.lists[0])})`);
  must(r.lists[1] && same(r.lists[1], ['Still those rats?', 'Anything to eat?', 'See you, Pella']), `after the noise is asked, "Still those rats?" stands in its place (got ${JSON.stringify(r.lists[1])})`);
  must(r.said.some((p) => /Scratching all night long/.test(typeof p === 'string' ? p : p.text)), `"Still those rats?" gets its own answer (said ${JSON.stringify(r.said.slice(-2))})`);
  r = await talkTo('pella-thrushcombe', ['Anything to eat?', 'See you, Pella']);
  must(same(r.lists[0], ['Still those rats?', 'Anything to eat?', 'See you, Pella']), `the next talk with Pella: still "Still those rats?" (got ${JSON.stringify(r.lists[0])})`);
  must(r.lists[1] && same(r.lists[1], ['Still those rats?', 'Any more of that cheese?', 'See you, Pella']), `food asked: "Any more of that cheese?" (got ${JSON.stringify(r.lists[1])})`);
  // after the key (her other talk): the same questions, already asked, show their follow-ups
  state.quests['lost-things'] = {stage: 4, done: true};
  r = await talkTo('pella-thrushcombe', ['See you, Pella']);
  must(same(r.lists[0], ['Still those rats?', 'Any more of that cheese?', 'See you, Pella']), `Pella after the key: the questions asked in the morning show their follow-ups (got ${JSON.stringify(r.lists[0])})`);
  // Orwyn after the key: "Tell me about my father" is its own question there (the chest line), then its follow-up
  r = await talkTo('orwyn', ['Tell me about my father', "I'm going"]);
  must(same(r.lists[0], ['Tell me about my father', "I'm going"]) && r.lists[1] && same(r.lists[1], ['Anything more about him?', "I'm going"]), `Orwyn after the key: father, then "Anything more about him?" (got ${JSON.stringify(r.lists)})`);
  must(r.lists.every((l) => l[l.length - 1] === "I'm going"), '"I\'m going" is always there');
}
try { execFileSync('node', ['test/data-check.mjs'], {cwd: process.cwd(), stdio: 'pipe'}); } catch (e) { must(false, `test/data-check.mjs fails: ${String(e.stdout || '').split('\n').filter((l) => /FAIL|fail|Error/.test(l)).slice(0, 3).join(' | ')}`); }
} catch (e) { failed++; console.log(`FAIL step-824: ${e && e.stack}`); }
console.log(failed ? 'FAIL step-824' : 'PASS step-824'); process.exit(failed ? 1 : 0);
