# R5 (sample chapter 2), review 2: the built change, fresh reviewer

2 Dec 2026. Commits 859a499, fa002d3, 6e521b3, aa23467 (merge e88592d) on `second-refactor`, read against DESIGN.md (draft 2)
and the record's 15 deviations.

What I ran (read-only): `compile.py S` and `compile.py S2` with `--out` to a scratch folder: both byte-identical to the
committed packs, 0 errors, 0 warnings. `compile.py P --content cinderking`: byte-identical to `cinderking/data/story/P.json`.
`data-check.mjs --content game-v2/test/sample-game`: all good (3 maps, 2 way lines). `python3 -m unittest` in tools/story/tests:
227 OK. `node tests/run.mjs --v2 --only lift.sample`: 4 pass (data, compile, play, chapter2: 14 steps).

Checked and found sound: the four commits change nothing under `cinderking/` or the engine (diff name list). The `sets`
addition (`emit_engine.py:323-325`, `:341-352`) refuses a non-talk step, an out-of-range step, a non-string or empty value
and an undeclared flag, and puts `set-flag` after the reward and before `quest done` as D4 says. The maps match the scripts:
hall door `stairs` 11,4 is `D` in hall-walk.txt and out 11,5 is walkable; lamp door 7,6 out 6,6, `keeper` 5,4 (the lamp
above it, so `facing: up` faces it), `locker` 1,2; yard `flask` 7,3 is beside the boat (yard2.json 8-9,2-3) and off the
zone. The door/spot name clash in deviation 1 is right. Things are solid by default (`core/story.js:95`), so step 1b's
"cell free" check is real. Later-pack talks and places go first (`core/content.js:181-210`), so Wren moves only once the
quest is on (in the yard). No line is repeated across S, S2, the shut lines and the new item (checked with a script); no
thought instructs. No soft-lock found: the flag is set on the last talk, the stair opens on it, the trigger is guarded and
`once`, the flask shows only at stage 0 and once, the locker is not re-lootable (`not:used:lamp-locker`).

## Findings

1. **should-fix: deviation 8's reason is wrong, and the end of the chapter is contradicted on screen.**
   Evidence: the record (`docs/design-records/sample-chapter-2.md`, deviation 8) says a lit lamp needs "a map patch or a
   light" and so engine work, which R5 forbids. But both are pack data the engine already reads: `patches`
   (`game-v2/core/story.js:263-275`, `patchesOn`, used by P.json's `east-gate-open`) and `lights` (P.json's `storm`
   overlays). S2.json already carries empty `"patches": []` and `"lights": []`. Failure: the player hears "There. She burns
   again, and the ships will see her tonight." and, on every later talk, "It sounds calmer with the lamp lit." (S2.json
   talks) while the painted lamp beside Wren stays dark. That is the chapter's payoff.
   Fix: correct the reason to the real one, "it needs a new picture, and R5 makes no new art but the map". Then either add
   a `patches` entry on `sample-lamp` when `done:sample-lamp` (a small lit-lamp crop, which needs the author's go for the
   art), or soften the two lines so they do not say the lamp is lit on screen.

2. **nit: Wren says there is no oil in a room painted with oil cans.**
   Evidence: `board/designs/sample-coast/lamp.json:9` (`"oil cans"` at 1,6), the PROVENANCE row ("oil cans"), and the
   picture's bottom-left; Wren's stage-0 line in `sheets/S2.json` reads "The lamp went out at dusk and I have no oil up
   here." Failure: a player who looks round the room sees cans of oil two cells from her.
   Fix: reword, e.g. "The lamp went out at dusk and every can up here is dry. My flask is down by the boat." Recompile S2.

3. **nit: the stair opens before the chapter's opening thought, so the thought can arrive as old news.**
   Evidence: hall door `until: parcel-delivered` (`write_tmj.py`, sample-hall; per D2), while the thought and the quest
   start only on entering the shore (`sheets/S2.json` trigger `s2-dark-lamp`). Failure: after Wren's last talk the player
   walks up the stair and finds the dark lamp room, with no Wren and nothing to do but the locker. They come back down, and
   Wren in the hall still says "The lighthouse is quiet again. Thank you, Tamsin." Only on stepping outside does Tamsin
   think "It is never dark". This is not a soft-lock. It follows the design and is not recorded as a known effect.
   Fix: record it as accepted in the record, or open the stair on the quest instead. A condition has no "or", so that
   needs either two `until`-less ways or `until: "not:..."` on a flag the trigger sets. The simplest is to accept and note it.

4. **nit: the stage-1 journal line knows something Tamsin does not.**
   Evidence: the flask is shown from stage 0 (`S2.json` things, `show: stage:sample-lamp:0-0`), 3 cells from the shore door.
   So the usual path is: thought, flask, journal "I have the oil flask. Keeper Wren is up in the lamp room." This happens
   before Tamsin has seen or heard that Wren went up. Chapter 1's matching line comes after Wren gave the errand, so it does
   not have this problem.
   Fix: e.g. "I have the oil flask. The keeper will want it for the lamp." (no instruction, no knowledge she lacks).

5. **nit (test): `lift.sample.play` is described as proving "no leak into chapter 1", but it asserts nothing about a leak.**
   Evidence: `tests/v2-status.json` (`lift.sample.play.what`: "with its chapter 2 listed (no leak into chapter 1 ...)")
   against `tests/lift.mjs:472-495`. The body is the unchanged chapter-1 play plus save/Continue, with no check of the flag,
   the stair, the flask or Wren's S2 talk. The leak checks live in `lift.sample.chapter2` steps 1 and 1b. Failure: if
   lift.sample.chapter2 is skipped or retired, nothing named "play" catches a chapter-2 leak.
   Fix: either reword the status line ("runs with chapter 2 listed; the leak checks are lift.sample.chapter2's 1 and 1b"),
   or add one cheap assertion to play's step 6 or 7: `parcel-delivered` is set only after the last talk and S2's quest is
   `null`.

6. **nit (test): nothing checks that the shore thought plays only once.**
   Evidence: `lift.sample.chapter2` step 4 (`tests/lift.mjs`, "back in the hall ... up the stair") never re-enters the
   yard after step 3. The house rule is that the player never sees the same line twice, and the trigger's `once` and
   `not:active`/`not:done` guards (S2.json `triggers[0]`) are not exercised.
   Fix: after step 6 (or between 3 and 4), go through the hall door and back out once, and assert `readTalk` returns no
   page that contains `thought`.

7. **nit (test): step 7's Continue checks the map, not the cell.**
   Evidence: `lift.sample.chapter2` step 7 checks `(await pos(t)).map === lamp` only. `lift.sample.play` step 7 compares
   map, x and y with the position before saving. Failure: a Continue that puts the hero on the lamp room's door cell or
   start would pass.
   Fix: read `pos(t)` before `t.menu('Save')` and compare x and y as play's step 7 does.

No blocker. The compiler addition, the maps, the story logic and CinderKing's bytes are sound. Deviations 1-7 and 9-15
are justified.

**Verdict:** approve. Fix finding 1 (the record's wording at least) before R5 is closed; 2-7 are optional polish.
