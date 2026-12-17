// Review 122 (engine audit H8b, 15 Dec; page 6LJmPULdJrrxx4UPEszkzP: "4+ let's fix all"): the engine's words and the schema file's
// are the same. core/schema.json names what a script, a story and a map may say (the compiler checks the data against it); the code
// kept its own lists. Now story.js reads its trigger kinds from the schema; where a list is code for each word (the handlers, the
// effects, tiled.js's object kinds, the open command's pages) this test holds the code's words equal to the schema's, so a word
// added on one side only fails here. Node.
import fs from 'node:fs'; import path from 'node:path'; import { load, harness } from './_lib.mjs';
const T = harness('r122-words-from-schema');
const src = (f) => fs.readFileSync(path.resolve(f), 'utf8');
const S = JSON.parse(src('core/schema.json'));
const same = (a, b) => JSON.stringify([...new Set(a)].sort()) === JSON.stringify([...new Set(b)].sort());
const H = await load('systems/handlers.js'), R = await load('systems/runner.js'), E = await load('core/effects.js');
T.must(Array.isArray(R.RUNNER_WORDS) && Array.isArray(H.HELPERS), 'runner.js names its own words (RUNNER_WORDS), handlers.js its helpers (HELPERS)');
if (R.RUNNER_WORDS && H.HELPERS) {
  const keys = Object.keys(H.buildHandlers({ pages: {}, content: {}, state: {}, config: {} })).filter((k) => !H.HELPERS.includes(k));
  const words = [...keys, ...R.RUNNER_WORDS], cmds = Object.keys(S.commands);
  T.must(same(words, cmds), `the handlers' and the runner's words are the schema's commands (only in code: ${words.filter((w) => !cmds.includes(w))}; only in the schema: ${cmds.filter((w) => !words.includes(w))})`);
  const run = src('systems/runner.js');
  for (const w of R.RUNNER_WORDS) T.must(run.includes(`word === '${w}'`), `the runner plays "${w}" itself`);
}
T.must(E.EFFECTS.every((w) => S.commands[w]), `every effect word is a command of the schema (${E.EFFECTS})`);
const tiled = src('core/tiled.js');
const cases = [...tiled.matchAll(/case '([a-z-]+)':/g)].map((m) => m[1]);
T.must(same(cases, S.objects), `tiled.js reads the schema's object kinds (${cases} vs ${S.objects})`);
const opens = [...src('systems/handlers.js').matchAll(/step\.open === '([a-z-]+)'/g)].map((m) => m[1]);
T.must(same(opens, S.pages), `the open command opens the schema's pages (${opens} vs ${S.pages})`);
const story = src('core/story.js');
T.must(/schema\.triggers\.includes\(kind\)/.test(story) && !/\['enter', 'wear', 'win', 'level', 'hurt', 'reach'\]/.test(story), 'story.js reads its trigger kinds from the schema');
const St = await load('core/story.js');
const pack = { triggers: [], quests: {} };
T.must(T.throws(() => St.triggersFor(pack, 'sneeze', {}, { flags: {} }), /sneeze/), 'a trigger kind the schema lacks is refused');
for (const k of S.triggers) { let ok = true; try { St.triggersFor(pack, k, { map: 'm', x: 0, y: 0, cellOf: () => null }, { flags: {} }); } catch (e) { ok = !/unknown|kind/i.test(e.message); } T.must(ok, `the schema's trigger kind "${k}" is known`); }
T.end();
