// Review 83 (engine audit D4, 14 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): conditions at the edges. core/cond.js
// parsed each condition text again at every check; `chapter:<id>` read state.chapter, which only ever held the first pack's
// chapter, so `chapter:1` was never true after Rowan left for Thornwood (game.json pack 1 `begins: left-for-thornwood`, read by
// nothing); `chapter-N` compared a quest's chapter "1" with the number 1 and was never true. The pack check let a reversed stage
// range (stage:q:3-1, never true) and a set-flag of a reserved word (armed, hurt: read as their own forms, never as the flag) pass,
// and said nothing of a has:/done:/active:/stage: or flag name that nothing in the game knows.
// Node only, on the repo (CINDER_ROOT, else this machine's working copy).
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const ROOT = process.env.CINDER_ROOT || '/home/moralec/Work/CinderKing';
let ok = true;
const must = (c, what) => { if (!c) { ok = false; console.log('FAIL: ' + what); } };
const imp = (p) => import(pathToFileURL(path.join(ROOT, 'engine', p)).href);
const C = await imp('core/cond.js'), St = await imp('core/state.js'), { loadContent } = await imp('core/content.js');
const { checkPack } = await imp('core/schema-check.js');
const schema = JSON.parse(fs.readFileSync(path.join(ROOT, 'engine/core/schema.json'), 'utf8'));
const content = await loadContent(async (p) => JSON.parse(fs.readFileSync(path.join(ROOT, 'cinderking', p), 'utf8')), { schema, check: 'warn' });
const st = St.newState(content.game, content.srd.rules), Q = content.pack.quests;
// chapter:<id> follows the packs' begins
must(C.cond('chapter:P', st, Q) === true && C.cond('chapter:1', st, Q) === false, 'a new game is in chapter P, not 1');
const begins = content.game.packs[1] && content.game.packs[1].begins;
st.flags.push(begins);
must(C.cond('chapter:1', st, Q) === true && C.cond('chapter:P', st, Q) === false, 'after "' + begins + '" the game is in chapter 1 (chapter:1 ' + C.cond('chapter:1', st, Q) + ')');
// chapter-N compares as text: a main quest of chapter "1" begun
const main1 = Object.keys(Q).find((k) => Q[k].kind === 'main' && String(Q[k].chapter) === '1');
must(main1, 'set-up: a main quest of chapter "1"');
st.quests[main1] = { stage: 1, done: false };
must(C.cond('chapter-1', st, Q) === true, 'chapter-1 is true with ' + main1 + ' begun (its chapter "1")');
// the parse is kept: the same text parsed once
must(typeof C.parsed === 'function', 'cond.js exports parsed (the kept parse)');
if (typeof C.parsed === 'function') must(C.parsed('done:x') === C.parsed('done:x'), 'the same text gives the same parse, kept');
// the pack check: a reversed range, a reserved flag
const found = checkPack({ triggers: [{ on: 'enter', when: 'stage:q:3-1', do: [{ 'set-flag': 'armed' }, { 'set-flag': 'hurt' }] }] }, schema, 't.json');
must(found.some((f) => /3-1/.test(f.what)), 'the pack check names the reversed range stage:q:3-1 (' + JSON.stringify(found.map((f) => f.what)) + ')');
must(found.filter((f) => /reserved|armed|hurt/.test(f.what)).length === 2, 'and the set-flag of armed and of hurt');
// unknown names: a list the game's own data-check prints (not refused)
must(Array.isArray(content.unknownNames), 'loadContent gives unknownNames (has:/done:/active:/stage: and flags nothing knows)');
const probe = await loadContent(async (p) => { const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'cinderking', p), 'utf8')); if (p.endsWith('story/P.json')) { j.triggers = [...(j.triggers || []), { on: 'enter', id: 'r83-probe', when: ['has:no-such-item', 'done:no-such-quest', 'no-such-flag-r83'], do: [] }]; } return j; }, { schema, check: 'warn' });
const un = (probe.unknownNames || []).map((u) => u.name);
must(['has:no-such-item', 'done:no-such-quest', 'no-such-flag-r83'].every((n) => un.includes(n)), 'the three unknown names are listed (' + JSON.stringify(un.slice(0, 8)) + ')');
console.log(ok ? 'PASS r83-conditions-edges' : 'FAIL r83-conditions-edges');
process.exit(ok ? 0 : 1);
