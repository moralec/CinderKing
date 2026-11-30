# Card V2HC: the condition word `hurt` (step 905)

The author, 30 Nov: "If he approaches Pella with < full HP she should offer a cider ... that heals him. Some encouragement." The
story needs to ask "is the hero hurt?"; today no condition can. This card adds one word to the condition list (the rule agreed 30
Nov: words are only ever added, never changed): `hurt` is true when the hero's HP is below their max HP. `not:hurt` works through the
existing `not:` form. The data (a Pella notice `when: active:cellar-rats hurt`, `heal: full`) is written by Claude after landing.

| step | file | what |
|---|---|---|
| 905 | `core/cond.js` | `parse('hurt')` gives `{form: 'hurt'}`; a new export `setHeroMax(fn)`; `evaluate` case `hurt`: hp below `fn(state)` |

**Why a function set once, not a new argument.** `cond(when, state, quests)` has no content, and the max HP is derived from the rules
(`core/hero.js` `derive(hero, items, rules).maxHp`). Passing the content would change all 17 callers (core/story.js, systems/runner.js
through main.js). Instead main.js gives cond.js one function after the content loads; cond calls it with the state it was given, so
a loaded save (which replaces `engine.state`) is read as it is. Until it is set, `hurt` is false, which is what the unit tests and
the stand-in engines get.

**After landing (Claude, main.js):** `main.diff`, three lines: import `setHeroMax` and `derive`, and
`setHeroMax((s) => derive(s.hero, engine.content.items, engine.content.srd.rules).maxHp);` before the systems are made. The compiler's
condition list (`tools/story/emit_engine.py` VOCAB_DEFAULT "conditions") gains `hurt` at the same time.

**Note:** `hurt` was a valid plain flag name before (it matched the flag pattern). No pack, flags.json entry or test uses a flag
called `hurt` (the trigger kind `"on": "hurt"` is not a condition and is unaffected).

**Test:** `tests/step-905.mjs` (Node, unit level: parse, setHeroMax, full / below max / null hp, not:, lists, a flag named hurt, the
state handed to the function, and derive's real max HP for Rowan). FAILS on the current tree (`hurt` parses as a flag; no
setHeroMax) and PASSES with the reference.
