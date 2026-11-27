// The author (27 Nov): "Quest lost things is appearing before you get any quests". New game turns lost-things on at stage 0 (no
// "Quest added" yet); the journal listed it at once. Now a quest at stage 0 and not done is left out until its first advance.
// Run from game-v2/: node test/review/r39-journal-stage0.mjs
import fs from 'node:fs';
import { harness } from './_lib.mjs';
const T = harness('review-r39-journal-stage0');
try {
  const S = await import('../../core/story.js');
  const pack = JSON.parse(fs.readFileSync('data/story/P.json', 'utf8'));
  const st = (quests) => ({ flags: [], quests, notes: {}, bag: {}, hero: { worn: {} }, gold: 0, at: { map: 'brindlemere', x: 0, y: 0 } });
  const ids = (s) => S.journal(pack, s).quests.map((q) => q.id);
  T.must(!ids(st({ 'lost-things': { stage: 0, done: false } })).includes('lost-things'), 'at stage 0 (on, not given) lost-things is not in the journal');
  T.must(ids(st({ 'lost-things': { stage: 1, done: false } })).includes('lost-things'), 'after the first advance (stage 1) it is');
  T.must(ids(st({ 'lost-things': { stage: 0, done: true } })).includes('lost-things'), 'a done quest stays listed');
} catch (x) { T.must(false, 'threw: ' + (x && x.stack || x)); }
T.end();
