// Review 6: core/store.js. Broken saves are refused cleanly (null, never a throw, and hasSave agrees), a quest found only in notes is
// listed, and nothing is lost across save and load: flags, quests, notes, bag, worn, gold to the hundredth, place, seen, the dice.
// Run from the build folder: node test/review/r26-store.mjs
import path from 'node:path'; import {pathToFileURL} from 'node:url'; import {load, harness} from './_lib.mjs';
const T = harness('review-r26-store');
const S = await load('core/store.js'), St = await load('core/state.js'), Bg = await load('core/bag.js'), Sh = await load('core/shop-rules.js');
const {makeRng} = await load('core/rng.js');
const F = await import(pathToFileURL(path.resolve('test/fixtures/v2-pages-a/tests/fakes.mjs')).href);
const content = F.loadGame(path.resolve('test/fixtures/v2-pages-a/assets/game'));
content.game.save = S.SAVE_VERSION;   // the fixture's game follows the engine's save version (design map-screen: version 3)
const items = {...content.items, club: {id: 'club', name: 'Club', kind: 'weapon', cost_gp: 0.1}}; content.items = items;
const when = '2026-12-03T19:20:11Z';
const store = (obj) => F.fakeStorage({'cinderking.save': typeof obj === 'string' ? obj : JSON.stringify(obj)});
const full = () => ({...St.newState(content.game, {}), saved: when});
const safe = (f) => { try { return f(); } catch (e) { return 'threw ' + e.message; } };

// 1. Broken saves: null from readSave, false from hasSave, never an error.
for (const [why, bad] of [
  ['only a version', {save: 2}],
  ['a bag that is a string', {...full(), bag: 'x'}],
  ['a hero of null', {...full(), hero: null}],
  ['a place that is a string', {...full(), at: 'brindlemere'}],
  ['gold as a string', {...full(), gold: '15'}],
  ['negative gold', {...full(), gold: -1}],
  ['a count of zero', {...full(), bag: {'potion-of-healing': 0}}],
  ['flags as an object', {...full(), flags: {a: 1}}],
  ['a dice state that is not whole', {...full(), rng: 1.5}],
  ['a version 1 save with no hero', {save: 1}],
  ['visited as a string', {...full(), visited: 'rowan-house'}],
  ['a version 2 save with no place', {save: 2, hero: full().hero}],
]) {
  const r = safe(() => S.readSave(store(bad), content)), h = safe(() => S.hasSave(store(bad), content));
  T.must(r === null, `${why}: readSave gives null (got ${typeof r === 'string' ? r : JSON.stringify(r && r.state).slice(0, 80)})`);
  T.must(h === false, `${why}: hasSave is false, so the title offers no Continue that cannot load (got ${h})`);
}
T.must(S.hasSave(store(full()), content) === true && S.readSave(store(full()), content) !== null, 'a fresh state written whole is a save');

// 2. A quest only in notes is dropped and listed once.
const n = full(); n.notes['lost-cat'] = ['A cat.'];
let r = S.readSave(store(n), content);
T.must(r && JSON.stringify(r.dropped) === '["quest:lost-cat"]' && !('lost-cat' in r.state.notes), `a quest only in notes is listed (got ${JSON.stringify(r && r.dropped)})`);

// 3. Nothing lost: play a little, save through writeSave, read back, compare key by key; the dice go on where they were.
const s = full(); const rng = makeRng(424242);
St.setAt(s, 'rowan-house', 5, 2, 'left'); St.setFlag(s, 'chest-opened'); St.moveQuest(s, 'lost-things', 'on'); St.moveQuest(s, 'lost-things', 'advance');
St.addNote(s, 'lost-things', 'I found the shield.'); St.markUsed(s, 'p4-fits'); s.seen.covers.push('prologue'); s.seen.lines['elder-maren'] = 2;
Bg.add(s, 'potion-of-healing', 2); Bg.add(s, 'rapier'); Bg.wear(s, 'rapier', items.rapier);
Bg.addGold(s, -0.3);   // 15 - 0.3: hundredths kept (a club costs 1 gp since 27 Nov: weapons never under 1 gp)
s.hero.xp = 25; s.hero.hp = 7; s.playtime = 1840;
for (let i = 0; i < 7; i++) rng.roll('1d20');
s.rng = rng.seed();
const st = F.fakeStorage(); T.must(S.writeSave(s, st, when, content) === true, 'writeSave says it saved');
r = S.readSave(st, content);
T.must(r && r.dropped.length === 0, `nothing dropped (got ${JSON.stringify(r && r.dropped)})`);
const back = r && r.state;
T.must(back && back.gold === 14.7, `gold kept to the hundredth: 14.7 (got ${back && back.gold})`);
for (const k of ['at', 'hero', 'bag', 'flags', 'quests', 'notes', 'used', 'seen', 'playtime', 'rng', 'visited'])
  T.must(back && JSON.stringify(back[k]) === JSON.stringify(s[k]), `${k} comes back equal (got ${JSON.stringify(back && back[k])})`);
const next = [rng.roll('1d20'), rng.roll('1d20'), rng.roll('1d20')];
const again = back && makeRng(back.rng); T.must(again && JSON.stringify([again.roll('1d20'), again.roll('1d20'), again.roll('1d20')]) === JSON.stringify(next), 'the dice go on where they were after loading');

// 4. A version 1 save of the same game is upgraded and keeps everything it had.
const v1 = JSON.parse(st.getItem('cinderking.save')); v1.save = 1; delete v1.notes; delete v1.seen;
r = S.readSave(store(v1), content);
T.must(r && r.state.save === S.SAVE_VERSION && r.state.gold === 14.7 && r.state.hero.worn.weapon === 'rapier' && JSON.stringify(r.state.notes) === '{}', 'a version 1 save loads, upgraded, with its gold and gear');

// 5. Version 3 (design map-screen): a version 2 save gets visited, its own map; visited maps the game does not have are dropped.
const v2 = JSON.parse(st.getItem('cinderking.save')); v2.save = 2; delete v2.visited;
r = S.readSave(store(v2), content);
T.must(r && r.state.save === 3 && JSON.stringify(r.state.visited) === JSON.stringify([v2.at.map]), `a version 2 save loads with visited = its own map (got ${JSON.stringify(r && r.state.visited)})`);
const odd = full(); odd.visited = ['brindlemere', 'no-such-map', 'brindlemere'];
r = S.readSave(store(odd), content);
T.must(r && JSON.stringify(r.state.visited) === '["brindlemere"]' && r.dropped.includes('visited:no-such-map'), `an unknown visited map is dropped and listed, a repeat kept once (got ${JSON.stringify(r && [r.state.visited, r.dropped])})`);
T.must(JSON.stringify(full().visited) === JSON.stringify([content.game.start.at.split('#')[0]]), 'a new state has visited = the start map');
T.end();
