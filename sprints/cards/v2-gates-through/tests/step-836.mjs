// step 836 (core/story.js): node plans/v2-gates-through/tests/step-836.mjs   (in the build folder; exit 0 = pass)
// gateFor: the first CLOSED gate of an exit (or block) answers; an open one lets the next gate of the same exit answer. So the east
// road, open after Maren's mission (chapter-1), gives the Prologue's honest end instead of leading to a map that is not there yet.
import path from 'node:path'; import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const load = async (rel) => { const f = path.resolve(process.cwd(), rel); if (!fs.existsSync(f)) { console.log(`FAIL step-836: ${rel} is missing`); process.exit(1); } return import(pathToFileURL(f).href + '?t=' + Date.now()); };
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-836: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
const S = await load('core/story.js');
for (const n of ['talkFor', 'lineFor', 'repliesFor', 'thingsOn', 'placesOn', 'entryFor', 'gateFor', 'closedBlocks', 'lockFor', 'lightFor', 'journal', 'encounterFor', 'triggersFor'])
  must(typeof S[n] === 'function', `the export ${n} is kept`);
// a small pack: the east road closed until chapter 1, then (a second gate of the same exit, no block) until chapter 2
const quests = {one: {name: 'One', kind: 'main', chapter: 1}, two: {name: 'Two', kind: 'main', chapter: 2}};
const pack = {quests, gates: [
  {map: 'town', exit: 'east', to: 'wood#west', block: 'east-gate', until: 'chapter-1', line: 'L1'},
  {map: 'town', exit: 'north', until: 'chapter-2', line: 'N'},
  {map: 'town', exit: 'east', until: 'chapter-2', line: 'L2'},
  {map: 'other', exit: 'east', until: 'chapter-1', line: 'O'}]};
const st = (q) => ({flags: [], quests: q, notes: {}, used: [], gold: 0, bag: {}, hero: {worn: {}}, seen: {covers: [], lines: {}}});
const start = st({}), ch1 = st({one: {stage: 1, done: false}}), ch2 = st({one: {stage: 3, done: true}, two: {stage: 1, done: false}});
const g = (map, name, s) => S.gateFor(pack, map, name, s);
must(g('town', 'east', start) === 'L1', `at the start the first east gate is closed: its line (got ${J(g('town', 'east', start))})`);
must(g('town', 'east-gate', start) === 'L1', `found by its block name too (got ${J(g('town', 'east-gate', start))})`);
must(g('town', 'east', ch1) === 'L2', `in chapter 1 the first east gate is open, so the next closed gate of the exit answers: "L2" (got ${J(g('town', 'east', ch1))})`);
must(g('town', 'east-gate', ch1) === null, `in chapter 1 the block east-gate is open: null (the second gate has no block) (got ${J(g('town', 'east-gate', ch1))})`);
must(g('town', 'north', ch1) === 'N', `the north road is still closed in chapter 1 (got ${J(g('town', 'north', ch1))})`);
must(g('town', 'east', ch2) === null && g('town', 'north', ch2) === null, `in chapter 2 every gate is open: null (got ${J(g('town', 'east', ch2))}, ${J(g('town', 'north', ch2))})`);
must(g('town', 'nowhere', start) === null && g('elsewhere', 'east', start) === null, 'null when no gate of that map has that exit or block');
must(g('other', 'east', ch1) === null && g('other', 'east', start) === 'O', 'a gate of another map answers only for its own map');
must(J(S.closedBlocks(pack, 'town', start)) === J(['east-gate']) && J(S.closedBlocks(pack, 'town', ch1)) === J([]), `closedBlocks is as before (got ${J(S.closedBlocks(pack, 'town', start))}, ${J(S.closedBlocks(pack, 'town', ch1))})`);
// one gate alone: open means null, as before (card V2CE step 464)
const one = {quests, gates: [pack.gates[0]]};
must(S.gateFor(one, 'town', 'east', ch1) === null && S.gateFor(one, 'town', 'east', start) === 'L1', 'a lone gate: closed gives its line, open gives null');
// a gate's until needs the pack's quests for chapter-N, as before: no quests in the pack throws rather than guessing
let threw = false; try { S.gateFor({gates: pack.gates}, 'town', 'east', start); } catch (e) { threw = /chapter-1/.test(e && e.message); }
must(threw, 'a chapter-N until without the pack\'s quests still throws naming the condition');
// the real Prologue pack (data/story/P.json): at the start Rowan's line; after Maren's mission the honest end; the gate itself open
const P = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data/story/P.json'), 'utf8'));
const ST = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'plans/v2-gates-through/assets/prologue-states.json'), 'utf8')).states;
const east = P.gates.filter((x) => x.map === 'brindlemere' && x.exit === 'east');
must(east.length === 2 && east[0].block === 'east-gate' && !east[1].block, `set-up: the pack has two east gates, the first with the block east-gate (got ${J(east)})`);
if (east.length === 2) {
  must(S.gateFor(P, 'brindlemere', 'east', ST.start) === east[0].line, `the Prologue: at the start the east road gives Rowan's line (got ${J(S.gateFor(P, 'brindlemere', 'east', ST.start))})`);
  must(S.gateFor(P, 'brindlemere', 'east', ST.morning) === east[0].line, 'still in the morning, before Maren\'s mission');
  must(S.gateFor(P, 'brindlemere', 'east', ST['chapter-1']) === east[1].line, `after Maren's mission (chapter-1) the east road gives the honest end (got ${J(S.gateFor(P, 'brindlemere', 'east', ST['chapter-1']))})`);
  must(S.gateFor(P, 'brindlemere', 'east-gate', ST['chapter-1']) === null && !S.closedBlocks(P, 'brindlemere', ST['chapter-1']).includes('east-gate'), 'and the gate itself is open (Rowan walks through it to the road\'s end)');
}
} catch (x) { failed++; console.log(`FAIL step-836: ${x && x.stack}`); }
console.log(failed ? 'FAIL step-836' : 'PASS step-836'); process.exit(failed ? 1 : 0);
