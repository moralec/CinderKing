# R4a and R4b behaviour pieces: review 1

Cold review of DESIGN.md draft 1 against the working tree on `game-folder`, 1 Dec. 3 blockers, 8 should-fix, 5 nits.
Confirmed: 7 containers (6 CinderKing, 1 sample). All share one compiled shape (`P.json`, `S.json` things), so D3's
"expand to today's script" is sound. The emit_engine line references hold. `walk.js:273-349` is the talk, and
`box-open.png` exists in `cinderking/assets/containers/`.

## Blockers

1. **R4a: the compiler does much more with `says` than "three readers" (D5).** Once a container has `is` and no `says`:
   - `validate` refuses it: `emit_engine.py:2557` allows only `id, at, sprite, sprite_used, show, solid, says` and needs `says`.
   - `mark()` (`:1986-2036`) puts a later chapter's `begins` flag on each `says[].when`. A later chapter's container would then
     answer before its chapter begins. That breaks the V2LP hand-over, which R5 exists to prove.
   - Several checks stop seeing the container's words and commands. The line list (`:2211`, which the "no repeated lines"
     check and the fit checks `:2673`, `:2719` read) loses `look`. `_scripts` / `_all_conditions` (`:2117-2123`, `:2160`) lose
     `emptied`, so `containers-taught` and the `pellas-knight` moves become unseen writes. The once-ids lint (`:2322-2325`)
     loses the loot id.

   **Fix:** D5 should list each of these. Simplest: one Python `container_entry(thing)`, the twin of `container.js`, which
   every walk expands through. `mark()` then puts the flag on a `container.when` (or on the thing's `show` plus a `when` the
   piece honours). Add a golden test that a marked later-pack container stays silent before `begins`.

2. **R4b: every refresh puts a wanderer back on its spot.** `walk.refresh` calls `actors.setPlaces` after every script, talk and
   look (`walk.js:72-79, 129`). `setPlaces` calls `put` with the pack's spot and facing (`actors.js:124-139`). So after talking
   to Wren she jumps home. D7 says this happens only on entering the map. **Fix:** step 4 or 5. `refresh` gives the places to
   `people.js`, which calls `put` only for a person who is new on the map, or whose place entry changed.

3. **R4b: the sample wanderer, as written, breaks the suite that the design says gives the baseline.**
   - Wren stands in the **hall**, not the yard (`S.json` places: `sample-hall#keeper`). D9 is wrong.
   - `lift.sample` step 2 faces Wren's *pack* spot and presses A (`tests/lift.mjs:393, 418`).
   - The hook's `places` reports the pack spot, not where she stands (`hook.js:209-223`).
   - `idle` is true while she steps, because the walk mode is not busy (`hook.js:28-40`), so the sample's screenshots can catch
     her mid-step.

   **Fix:** put the wander zone in the hall (a new zone name, not `tide-pools`, which `encounterFor` reads). The hook's `places`
   then reads the live positions from `actors`, `idle` is false while a wanderer steps, and `lift.sample` finds her through the
   hook. Name these three files in "Then, not a card".

## Should-fix

4. **The same-file statement is wrong.** "R3 also changes `story.js`": it does not (R3 D4). R3 step 3 and R4b step 5 both
   change **`walk.js`**. `data-check.mjs` is shared with R2 step 6. `main.js` is shared with R2 step 4. `schema.json` is shared
   with R3 step 4 (and its `note` with R2). **Fix:** correct the list. The order is R2, R3, R4a, R4b.

5. **`lift.sample` and `storytree.py` read `says` (R4a).** `tests/lift.mjs:396-397, 430` finds the chest as the thing whose
   `says` opens loot, and reads its items there. `tools/story/storytree.py:214` walks `says` too. Both break when S and P are
   recompiled. **Fix:** list them in R4a's "Then, not a card".

6. **The boundary check does not read the new folder.** `engineFiles` scans `core`, `systems`, `pages`, `gfx`
   (`tests/lift.mjs:126-127`). `game-v2/behaviours/` would never be checked for game names. **Fix:** add it to the list
   (after landing). Or put the pieces under `core/` and `systems/`, which also settles finding 7.

7. **Layering and lookup by name are unclear.** If `core/story.js` (pure) imports `behaviours/index.js`, it also pulls in
   `talk.js` and `wander.js`, which need the engine. Only `container` is ever found through `is`: talk and wander are chosen by
   place fields, not by name. So D1's "one table" covers one piece. "An unknown name stops the load" has no load-time home
   either: `entryFor` runs on A. **Fix:** keep the pure `container.entry` reachable from core without the engine-facing pieces.
   Check `is` names at load (in `content.js`, or in R2's `schema-check.js`) and in `data-check.mjs`. Say plainly that talk and
   wander are not looked up by name.

8. **`talkTo(engine, who)` is missing what the talk needs.** The moved code calls `afterScript()` three times and sets
   `firstPending` (`walk.js:103-132, 285, 291, 299, 333, 348`). Both live inside `createWalk`. **Fix:** give it in the signature
   (`talkTo(engine, who, {afterScript, first})`). Record those calls in step 1's recorded list too.

9. **R2's check will not see `container.emptied` or `look`.** D8: "when R2 has landed, the engine's load check reads them
   too". No R4 step changes `core/schema-check.js`, and R2 walks only `says`. **Fix:** add a step: `checkPack` walks
   `container.emptied` as a script, and checks the `behaviours` fields.

10. **Two steps touch two files each:** R4a step 4 (`schema.json` + `data-check.mjs`) and R4b step 6 (`main.js` +
    `schema.json`). Split each into two steps.

11. **The compiler refuses the new place fields (R4b).** `emit_engine.py:2502` allows only `who, when, at, facing, pose`. The
    sample is compiled from its sources, so Wren's `walk` needs that check and the sheet reader extended. List it with the
    after-card work.

12. **The wanderer can race the hero.** `walk.busy()` is false between two steps of a held arrow. The hero's press checks
    `actors.at(tx, ty)` (`walk.js:497`) while a wanderer may be starting into the same cell. Scripts run from outside the walk
    (the hook's actions, the New-game start) do not set it either. **Fix:** `people.js` reserves the target cell when a step
    starts, and waits on `walk.busy() || runner.running()`. Name the wanderers' seed (for example, from the map and the
    person's id) so the suite repeats.

## Nits

13. `placesOn` is at `story.js:110-133`, not 113-136. `entryFor` is at 141-150.
14. D2 defaults `mood` to `"calm"` in engine code. That is a word from the game's cast. Make `mood` needed, or take the cast's
    first mood. Do the same for `who` (default the cast's hero id, as the compiler's `$hero` does).
15. The pieces must leave out the `if not:searched` block when `look` is empty (`emit_engine.py:713-714`), and the `if used`
    block when `emptied` is empty. Name both in D3. Step 1's deep-equal catches it, but the writer should know.
16. `behaviours/talk.js` beside `systems/talk.js` (the talk box, `engine.talk`) will be confused. Name it `converse.js` or
    `talk-flow.js`.
17. R4a's visible change, the opened chest, could be had today by copying the kind's `sprite_used` at `emit_engine.py:1588`.
    It shows the picture on the handheld, but it does not exercise the piece. Say so, so nobody reads the handheld test as proof
    of the piece.
