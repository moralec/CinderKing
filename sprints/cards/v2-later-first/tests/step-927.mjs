// step 927 (core/content.js: later packs first in the first-true lists): node plans/v2-later-first/tests/step-927.mjs (build folder)
// Design docs/designs/compiler-any-game/design.md, "Chapters hand over" and Appendix B (approved 1 Dec; answer 2a, D8): where two
// chapters give the same person, door, map or quest something, the later chapter's entry is tried first and the earlier one's is the
// fallback. So _mergePacks puts a later pack's entries AHEAD in the six lists the engine reads first-true (a person's talks, places,
// journal, locks, lights, encounters) and joins every other list as before, the later pack last. In Node: on the sample game's data
// with a second and a third pack made here, and on this build's own data (CinderKing's) with the compiled stub Chapter 1
// (assets/C1.json, written by the story compiler: its entries carry the flag left-for-thornwood, its `from` is under C1) and copies
// of kept saves 7 and 8 (assets/, copies of tests/saves/: the runner's build has no tests/saves/).
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-927: ${msg}`); } };
const J = (x) => JSON.stringify(x), same = (a, b) => J(a) === J(b), copy = (x) => JSON.parse(J(x));
const here = path.dirname(new URL(import.meta.url).pathname);
const asset = (name) => JSON.parse(fs.readFileSync(path.join(here, '..', 'assets', name), 'utf8'));
const rejects = async (p, re) => { try { await p; return 'no error'; } catch (e) { return re.test(e && e.message) && e.name === 'ContentError' ? '' : `${e && e.name}: ${e && e.message}`; } };
try {
  const C = await import(pathToFileURL(path.resolve('core/content.js')).href);
  const S = await import(pathToFileURL(path.resolve('core/story.js')).href);
  const store = await import(pathToFileURL(path.resolve('core/store.js')).href);
  const { newState } = await import(pathToFileURL(path.resolve('core/state.js')).href);
  const rd = (dir, rel) => JSON.parse(fs.readFileSync(path.join(dir, rel), 'utf8'));
  const files = (dir, extra = {}) => async (p) => copy(p in extra ? extra[p] : rd(dir, p));
  const SAMPLE = 'test/sample-game';

  // ---- one-pack: with one pack, content.pack is the pack file, for the sample game and for this build's own
  const sGame = rd(SAMPLE, 'data/game.json'), sPack = rd(SAMPLE, sGame.packs[0].file);
  const own = rd('.', 'data/game.json'), P = rd('.', own.packs[0].file);
  // since R5 (design sample-chapter-2) the sample game has two packs (S, S2): the one-pack check reads its game.json with the first only
  const sOne = { ...copy(sGame), packs: [sGame.packs[0]] };
  must(same((await C.loadContent(files(SAMPLE, { 'data/game.json': sOne }))).pack, sPack), 'one-pack: with one pack the sample game\'s content.pack is its pack file, unchanged');
  must(same((await C.loadContent(files('.'))).pack, P), `one-pack: with one pack content.pack is ${own.packs[0].file}, unchanged`);

  // ---- the sample game with a second and a third pack made here. Pack A is the sample's pack with one entry more in each first-true
  // list, so that every list has an earlier entry with no condition; B's entries wait for the flag s2-begun, C's for s3-begun.
  const who = Object.keys(sPack.talks)[0], [mapA, mapB] = sGame.maps, door = `${mapA}#door`, zone = sPack.encounters[0].zone, encMap = sPack.encounters[0].map;
  const A = copy(sPack);
  A.talks[who] = [{ greet: ['one'] }];
  A.places = [{ who, at: `${mapA}#one`, facing: 'down' }];
  A.journal = [{ text: 'one' }];
  A.locks = [{ door, line: 'one' }];
  A.lights = [{ map: mapA, overlay: 'one' }];
  A.encounters = [{ map: encMap, zone, rate: 0.1, foes: ['rat'], backdrop: 'one' }];
  A.gates = [{ map: mapB, exit: 'east', to: `${mapA}#start`, until: 's2-never', line: 'one' }];
  A.triggers = [{ id: 'a-trigger', on: 'enter', map: mapA, do: [] }];
  A.patches = [{ map: mapA, id: 'a-patch', image: 'a.png', at: [0, 0] }];
  A.flags = [...A.flags, 's2-never'];
  const later = (n, flag, own2) => ({ pack: 1, chapter: `S${n}`, title: `Pack ${n}`, from: { [`S${n}`]: { sheet: null, script: null, vocab: 1 } },
    flags: [flag, A.flags[0]], start: [],
    talks: { [who]: [{ when: [flag, ...own2], greet: [`talk ${n}a`] }, { when: [flag, ...own2], greet: [`talk ${n}b`] }] },
    places: [{ when: [flag, ...own2], who, at: `${mapA}#p${n}`, facing: 'left' }, { when: [flag, ...own2], who: `other-${n}`, at: `${mapA}#q${n}` }],
    journal: [{ when: [flag, ...own2], text: `journal ${n}` }, { when: [flag, 's2-never'], text: `never ${n}` }],
    locks: [{ door, when: [flag, ...own2], line: `lock ${n}` }, { door: `${mapA}#other`, when: flag, line: `other ${n}` }],
    lights: [{ map: mapA, when: [flag, ...own2], overlay: `light ${n}` }, { map: mapB, when: flag, overlay: `yard ${n}` }],
    encounters: [{ map: encMap, zone, when: [flag, ...own2], rate: 0.2, foes: ['rat'], backdrop: `enc ${n}` }, { map: encMap, zone: `z${n}`, when: flag, rate: 0.2, foes: ['rat'] }],
    things: [{ id: `s${n}-thing`, at: `${mapA}#t${n}`, show: flag, says: [{ when: flag, pages: [{ text: 'x' }] }] }],
    triggers: [{ id: `s${n}-trigger`, on: 'enter', map: mapA, when: flag, do: [] }],
    gates: [{ map: mapB, exit: 'east', until: flag, line: `gate ${n}` }],
    patches: [{ map: mapA, id: `s${n}-patch`, image: 'b.png', at: [0, 0], when: flag }],
    scenes: {}, quests: {}, doors: {}, texts: {} });
  const B = later(2, 's2-begun', []), B2 = later(2, 's2-begun', ['s2-own']), C3 = later(3, 's3-begun', []);
  const packsOf = (...ps) => { const game = { ...copy(sGame), packs: ps.map((p, i) => ({ chapter: p.chapter, file: `data/story/${p.chapter}.json`, ...(i ? { begins: p.flags[0] } : {}) })) };
    return files(SAMPLE, { 'data/game.json': game, ...Object.fromEntries(ps.map((p) => [`data/story/${p.chapter}.json`, p])) }); };
  const FIRST = ['places', 'journal', 'locks', 'lights', 'encounters'], KEPT = ['things', 'triggers', 'gates', 'patches'];

  const two = (await C.loadContent(packsOf(A, B))).pack;
  // talks.later-first
  must(same(two.talks[who], [...B.talks[who], ...A.talks[who]]), `talks.later-first: a person with talks in two packs: the second pack's, then the first's (got ${J(two.talks[who].map((t) => t.greet[0]))})`);
  // lists.later-first: the second pack's entries first, each pack's own order kept
  for (const k of FIRST) must(same(two[k], [...B[k], ...A[k]]), `lists.later-first: ${k}: the second pack's entries first, each pack's own order kept (got ${J(two[k].map((e) => e.text || e.line || e.overlay || e.backdrop || e.at || e.zone))})`);
  // lists.kept: joined as before, the first pack's then the second's; flags joined, none twice
  for (const k of KEPT) must(same(two[k], [...A[k], ...B[k]]), `lists.kept: ${k}: the first pack's, then the second's, as before (got ${J(two[k].map((e) => e.id || e.line))})`);
  must(same(two.flags, [...A.flags, 's2-begun']), `lists.kept: flags joined, a flag both packs list kept once (got ${J(two.flags)})`);
  must(same(two.start, A.start) && two.chapter === A.chapter && two.title === A.title, 'lists.kept: start, chapter and title are the first pack\'s');
  // gate.to: an exit with a gate in both packs, the second with no `to`: the first gate entry of that exit still has the `to`
  const firstGate = two.gates.find((g) => g.map === mapB && g.exit === 'east');
  must(firstGate && firstGate.to === `${mapA}#start`, `gate.to: the first gate entry of ${mapB}#east still has its to (got ${J(firstGate)})`);
  // three-packs: third, second, first in each of the six first-true lists
  const three = (await C.loadContent(packsOf(A, B, C3))).pack;
  must(same(three.talks[who], [...C3.talks[who], ...B.talks[who], ...A.talks[who]]), `three-packs: talks: third, second, first (got ${J(three.talks[who].map((t) => t.greet[0]))})`);
  for (const k of FIRST) must(same(three[k], [...C3[k], ...B[k], ...A[k]]), `three-packs: ${k}: third, second, first`);
  for (const k of KEPT) must(same(three[k], [...A[k], ...B[k], ...C3[k]]), `three-packs: ${k}: first, second, third, as before`);

  // pick.before / pick.after / pick.fallback: what the engine's own pickers give on the joined pack
  const stateOf = (flags) => { const st = newState(sGame, rd(SAMPLE, sGame.files.srd.rules)); st.flags = flags; return st; };
  const picks = (pack, st) => ({ talk: (S.talkFor(pack, who, st) || {}).greet[0], place: (S.placesOn(pack, mapA, st).find((p) => p.who === who) || {}).spot,
    lock: S.lockFor(pack, door, st), light: S.lightFor(pack, mapA, st), encounter: (S.encounterFor(pack, encMap, [zone], st) || {}).backdrop, journal: S.journal(pack, st).now });
  const first = { talk: 'one', place: 'one', lock: 'one', light: 'one', encounter: 'one', journal: 'one' };
  const second = { talk: 'talk 2a', place: 'p2', lock: 'lock 2', light: 'light 2', encounter: 'enc 2', journal: 'journal 2' };
  must(same(picks(two, stateOf([])), first), `pick.before: with no begins flag in the state each picker gives the first pack's answer (got ${J(picks(two, stateOf([])))})`);
  must(same(picks(two, stateOf(['s2-begun'])), second), `pick.after: with the flag each picker gives the second pack's answer (got ${J(picks(two, stateOf(['s2-begun'])))})`);
  const fb = (await C.loadContent(packsOf(A, B2))).pack;
  must(same(picks(fb, stateOf(['s2-begun'])), first), `pick.fallback: with the flag, and the second pack's entry held false by its own condition, the first pack's answer (got ${J(picks(fb, stateOf(['s2-begun'])))})`);
  must(same(picks(fb, stateOf(['s2-begun', 's2-own'])), second), 'pick.fallback: and the second pack\'s once its own condition holds too');
  must(same(picks(three, stateOf(['s2-begun', 's3-begun'])), { talk: 'talk 3a', place: 'p3', lock: 'lock 3', light: 'light 3', encounter: 'enc 3', journal: 'journal 3' }), 'three-packs: with both flags each picker gives the third pack\'s answer');

  // errors.same: a thing id and a quest id that repeat an earlier pack's: the same ContentError as before, naming the later file
  let r = await rejects(C.loadContent(packsOf(A, { ...B, things: [copy(A.things[0])] })), new RegExp(`data/story/S2\\.json.*things.*"${A.things[0].id}"`));
  must(!r, `errors.same: a thing id that repeats an earlier pack's is a ContentError naming the later file (${r})`);
  const quest = Object.keys(A.quests)[0];
  r = await rejects(C.loadContent(packsOf(A, { ...B, quests: { [quest]: copy(A.quests[quest]) } })), new RegExp(`data/story/S2\\.json.*quests.*"${quest}"`));
  must(!r, `errors.same: a quest id that repeats an earlier pack's is a ContentError naming the later file (${r})`);

  // untouched: what getJson gave is not changed; a packs entry with `begins` loads the same as one without
  const A2 = copy(A), Bb = copy(B);
  const g2 = { ...copy(sGame), packs: [{ chapter: 'S', file: 'data/story/S.json' }, { chapter: 'S2', file: 'data/story/S2.json' }] };
  const plain = (await C.loadContent(async (p) => (p === 'data/game.json' ? copy(g2) : p === 'data/story/S.json' ? A2 : p === 'data/story/S2.json' ? Bb : rd(SAMPLE, p)))).pack;
  must(same(A2, A) && same(Bb, B), 'untouched: the packs getJson gave are not changed (the join works on a copy)');
  must(same(plain, two), 'untouched: a packs entry with begins loads the same as one without (the engine does not read begins)');

  // ---- this build's own data with the compiled stub Chapter 1 as the second pack
  const stub = asset('C1.json'), FLAG = 'left-for-thornwood';
  const game2 = { ...copy(own), packs: [...own.packs, { chapter: 'C1', file: 'data/story/C1.json', begins: FLAG }] };
  const withStub = (c1) => files('.', { 'data/game.json': game2, 'data/story/C1.json': c1 });
  // from.joined: it loads, and the joined `from` holds the first pack's three fields and one more key, C1
  let content = null;
  try { content = await C.loadContent(withStub(stub)); } catch (e) { must(false, `from.joined: this build's data with assets/C1.json as the second pack does not load: ${e && e.message}`); }
  if (content) {
    const k = content.pack;
    must(same(k.from, { ...P.from, C1: stub.from.C1 }) && same(Object.keys(k.from), ['sheet', 'script', 'vocab', 'C1']), `from.joined: the joined from is the first pack's sheet, script and vocab and one more key, C1 (got ${J(k.from)})`);
    r = await rejects(C.loadContent(withStub({ ...copy(stub), from: copy(stub.from.C1) })), /data\/story\/C1\.json.*from.*"sheet"/);
    must(!r, `from.joined: a second pack whose from has the first pack's three keys still throws, as before (${r})`);
    // saves: kept saves 7 (the flag is not set) and 8 (it is set) read with nothing dropped; who answers on each
    const pella = Object.keys(stub.talks)[0], stubTalk = stub.talks[pella].at(-1), stubPlace = stub.places.find((p) => p.who === pella);
    const stubLight = stub.lights[0], notice = stub.things[0], stubLine = stub.journal.find((e) => e.quest && e.quest in P.quests);
    const [nMap, nSpot] = notice.at.split('#'), [pMap, pSpot] = stubPlace.at.split('#');
    must(stubTalk && same(stubTalk.when, FLAG) && stubPlace && stubLight && notice && stubLine, 'set-up: assets/C1.json has Pella\'s talk with only the flag, her place, a light, a notice and a journal line for a quest of the first pack');
    const read = (name) => { const text = fs.readFileSync(path.join(here, '..', 'assets', name), 'utf8');
      return store.readSave({ getItem: (key) => (key === content.game.save_key ? text : null), setItem() {} }, content); };
    const firstPack = (await C.loadContent(files('.'))).pack;
    const see = (pack, st) => ({ talk: S.talkFor(pack, pella, st), place: S.placesOn(pack, pMap, st).find((p) => p.who === pella) || null, placeElse: [...new Set(pack.places.map((p) => p.at && p.at.split('#')[0]).filter(Boolean))].flatMap((m) => S.placesOn(pack, m, st).filter((p) => p.who === pella).map((p) => `${m}#${p.spot}`)),
      light: S.lightFor(pack, stubLight.map, st), now: S.journal(pack, st).now, thing: S.thingsOn(pack, nMap, st).find((t) => t.id === notice.id), entry: pack.things.some((t) => t.id === notice.id) ? S.entryFor(pack.things.find((t) => t.id === notice.id), st, pack.quests) : null });
    const r7 = read('P-7-road-open.json'), r8 = read('P-8-end.json');
    must(r7 && r7.dropped.length === 0 && r8 && r8.dropped.length === 0, `saves: the copies of kept saves 7 and 8 read with nothing dropped (got ${J([r7 && r7.dropped, r8 && r8.dropped])})`);
    if (r7 && r8) {
      must(!r7.state.flags.includes(FLAG) && r8.state.flags.includes(FLAG), 'set-up: kept save 7 does not have the flag left-for-thornwood, kept save 8 has it');
      const a = see(k, r7.state), was = { talk: S.talkFor(firstPack, pella, r7.state), places: see(firstPack, r7.state).placeElse, light: S.lightFor(firstPack, stubLight.map, r7.state), now: S.journal(firstPack, r7.state).now };
      must(same(a.talk, was.talk), `saves: on kept save 7 Pella's talk is the Prologue's (got ${J(a.talk && a.talk.greet)})`);
      must(same(a.placeElse, was.places), `saves: on kept save 7 Pella's place is the Prologue's (got ${J(a.placeElse)}, the Prologue alone gives ${J(was.places)})`);
      must(a.light === was.light, `saves: on kept save 7 the light on ${stubLight.map} is the Prologue's (got ${J(a.light)}, the Prologue alone gives ${J(was.light)})`);
      must(a.now === was.now, `saves: on kept save 7 the journal line is the Prologue's (got ${J(a.now)})`);
      must(a.thing && a.thing.sprite === null && a.thing.solid === false && a.entry === null, `saves: on kept save 7 the stub's notice has no picture, is not solid and has no entry (got ${J([a.thing, a.entry])})`);
      const b = see(k, r8.state);
      must(same(b.talk, stubTalk), `saves: on kept save 8 Pella's talk is the stub's (got ${J(b.talk && [b.talk.when, b.talk.greet])})`);
      must(same(b.placeElse, [stubPlace.at]), `saves: on kept save 8 Pella's place is the stub's, ${stubPlace.at} (got ${J(b.placeElse)})`);
      must(b.light === stubLight.overlay, `saves: on kept save 8 the light on ${stubLight.map} is the stub's (got ${J(b.light)})`);
      must(b.now === stubLine.text, `saves: on kept save 8 the journal line is the stub's (got ${J(b.now)})`);
      must(b.thing && b.thing.solid === true && same(b.entry, notice.says[0]), `saves: on kept save 8 the stub's notice is there: solid, and it answers (got ${J([b.thing, b.entry])})`);
    }
  }
} catch (x) { failed++; console.log(`FAIL step-927: ${x && x.stack}`); }
console.log(failed ? 'FAIL step-927' : 'PASS step-927'); process.exit(failed ? 1 : 0);
