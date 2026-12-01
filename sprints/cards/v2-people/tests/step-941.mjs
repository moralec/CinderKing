// step 941 (core/story.js: placesOn passes a place's face and walk): node plans/v2-people/tests/step-941.mjs (build folder; exit 0 = pass)
// Design docs/designs/behaviour-pieces/DESIGN.md D5, D6, D8 (approved 1 Dec), with the card's deviation: placesOn passes `face` and
// `walk` as the entry writes them, each only when the entry gives it (landed step 463 compares a place whole, as card V2DU's step 936
// found for a door). So every place of both packs (CinderKing's Prologue, frozen in this folder as tests/places-P.json, and the sample
// game's) comes back exactly as before (plus the two fields only where an entry gives them), and an entry with
// the fields gives them back. core/story.js imports nothing new.
import fs from 'node:fs'; import path from 'node:path';
import { use, asset, SAMPLE } from './_people.mjs';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-941: ${msg}`); } };
const J = (x) => JSON.stringify(x);
try {
  const S = await use('core/story.js'), St = await use('core/state.js');
  const game = JSON.parse(fs.readFileSync(path.join(SAMPLE, 'data/game.json'), 'utf8'));
  const rules = JSON.parse(fs.readFileSync(path.join(SAMPLE, 'data/srd/rules.json'), 'utf8'));
  // what placesOn gave before this card, written out here (the shape of steps 463-467): {who, spot, facing ('down'), pose (null)}
  const old = (pack, mapId, list) => list.filter((p) => p.at && p.at.split('#')[0] === mapId).map((p) => ({ who: p.who, spot: p.at.split('#')[1], facing: p.facing ?? 'down', pose: p.pose ?? null }));
  // ---- both packs: every place exactly as before (each entry made true alone, so every entry is seen)
  for (const [name, places] of [['places-P.json', asset('places-P.json').places], ['S.json', JSON.parse(fs.readFileSync(path.join(SAMPLE, 'data/story/S.json'), 'utf8')).places]]) {
    let n = 0;
    for (const entry of places) {
      const one = { ...entry }; delete one.when;
      const pack = { places: [one], quests: {} };
      const mapId = one.at ? one.at.split('#')[0] : 'nowhere';
      const got = S.placesOn(pack, mapId, St.newState(game, rules));
      // as before, plus face and walk only where the entry gives them (none of today's entries does; the sample game may, after R5)
      const want = old(pack, mapId, [one]).map((p) => ({ ...p, ...(one.face !== undefined ? { face: one.face } : {}), ...(one.walk !== undefined ? { walk: one.walk } : {}) }));
      must(J(got) === J(want), `${name}: the place ${J(entry)} comes back as before (got ${J(got)}, want ${J(want)})`);
      n++;
    }
    must(n > 0, `${name}: has places to check`);
  }
  // ---- face and walk are passed on, each only when given
  const st = St.newState(game, rules);
  const pk = { quests: {}, places: [
    { who: 'a', at: 'yard#post', facing: 'left', face: 'keep' },
    { who: 'b', at: 'yard#corner', walk: { wander: 'pen' } },
    { who: 'c', at: 'yard#start', face: 'hero', walk: { wander: 'pen' }, pose: 'sit' },
    { who: 'd', at: 'yard#start' } ] };
  const got = S.placesOn(pk, 'yard', st);
  must(J(got[0]) === J({ who: 'a', spot: 'post', facing: 'left', pose: null, face: 'keep' }), `face "keep" passed on (got ${J(got[0])})`);
  must(J(got[1]) === J({ who: 'b', spot: 'corner', facing: 'down', pose: null, walk: { wander: 'pen' } }), `walk passed on, no face key (got ${J(got[1])})`);
  must(J(got[2]) === J({ who: 'c', spot: 'start', facing: 'down', pose: 'sit', face: 'hero', walk: { wander: 'pen' } }), `both passed on (got ${J(got[2])})`);
  must(J(got[3]) === J({ who: 'd', spot: 'start', facing: 'down', pose: null }), `neither: the four keys of before, no new key (got ${J(got[3])})`);
  must(J(S.placesOn({ quests: {}, places: [{ who: 'a', at: null, walk: { wander: 'pen' } }, { who: 'a', at: 'yard#post' }] }, 'yard', st)) === '[]', 'an entry on no map with a walk: still on no map');
  must(J(S.placesOn({ quests: {}, places: [{ who: 'a', at: 'yard#post', when: 'never-set', face: 'keep' }, { who: 'a', at: 'yard#corner' }] }, 'yard', st)) === J([{ who: 'a', spot: 'corner', facing: 'down', pose: null }]), 'the first true entry is the one read: a false entry\'s face is not taken');
  // ---- the imports of core/story.js are those of before
  const src = fs.readFileSync(path.resolve('core/story.js'), 'utf8');
  const imports = [...src.matchAll(/^import .* from '([^']+)';/gm)].map((m) => m[1]).sort();
  must(J(imports) === J(['./cond.js', './state.js']), `core/story.js imports only ./cond.js and ./state.js, as before (got ${J(imports)})`);
} catch (e) { failed++; console.log(`FAIL step-941: threw ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' ') : e}`); }
console.log(failed ? `step-941: ${failed} check(s) failed` : 'step-941: all checks pass');
process.exit(failed ? 1 : 0);
