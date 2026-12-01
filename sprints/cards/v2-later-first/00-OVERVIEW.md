# Card V2LP: later packs first in the first-true lists (step 927)

Engine rework, Half 2 (the compiler for any game), phase 4b: "Chapters hand over: the card"
(docs/designs/compiler-any-game/design.md, "The card", "The order" and Appendix B; approved 1 Dec, record
docs/design-records/compiler-any-game.md). The one engine card of Half 2.

**Why.** A later chapter must be able to take over from an earlier one (P9, G11, answer 2a): where two chapters give the same person,
door, map or quest something, the later chapter's entry wins while its condition holds, and the earlier chapter's entry answers
otherwise. The engine takes the first true entry from six lists (`core/story.js`), and joins packs with the later pack's entries
last (`core/content.js`, `_mergePacks`), so today a later chapter's talk or place is never reached. The story compiler already does
its half (phase 4a): every entry of a later pack carries the chapter's `begins` flag. This card does the engine's half.

| step | files | what |
|---|---|---|
| 927 | `core/content.js` | `_mergePacks`: a list `FIRST_TRUE = ['places', 'journal', 'locks', 'lights', 'encounters']`; for a key in it the later pack's entries go ahead of what is joined so far, in their own order; in the `talks` branch a person's talks from the later pack go ahead of the joined ones. Every other list (`things`, `triggers`, `gates`, `patches`, any new key), `flags`, the keyed objects (`from` among them), `start` and the repeated-id errors stay as they are. `begins` is not read |

**Queue after V2NS has landed** and its `after-landing.patch` is committed (both change `core/content.js`: the cards-same-file
rule). That is so since d1a980f; no Half 1 card is open. The main checkout must be on the branch `compiler-any-game` when the card
lands: the pipeline commits on whatever branch is checked out (`sprints/v2pipe.sh`).

**The test:** `tests/step-927.mjs` (Node, no browser), run from the build folder as `node plans/v2-later-first/tests/step-927.mjs`.
On the sample game's data (`test/sample-game/`) with a second and a third pack made in the test, and on the build's own data
(CinderKing's) with the compiled stub Chapter 1 as the second pack. Its checks, by the names of the design's Appendix B:

| check | passes when |
|---|---|
| `one-pack` | with one pack, `content.pack` equals the pack file, for the sample game and for `data/story/P.json` |
| `talks.later-first` | a person with talks in two packs: the second pack's, then the first's |
| `lists.later-first` | `places`, `journal`, `locks`, `lights`, `encounters`: the second pack's entries first, each pack's own order kept |
| `lists.kept` | `things`, `triggers`, `gates`, `patches`: the first pack's, then the second's; `flags` joined, none twice; `start`, `chapter`, `title` the first pack's |
| `three-packs` | third, second, first in each of the six first-true lists; the other lists first, second, third |
| `pick.before` | with no `begins` flag in the state, `talkFor`, `placesOn`, `lockFor`, `lightFor`, `encounterFor` and `journal().now` give the first pack's answer |
| `pick.after` | with the flag, each gives the second pack's answer |
| `pick.fallback` | with the flag, and the second pack's entry held false by its own condition, the first pack's answer |
| `gate.to` | an exit with a gate in both packs, the second with no `to`: the first gate entry of that exit still has the `to` |
| `errors.same` | a thing id and a quest id that repeat an earlier pack's: the same `ContentError`, naming the later file |
| `from.joined` | the build's data with `assets/C1.json` as the second pack loads, and the joined `from` is the first pack's `sheet`, `script`, `vocab` and one more key, `C1`; a second pack whose `from` has the first pack's three keys still throws |
| `untouched` | what `getJson` gave is not changed; a `packs` entry with `begins` loads the same as one without |
| `saves` | the build's data with `assets/C1.json`, and the copies of kept saves 7 and 8: both read with nothing dropped. On 7 (the flag is not set) Pella's talk, her place, the light and the journal line are the Prologue's, and the stub's notice has no picture, is not solid and has no entry. On 8 (the flag is set) they are the stub's, and the notice is there |

**Assets** (`assets/`): `P-7-road-open.json` and `P-8-end.json` are copies of `tests/saves/` (the runner's build has no
`tests/saves/`; the precedent is `sprints/cards/v2-save-key/assets/P-6-morning.json`). `C1.json` is the stub Chapter 1 as the story
compiler wrote it (`python3 tools/story/tests/stub.py <tmp>`, then `<tmp>/out/C1.json`, at commit 7688355): it carries the
compiler's marks and its `from` under `C1`; nothing in it is written by hand. If the stub's sources change, compile it again and
copy it here.

**Fail, then pass** (run 1 Dec on a scratch copy of `game-v2/` with `sprints/cards/v2-*` copied in as `plans/`, as the pipeline
does): step 927 FAILS on the tree as it is (`talks.later-first`, `lists.later-first` for all five lists, `three-packs`, `pick.after`,
the second half of `pick.fallback`, and `saves` on kept save 8: Pella's talk, her place and the journal line are still the
Prologue's) and PASSES with the reference (`later-first.diff`). `one-pack`, `lists.kept`, `gate.to`, `errors.same`, `from.joined` and
`untouched` pass before and after: they are there so that the card cannot break them.

**The older test it breaks, and the repair** (run 1 Dec: the reference against every landed card's step tests that are not in
`sprints/v2-superseded.txt`, and every `game-v2/test/review/r*.mjs`, as `sprints/v2pipe.sh` runs them):

227 tests in all: 175 step tests (the 174 of the 73 landed cards, and step 927) and 52 review tests. On the tree as it is, every one
passes but step 927. With the reference, every one passes but one:

| test | breaks because | repair (in `after-landing.patch`) |
|---|---|---|
| `sprints/cards/v2-packs/tests/step-868.mjs:31` | it expects a person's talks joined with the later pack's last: `[...P.talks[person], P.talks[person][0]]` ("talks: one person's talks in two chapters join (elder-maren)") | expect `[P.talks[person][0], ...P.talks[person]]`, and the message says "the later chapter's first" |

With the patch, step 868 passes on the reference tree (and so do step 927 and step 869, which V2NS's own patch also touched: the two
patches change different lines). No review test breaks. Nothing is retired, so `sprints/v2-superseded.txt` and
`tests/RETIRED-PINS.md` do not change. The other lists step 868 checks (`things`, `triggers`, `flags`, `quests`, `texts`, `start`,
a key only the later pack has) are joined as before and pass unchanged.

**After landing (Claude)**, in the same session: `patch -p1 < sprints/cards/v2-later-first/after-landing.patch` from the repository
root; then step 868, step 927, every landed step test and the review tests; the byte gate
(`cd tools/story/tests && python3 -m unittest test_gate`); and `node tests/run.mjs --v2 --game game-v2 --only story,lift`. The patched
test is one commit, the next after the pipeline's. In its own run the pipeline prints one line, `FAIL plans/v2-packs/tests/step-868.mjs`;
that line is expected, and the pipeline does not stop on it.

**The queue entry** (not queued by this commit; add it to `sprints/queue.json`, commit that file, check that
`git -C ~/Work/CinderKing branch --show-current` prints `compiler-any-game`, then write the marker `sprints/ready/V2LP`):

```json
{"round": "V2LP", "folder": "v2-later-first", "theme": "engine-v2", "steps": [927], "needs": ["V2NS"],
 "check": "node plans/v2-later-first/tests/step-927.mjs", "cap": 90, "retries": 0, "stop_on_fail": true,
 "start_dir": "/home/moralec/Work/CinderKing/game-v2"}
```
