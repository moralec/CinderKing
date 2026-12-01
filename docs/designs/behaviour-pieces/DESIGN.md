# R4a and R4b: behaviours as pieces (containers, then people)

Draft 2, 1 Dec 2026, after review 1 (`review-1.md`: 3 blockers, 8 should-fix, 5 nits) and three findings from the R5 drafter
(docs/designs/sample-chapter-2/DESIGN.md). Each is answered in docs/design-records/behaviour-pieces.md. Steps R4a and R4b of the
second refactor (docs/BACKLOG.md). Paths say `game-v2/`; after R1b, read the engine folder's new name. Line numbers are today's
(branch `game-folder`).

**The rule this draft follows** (the author, 1 Dec): every fork is decided by what Solarus or Tuxemon does. Where the two differ,
the simpler one for a data-only game folder wins, and each decision names what it copies.

## What and why

R5 writes the sample game's second chapter from its game folder alone. Two things it needs cannot be written as plain data today.

- **A container has no name of its own.** Three compiler readers each write the same script by hand: `cellar()`
  (`tools/story/emit_engine.py:726-731`), `keepsakes()` (`:1494-1508`) and `containers()` for a kind with `loot`
  (`:1590-1599`). The script is: while `not:used:<id>`, say the look once (flag `searched-<id>`), then
  `{open: loot, with: {id, title, items}}`. A keepsake adds its rewards after that, under `if used:<id>`. There are 7 such things:
  6 in CinderKing, 1 in the sample game. All have this one compiled shape (review 1 checked).
- **A person can only stand.** `placesOn` (`core/story.js:110-133`) gives a spot and a facing. Walking happens only inside a
  script. A on anyone turns them to face the hero (`systems/walk.js:278-281`). The whole talk is 75 lines inside the A handler
  (`:273-349`).

**R4a makes the container a named piece of the game's sources, which the compiler expands. R4b makes facing and wandering engine
pieces, chosen by fields on a place.**

## What it copies, and how the rule decided each fork

| Fork | Solarus | Tuxemon | Taken |
|---|---|---|---|
| Container: engine piece, or expanded at build time? | `chest` is a built-in entity configured by fields (solarus.md:216-226, `EntityData.cpp:113-128`) | a behaviour is a short name that expands into plain conditions and actions (`talk.py`, tuxemon.md:288-297); the study advises expanding in the compiler (tuxemon.md:624-626) | **Tuxemon, expanded by the compiler.** Solarus's field list is copied for the piece's fields. This is the simpler choice: the engine is unchanged, and every compiler check still sees the container's words and commands (review 1, blocker 1) |
| How a person faces when spoken to | NPC `subtype`: 1 = a person, who turns to the hero; 0 = a thing, which does not (solarus.md:258) | `talk` acts `char_face <npc>,player` first | **Solarus's two values**, as a place field `face` |
| Wandering | built-in random movement on an NPC | `char_wander` (tuxemon.md:322) | **Tuxemon's `char_wander`**, as a place field `walk: {wander: <zone>}` |
| Live position against spawn point | the map file creates an entity at its spot when the map loads; after that its position is its own, until the map loads again | `create_npc` makes the NPC at map load; `char_wander` moves the live NPC; the save holds no map objects (tuxemon.md:616-618) | **Both agree.** A place is a spawn point. A wanderer keeps its live cell until the map is entered again, or until its place entry changes (blocker 2) |
| Patrol routes | path movement | `char_patrol` | **Not now.** No chapter and not R5 asks for one. It would be a second field on the same `walk` |
| Proof without changing a game | a testing quest with one small map per case (solarus.md:496-505) | `test_folder_maps_tmx.py` loads every map | **Solarus's testing quest**: a scratch game folder made by the test (blocker 3) |

## Decisions

- **D1. R4a is a compiler piece, not an engine piece.** New file `tools/story/pieces.py` with
  `container_entry(id, look, who, mood, title, items, emptied)`. It returns exactly the `says` entry the compiler writes today:
  - it leaves out the `if not:searched-<id>` block when `look` is empty (`:713-714`);
  - it leaves out the `if used:<id>` block when `emptied` is empty.

  The three readers call it. Nothing else in the compiler changes. `validate`, `mark()`, the line list, `_scripts`, the once-ids
  lint and the fit checks still see an ordinary `says`. **No engine file changes for containers.**
- **D2. The name in the sources.** In a kind (`story/kinds.json`), `"is": "container"` replaces `"loot": true`. `kinds.py` takes
  `is`, refuses an unknown name, and refuses the old `loot` with a message naming its new form. A kind may give `sprite_used` (the
  opened picture), which is copied onto the thing. That is what R5's locker needs. The cellar sections and the keepsakes table
  keep their own lines; they become containers through the same function. `who` and `mood` are needed arguments of the piece,
  with no default written in it. The readers pass what they pass today.
- **D3. The packs do not change, byte for byte.** CinderKing's `kinds.json` has no loot kind. The sample's `kinds.json` and the
  golden fixture change `loot: true` to `is: "container"`. P, S, both items files and the golden output compile to the committed
  bytes (`lift.compiler.gate`, `lift.sample.compile`, `test_kinds.py`). Because `says` is unchanged, `tests/lift.mjs:396-397, 430`
  (`lift.sample.play` finds the chest by `open: loot`) and `storytree.py:214` need no change. The save keys do not change either.
- **D4. The keepsake title comes from the table.** The compiler builds the title from English today (`"THE " + noun.upper()`,
  `emit_engine.py:1490-1492`). Both North Stars keep all text in data (Solarus `dialogs.dat`, Tuxemon `base.po`). So a `title`
  column is added to the keepsakes table, holding the four titles as they compile today. The bytes do not change.
- **D5. Facing (R4b).** A place entry may say `face`: `"hero"` (the default, as today) or `"keep"`. On A, a `keep` person does
  not turn. The talk flow moves, otherwise unchanged, from `walk.js` to a new `systems/converse.js`, as
  `talkTo(engine, who, {afterScript, first})`:
  - `afterScript` is the walk's own function. It is called where the moved code calls it today (`walk.js:291, 299, 333, 348`);
  - `first(kind, id)` sets the walk's `firstPending` (`:285`).

  The name `converse.js` keeps it apart from `systems/talk.js`, which is the talk box.
- **D6. Wandering (R4b).** A place entry may say `walk: {"wander": "<zone>"}`, naming a zone of that map (Tiled zones,
  `core/tiled.js:99-106`). A zone the encounters read may not be used (the data checker checks this). The rules:
  - **Where a wanderer may step.** Only to a walkable, free cell inside the zone. Never onto a door or exit cell, never onto the
    hero's cell, never onto the hero's **next** cell, and never onto the cell the hero faces. While the hero walks,
    `actors.step` has already moved his `x, y` to his next cell (`actors.js:199`), so "the hero's cell" covers it. Nor does the
    wanderer step out of the cell the hero faces.
  - **No race with the hero.** The free-cell check and `actors.step` run in the same tick with no wait between them. The step
    sets the wanderer's cell at once, so that cell is reserved before any other check runs. The hero's press does the same at
    `walk.js:497`.
  - **When a wanderer may not step.** While `engine.walk.busy()` or `engine.runner.running()` is true, and while the input's top
    mode is not the walk. That covers a page, a talk, a script started by the hook, and New game.
  - A on a wanderer waits for the step in progress to end (`people.settle(who)`), then talks.
  - **Timing.** The pause between steps is drawn from `cast.json` `wander.pause_ms: [min, max]`. The step time is `config.js`
    `WALK_MS`. No number is written in the code.
  - **The seed.** Each wanderer gets `makeRng(seedFor(mapId, who))`, never `engine.rng`. `seedFor` is the 32-bit FNV-1a hash
    of the text `<map id>#<who>`, in `core/wander.js`. Battle rolls do not change, and a run repeats.
- **D7. A place is a spawn point (blocker 2).** `walk.refresh` hands the places to `people.apply(list)` in place of
  `actors.setPlaces`. `people.js` remembers the entry it last applied for each person.
  - **A standing person** (no `walk`) is put as `setPlaces` puts them today, on every refresh, so CinderKing looks the same. That
    includes turning back to the place's facing after a talk.
  - **A wanderer** is put only when new on the map, when their place entry differs from the last one applied, or on entering
    the map. Otherwise they keep their live cell and facing.
  - A person with no true entry is removed, as today.
  - Where a wanderer stands is not saved.

  `actors.js` stays drawing only, as its header says.
- **D8. Layers and the boundary.** The pure deciding of a step goes in `core/wander.js`: no engine, a Node test. The clock loop
  goes in `systems/people.js` and the talk in `systems/converse.js`. No new folder is made, so the boundary scan
  (`tests/lift.mjs:126-127`: `core`, `systems`, `pages`, `gfx`) already reads every new file. `core/story.js` imports nothing new:
  `placesOn` only passes `face` and `walk` through. Nothing is looked up by name at run time. `face` and `walk` are fields with
  fixed values, checked by the compiler and the data checker.
- **D9. Schema and checks.** `core/schema.json` gains:
  - the place fields `face` (`hero|keep`, default `hero`) and `walk` (`{wander: zone}`);
  - `cast.json` `wander`.

  The data checker reads them. R2's `schema-check.js` walks scripts and conditions only, and neither field holds a script, so it
  needs no step. The compiler's place check (`emit_engine.py:2502`) accepts `face` and `walk`, with the same values and with the
  zone checked against the map. The setup's places are already copied as written (`:569`), so `face` and `walk` reach the pack
  (R5 drafter, finding 2).
- **D10. What anyone sees: nothing new.** No CinderKing or sample place gets `walk`. R5 gives Wren `face: keep` and nobody a
  wander (R5 Q4). Wandering is proven by Node tests and by one suite test on a scratch game folder (below). It is not proven by
  changing the sample. The hook (`hook.js:209-223`) reports places from the pack. For a standing person that is the cell they
  stand on, so `lift.sample` is unchanged. The scratch test reads live cells through a new hook read, `where(who)`.

## R4a: no card (Claude, on its own branch)

| # | File | What | Proof |
|---|---|---|---|
| 1 | `tools/story/pieces.py` (new) | `container_entry` (D1) | a unit test: the 7 things' `says[0]` from the committed packs equal `container_entry` of their fields; empty `look` and empty `emptied` leave their blocks out |
| 2 | `tools/story/emit_engine.py` | the three readers call it | P, S and golden compile to the committed bytes |
| 3 | `tools/story/kinds.py` | `is`, `sprite_used`; `loot` refused with its new form (D2) | `test_kinds.py`, plus cases for each refusal |
| 4 | sample `story/kinds.json`, golden `kinds.json` | `loot: true` becomes `is: "container"` | bytes unchanged |
| 5 | the keepsakes table, `emit_engine.py` | the `title` column (D4) | P unchanged, byte for byte |

## Card R4b (engine, one step per file), queued after R2 and R3

Order of the card chain: **R2, R3, then R4b** (R4a has no card). Files shared with earlier cards:
- `walk.js` (R3 step 3);
- `main.js`, `hook.js`, `data-check.mjs` (R2 steps 4-6);
- `schema.json` (R3 step 4, and R2's `note`).

R3 does not change `story.js`.

| Step | File | What | The step test checks |
|---|---|---|---|
| 1 | `core/wander.js` (new) | `seedFor`, `nextStep(me, zoneCells, isFree, heroCell, facedCell, rng)` (D6) | 10,000 steps never leave the zone, never land on a solid, door, exit, hero or faced cell, never leave the faced cell; boxed in gives none; same seed, same steps; `seedFor` of two texts as fixed numbers |
| 2 | `core/story.js` | `placesOn` passes `face` (default `"hero"`) and `walk` (default `null`) | both packs: every place as before, plus the two defaults |
| 3 | `systems/converse.js` (new) | `talkTo(engine, who, {afterScript, first})`, the moved code plus `face` (D5) | with a stand-in engine, every talk of both packs makes the same calls (`talk.say`, `talk.choose`, runner, `afterScript`, `first`) as the old code; a recorded list is a card asset; `keep` leaves the facing |
| 4 | `systems/people.js` (new) | `apply`, the wander loop, `settle`, stop on leaving the map (D6, D7) | stand-in clock and actors: standing people are re-put on each `apply`; a wanderer is not; a changed entry re-puts; no step while busy, running or under a page; the pause lies in the range; `settle` resolves at the step's end |
| 5 | `systems/walk.js` | `refresh` calls `people.apply`; A on a person calls `settle`, then `talkTo` | r17, r21 and the walk fixture as before; A on a wanderer mid-step talks after the step |
| 6 | `main.js` | `engine.people`, made before the walk | both games boot to the same title screen |
| 7 | `hook.js` | `where(who)`; `idle` false while a wanderer is mid-step | `places` on both games as before; `where` gives the live cell |
| 8 | `core/schema.json` | `face`, `walk`, cast `wander` (D9) | it parses; the values are listed |
| 9 | `test/data-check.mjs` | checks the fields: zone on the map and not an encounter zone; `wander` in the cast when any place wanders | both games pass; each break fails, naming the place |

Then, not a card (Claude): `emit_engine.py:2502` accepts `face` and `walk` (D9). New suite test `lift.wander` in `tests/lift.mjs`.
It copies the sample folder into a scratch folder, adds a zone in the hall and `walk` on Wren's place, then plays in the browser:
- she moves within the zone;
- A on her talks;
- after the talk she is not sent home;
- leaving and re-entering puts her on her spot.

## How we know nothing that exists changed

- **R4a.** P, S, both items files and the golden compile byte for byte to the committed files. The engine is untouched, so the
  screen cannot change. Run the story tests and the suite.
- **R4b.**
  - Baseline taken on `main` after R3. The suite (`node tests/run.mjs --v2 --content cinderking`) must give the same results: the
    eight kept saves, `lift.sample`, the gates.
  - The review tests run as `v2pipe.sh` runs them, with no new FAIL. The ones that matter most: r17, r21, r22, r41/r42, r46, r51,
    r52.
  - Step 3's recorded calls prove the moved talk.
  - `ship/` may differ only in `game.js`.
- **Handheld** (R4b): CinderKing talk to Orwyn and Pella, open the cellar rack. It looks as before, at 60 fps.

## Risks

- **The talk move.** 75 lines leave `walk.js`. The safety net is the recorded calls and the review tests. The code is moved, not
  rewritten.
- **A standing person's re-put** stays on every refresh (D7). That is today's cost, kept on purpose.
- **Frame rate with wanderers.** Each wanderer costs one waiting loop, plus one redraw per frame while it steps, the same as a
  scripted `move`. No game has a wanderer yet, so the first chapter that adds one must be checked on the handheld.
- **R4b behind R2 and R3.** It shares four files with them. The card is written against the tree after they land.

## Decisions taken by the reference-engine rule

These replace draft 1's questions for the author.

1. **CinderKing wanderers now: none.** Neither engine's rule says. The data-only default is to add nothing until a chapter's beat
   sheet places one.
2. **Patrol routes: later** (Tuxemon `char_patrol`, Solarus path movement). No content needs one yet.
3. **The sample's opened chest picture: not in R4.** Neither engine needs it to prove a piece. R4a lets a kind give
   `sprite_used`, and R5's locker uses it with R5's own picture.
4. **The keepsake title: from data** (D4), as both engines keep text in data.
