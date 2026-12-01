# R2 schema check: review 1

Cold review of DESIGN.md draft 1 against the working tree on `game-folder`, 1 Dec. 0 blockers, 6 should-fix, 4 nits.
I re-ran the walk: P.json gives 344 commands and 0 warnings, S.json gives 10 and 0. That part holds.

## Findings

1. **should-fix: the trigger claim is wrong, and the real behaviour is worse.** "`story.js:354` throws on an unknown trigger
   kind" is true only of the *caller's* `kind` argument (`core/story.js:352-355`). A pack trigger with an unknown `on` is never
   matched (`:361 if (t.on !== kind) continue`). It is silently dead, with no throw. **Fix:** say so in "What and why". It is the
   strongest case for R2: this fault is never seen at all, not even in play.

2. **should-fix: the walk misses the gates' scripts.** D2 copies the compiler's `_scripts` (`emit_engine.py:2104-2127`), which
   does not visit `gates[].do`. CinderKing's pack has one: the east gate's `[{cover: "ch1"}, {set-flag: "left-for-thornwood"}]`,
   which the walk runs through `gateSteps` (`systems/walk.js:14-16, 453`). The "344 commands" figure leaves those two out
   (346 with them). **Fix:** add `gates[].do` to D2's list and to step 1's `faults` cases. Note it for the compiler too (a
   one-line machine-tool fix).

3. **should-fix: the drift test fails on its first run as written.** "Every schema command has a runner handler": `if` and
   `run` are not handlers. The runner handles them itself (`systems/runner.js:26-29`), and `buildHandlers`
   (`main.js:59-209`) has neither. Also, "the engine's lists in `story.js:353`, `tiled.js` and the `open` handler" are an inline
   array, a `switch` and an if-chain (`main.js:180-196`), so there is nothing exported to compare. **Fix:** name `if`, `run` and
   `choice` as runner built-ins. Have the test probe instead of reading source: call `triggersFor` with each kind, `parseMap`
   with each object type, and the `open` handler on a stand-in engine with each page, and expect no "unknown" throw.
   Otherwise export the three lists.

4. **should-fix: the Tuxemon warning is cited as "heeded", but the design does what it warns against.** tuxemon.md:667-670
   says: "On a handheld, ship prebuilt, prevalidated packs and do no schema work at runtime." R2 adds schema work at runtime.
   **Fix:** state it as a departure, with the reason (5.5 ms, one pass, and packs written by hand that skip the compiler), the
   way the behaviour-pieces design owns its departure. Or offer the alternative in the questions: check in `build.mjs` and
   `data-check.mjs` only, with the runtime check on only in the dev page.

5. **should-fix: steps 4 and 5 have browser tests.** The card steps are Node tests with no browser
   (`sprints/cards/v2-later-first/00-OVERVIEW.md`, "The test"). **Fix:** put the console lines in a pure
   `reportWarnings(list, log, show)` in `schema-check.js` (step 1, tested in Node). Step 4 then only wires it. Test step 5 with
   a stand-in `window` and engine in Node, calling `installHook`. Move the browser checks to the after-landing suite lines.

6. **should-fix: "Same-file cards" lists too little.** Step 6 (`test/data-check.mjs`) is also touched by R4a step 4. Step 4
   (`main.js`) is also touched by R4b step 6. The schema file's `note` (after landing) is also touched by R3 step 4 and R4a step 4.
   **Fix:** list them, and say R2 lands first (as R3 Q4 and the backlog assume).

7. **nit: D1 must not add a key without opts.** `content.warnings` must be absent, not `[]`, when no `opts` are given, or the
   step 2 `same` check (deep-equal to today's result) fails. Say which.

8. **nit: question 3's alternative is argued wrongly.** "The compiler would then accept a form it cannot parse": the compiler
   parses with `conds.py` first (`tools/story/conds.py:13`, no `chapter:<id>`), so it would still refuse the form. The
   alias in option A also hides an engine form (`cond.js:22-23`) under another form's name. **Fix:** prefer listing
   `in-chapter` in the schema, as the engine names it.

9. **nit: "(scratch walk, 1 Dec)" cannot be reproduced.** Let step 1's `clean` test print the counts, and cite that.

10. **nit: R1b.** Paths say `game-v2/`. Add the behaviour-pieces design's line ("after R1b read the engine folder's new
    name"), because R1b lands first.
