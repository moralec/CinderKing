// step 868 (core/content.js: every chapter's pack, merged into content.pack): node plans/v2-packs/tests/step-868.mjs
// Design systems-before-ch1, piece 4 (approved 29 Nov). A second pack (a stub Chapter 1 made here from copies of the Prologue's own
// entries) joins the first: lists joined, objects merged by key, a person's talks joined; a repeated id is an error naming the file.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-868: ${msg}`); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rd = (rel) => JSON.parse(fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8'));
const copy = (x) => JSON.parse(JSON.stringify(x));
const rejects = async (p, re) => { try { await p; return 'no error'; } catch (e) { return re.test(e && e.message) && e.name === 'ContentError' ? '' : `${e && e.name}: ${e && e.message}`; } };
try {
  const C = await import(pathToFileURL(path.resolve(process.cwd(), 'core/content.js')).href + '?t=' + Date.now());
  const game = rd('data/game.json'), P = rd('data/story/P.json');
  const files = (extra) => async (p) => copy(p in extra ? extra[p] : rd(p));
  // 1. one pack: content.pack is that pack, unchanged
  let c = await C.loadContent(files({}));
  must(same(c.pack, P), 'with the one pack of today, content.pack is data/story/P.json unchanged');
  must(same(c.chapters, ['P']), `content.chapters lists the packs' chapters (got ${JSON.stringify(c.chapters)})`);
  // 2. a second pack, made of copies of the Prologue's own entries with new ids
  const person = Object.keys(P.talks)[0], quest = Object.keys(P.quests)[0], book = Object.keys(P.texts)[0];
  const C1 = {pack: 1, chapter: 'C1', title: 'The Road', start: [{say: ['never at New game']}], flags: ['c1-flag', P.flags[0]],
    things: [{...P.things[0], id: 'c1-milestone'}], triggers: [{...P.triggers[0], id: 'c1-trigger'}],
    talks: {[person]: [P.talks[person][0]]}, quests: {'c1-quest': P.quests[quest]}, texts: {'c1-book': P.texts[book]},
    marks: [{id: 'm1'}]};
  const game2 = {...copy(game), packs: [...game.packs, {chapter: 'C1', file: 'data/story/C1.json'}]};
  const two = (c1) => files({'data/game.json': game2, 'data/story/C1.json': c1});
  c = await C.loadContent(two(C1));
  const k = c.pack;
  must(same(c.chapters, ['P', 'C1']), `content.chapters is ["P","C1"] (got ${JSON.stringify(c.chapters)})`);
  must(k.things.length === P.things.length + 1 && same(k.things.slice(0, -1), P.things) && k.things.at(-1).id === 'c1-milestone', 'things: the Prologue\'s, then Chapter 1\'s');
  must(k.triggers.length === P.triggers.length + 1 && k.triggers.at(-1).id === 'c1-trigger', 'triggers: joined, the later pack\'s last');
  must(same(k.talks[person], [P.talks[person][0], ...P.talks[person]]), `talks: one person's talks in two chapters join, the later chapter's first (step 927: a person's talks are read first-true) (${person})`);
  must(same(Object.keys(k.talks), Object.keys(P.talks)), 'talks: no other person is added or lost');
  must(same(k.quests['c1-quest'], P.quests[quest]) && same(k.quests[quest], P.quests[quest]), 'quests: merged by id, both there');
  must(!!k.texts['c1-book'] && !!k.texts[book], 'texts: merged by id, both there');
  must(same(k.start, P.start), 'start: the first pack\'s script only (a later chapter\'s start never runs at New game)');
  must(k.chapter === 'P' && k.title === P.title && k.pack === 1, 'pack, chapter, title: the first pack\'s');
  must(same(k.flags, [...P.flags, 'c1-flag']), 'flags: joined, a flag already declared not added twice');
  must(same(k.marks, [{id: 'm1'}]), 'a key only the later pack has is taken as it is');
  must(same(k.scenes, P.scenes) && same(k.doors, P.doors), 'keys the later pack lacks: the first pack\'s, unchanged');
  // 3. what getJson gave is not changed by the merge
  const kept = copy(P); const P2 = copy(P), C12 = copy(C1);
  await C.loadContent(async (p) => (p === 'data/game.json' ? copy(game2) : p === 'data/story/P.json' ? P2 : p === 'data/story/C1.json' ? C12 : rd(p)));
  must(same(P2, kept) && same(C12, C1), 'the packs getJson gave are not changed (the merge works on a copy)');
  // 4. errors, naming the later file
  let r = await rejects(C.loadContent(two({...C1, things: [{...P.things[0]}]})), new RegExp(`data/story/C1\\.json.*things.*"${P.things[0].id}"`));
  must(r === '', `a thing id already in an earlier pack: a ContentError naming the file, the key and the id (${r})`);
  r = await rejects(C.loadContent(two({...C1, quests: {[quest]: P.quests[quest]}})), new RegExp(`data/story/C1\\.json.*quests.*"${quest}"`));
  must(r === '', `a quest id already there: a ContentError (${r})`);
  r = await rejects(C.loadContent(two({...C1, pack: 2})), /data\/story\/C1\.json/);
  must(r === '', `every pack has the version check (pack: 2 in the second: ${r})`);
  r = await rejects(C.loadContent(files({'data/game.json': {...copy(game), packs: [...game.packs, {chapter: 'C1'}]}})), /packs\.1\.file/);
  must(r === '', `a pack entry with no file: a ContentError naming packs.1.file (${r})`);
} catch (x) { failed++; console.log(`FAIL step-868: ${x && x.stack || x}`); }
console.log(failed ? 'FAIL step-868' : 'PASS step-868'); process.exit(failed ? 1 : 0);
