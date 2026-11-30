# The engine-style rework: concept brief (brainstorm)

*   **Author:** Claude, for the author (Carlos)
*   **Date:** 2026-11-30
*   **Status:** Brainstorm, step 1 of the Elephant & Goldfish flow. **Superseded in part, 30 Nov:** after the design's
    review the author chose the smaller option, Alternative F ("lets take the smaller version now"). Section 3's
    recommendation (entities, kinds and parts) and section 5's phases are no longer the plan; they are kept as the record.
    The plan is [design.md](./design.md). Sections 1 and 2 (the evidence and the four shapes) still hold.
*   **The ask:** the author, 30 Nov: "Next session: Start wiring the game in an engine style like Unreal?" (`docs/BACKLOG.md` §1)

**How this brief was made.** The brainstorm skill is a conversation: it asks the author questions, then sends the idea to six
reviewers. The author was not in this session. So each question is written down in section 4 with a recommended answer, and
**the six-reviewer pass has not run**: the skill forbids it before the author confirms the working idea. Everything cited below
was opened and read. Guesses are marked "(guess)".

--------------------------------------------------------------------------------

## Decisions (the author, 30 Nov)

His answers to the eight questions of section 4, word for word, and how each is read. Sections 3 and 5 were rewritten to match.
Sections 1, 2 and 4 are kept as first written, as the record of what he was asked.

| # | Question | The author | Read as |
|---|---|---|---|
| 1 | What do you want to be able to do after this? | "Stop coding for this game, focus on content reusing the pieces we got. Use for another game that is similar." | After the rework CinderKing is built from content only. The engine must carry a second, similar game. Reuse (pick 25) moves from Later to now. |
| 2 | Same project as the pack refactor? | "Yes." | One design covers both. |
| 3 | How deep? | "We need to find the right balance." | Not decided. The design proposes the depth the reuse goal needs and draws the line between engine and game. |
| 4 | An editor? | "In the future." | None now. The entity data must be something an editor could later read and write. |
| 5 | When? | "Now." | It starts now, not after the play-through or the push. |
| 6 | What proves it worked? | "Same game, better code." | The Prologue plays and looks the same, and saves load. The new-kind test stays, as the proof of reuse. |
| 7 | A pilot? | "Not necessary, we copy the current version in a branch, work on this on a separate branch and only merge to master once we are happy." | No pilot. The current version is frozen on its own branch; the rework has its own branch; one merge at the end. |
| 8 | The hero's name out of the code? | "Yes." | Done early, as part of taking every game name out of the engine. |

**What the answers change.** The first version of this brief recommended Shape B plus a small slice of C, and left reuse at
Later. Answer 1 makes reuse the goal. Two things follow. The work must take CinderKing's names out of the engine and prove the
engine runs a second game. And "stop coding" needs an honest limit: a chapter that brings a new kind of play (a group fight, a
bump fight) still needs engine code. The promise that can be kept is narrower: no code for content, and any new mechanic is
built once, in the engine, for every game.

--------------------------------------------------------------------------------

## Overview

**The short answer.** The game is already most of the way to "engine style". The engine knows almost nothing about the story.
People, things, talks, gates, lights and fights are data. Content never runs code. What it lacks, compared with Unreal, is
three things:

1.  **One idea of "a thing placed in a level".** Today there are eight separate lists, each with its own lookup and its own
    wiring. Unreal has one: the actor.
2.  **"Define once, place many".** A barrel is written out in full every time. The author already said Yes to this ("Kinds",
    pick 14) but it is not built.
3.  **A way to add a system without editing the middle of the engine.** Each new world feature is threaded by hand through
    `walk.js`, `main.js`, `story.js` and the compiler.

**What is wrong with the ask as worded.** "Like Unreal" can mean four different projects, from two weeks to several months. Two
of them the author has already judged: live preview is a No, the content browser and "engine as a base for other games" are
Later (`docs/designs/systems-before-ch1/engine-content-picks.md`). And the author's approved order is "1. Finish prologue. 2.
Refactor into packs. 3. Move to chapter 1" (same file, "Order"). A second, separate rework placed before Chapter 1 would delay
the chapter twice. The strongest counter-argument to doing anything: the Prologue plays, the handheld runs at 60 fps, and the
approved pack refactor already delivers "a new chapter is data only". That argument holds for the engine's shape. It does not
hold for the cost of each new world feature, which section 1 measures.

**Working idea (first version, now replaced by section 3).** Treat the engine-style rework as the engine half of the pack
refactor, not a new project: one entity model per map, kinds, and a small set of hooks for systems. No editor. No rewrite.

--------------------------------------------------------------------------------

## 1. Today's wiring

### What is already engine-style

| Unreal has | CinderKing has today | Evidence |
|---|---|---|
| Engine and content apart | Rule 1 of the engine: no story text, place or name in code | `docs/designs/engine-v2/DESIGN.md:220` |
| Levels as files | One Tiled file per map: a painted ground, a walk grid, and named objects of six types (door, exit, block, zone, spot, counter) | `game-v2/core/tiled.js:46-112`; `game-v2/data/maps/*.tmj` (8 maps) |
| Packages | Chapter packs, merged at load | `game-v2/core/content.js:75-76`, `:120`; `game-v2/data/game.json` `packs` |
| Content runs no code | Scripts are lists of fixed words; one table of handlers | `game-v2/main.js:60-209`; `game-v2/core/effects.js`; `game-v2/core/cond.js` |
| Subsystems | 13 system files, each made by a `create…(engine)` function | `game-v2/main.js:257-304` |
| Events | Triggers by kind (`enter`, `win`, `level`, `hurt`) with conditions | `game-v2/systems/triggers.js:15-32`; `game-v2/systems/walk.js:181`, `:515-519` |

### Where it is not

**A. Eight lists stand in for "what is on this map".** The pack holds `places` (people), `things`, `gates`, `locks`, `lights`,
`patches`, `encounters` (`game-v2/data/story/P.json`, top-level keys), and the animal herds sit in a ninth place,
`game-v2/data/animals.json` (`herds`). Each has its own lookup in `game-v2/core/story.js`: `thingsOn` (:82), `placesOn` (:110),
`gateAt` (:159), `closedBlocks` (:186), `lockFor` (:213), `lightFor` (:245), `patchesOn` (:261), `encounterFor` (:329). Nothing
in the data says "this is everything in Brindlemere". To see one map you read eight lists and filter by map name.

**B. `walk.js` is the hub, and it knows every list.** `refresh` calls four of the lookups in a fixed order
(`game-v2/systems/walk.js:58-99`). The A button branches by what was hit: door (:230), counter (:249), person (:271), thing
(:349). The arrow keys branch again: door (:426), exit (:447), wall and block (:467), encounter (:506). The file is 567 lines
and 21 commits have touched it (`git log -- game-v2/systems/walk.js`). The memory note "cards on the same file" exists because
one card erased another card's line in this file.

**C. A new world feature is threaded through about six places.** Map patches (card V2MP, the open east gate) is the latest
example. It needed: a lookup in `core/story.js` (:261), a drawer in `systems/map.js` (:132), a call in `systems/walk.js` (:68),
a key in the compiler's list (`tools/story/emit_engine.py:33`), a block of Python holding the picture's pixel position (:148-150)
and a compiler method (:1882). The step in `walk.js` then broke ten older tests, because each card's tests carry their own
stand-in map and none of them had `setPatches`. A second step (916) had to add a guard:
`if (typeof engine.map.setPatches === 'function')` (`game-v2/systems/walk.js:67-68`; `sprints/cards/v2-first-xp/00-OVERVIEW.md:9`;
`logs/2026-11-30.md:3-4`).

**D. Systems are wired by hand, with guards for builds that lack them.** `main.js` creates each system in order and wraps the
newer ones in `if` tests so that older test stages still run: gains (:284), hint (:290), vistas (:295-296), animals (:298-304).
Vistas and animals are loaded in `main.js`, not by the content loader, whose file list is fixed
(`game-v2/core/content.js:25`). The per-frame work is a bare list (`main.js:51`). The Quit entry rewrites the menu layout from
inside `main.js` (:265-276). The `open` command is a chain of `if`s over page names (:180-196).

**E. The hero's name is in the code.** `'rowan'` is written 25 times in six system files (`walk.js` 9, `actors.js` 11,
`reach.js` 2, and one each in `animals.js`, `hint.js`, `gains.js`), while `main.js` reads it from data
(`engine.content.cast.hero.id`, :79). This breaks engine rule 1. It only matters if the engine is ever reused.

**F. No kinds.** Each of the 60 things in the pack carries its own sprite, `solid`, and lines. There is no "barrel" defined once.
The animals file is the one place with kinds today (`data/animals.json` `kinds` and `herds`).

**G. Positions live in three places.** Spots are in the Tiled files. The patch's pixel position is in compiler Python
(`emit_engine.py:150`). The herds' cell boxes are in `animals.json`. Engine rule 1 says no coordinate in code; the first of these
two exceptions is in the compiler, not the engine, but it is still code.

**H. The compiler is the bigger tangle, and it is already planned.** `tools/story/emit_engine.py` is 2,648 lines. The Prologue's
setup is a Python block (`STAGING`, :68) and any other chapter is refused (:363). The approved design
`docs/designs/systems-before-ch1/design.md` (Piece 3) moves this into data. As of today that piece has not landed (the block is
still there). Pack merging (Piece 4) has landed (`content.js:120`).

### What this costs in practice (measured, not guessed)

*   91 card folders under `sprints/cards/`; 234 step tests; 69 of them build a stand-in engine or map (grep for `fakes`,
    `stand-in`, `current()`), copied card to card. A new method on a system breaks old stand-ins (V2MP: ten; card V2FC: four,
    `sprints/cards/v2-face-clock/00-OVERVIEW.md:4`).
*   Two cards may never be queued on the same file at once (memory: cards-same-file). With `walk.js` and `main.js` in almost every
    world feature, world cards run strictly one after another.

--------------------------------------------------------------------------------

## 2. What "engine style like Unreal" could mean here

Four shapes. They are not exclusive: B contains a slice of C.

### Shape A. Finish what is approved, and call it the engine

*   **What it is.** No new architecture. Do the approved work: the chapter setup out of Python (Piece 3), packs by kind, the core
    pack (pick 6), kinds for containers and signs (pick 14), the moments list (pick 7).
*   **Replaces:** `STAGING` in the compiler. Nothing in the engine.
*   **Cost:** already budgeted. About zero extra cards (guess).
*   **Qwen cards:** few; most of it is compiler work, which Claude does.
*   **Handheld:** no change.
*   **Prologue:** guarded by the byte-identical pack gates the approved design already has.
*   **Weak point:** pains B, C and D stay. Every new world feature in Chapter 1 (the beat sheet lists group fights and bump
    fights as likely, `docs/CHAPTER-PROCESS.md` layer 2) is again six places and a `walk.js` card.

### Shape B. One world section per map: placed entities, made from kinds

*   **What it is.** Unreal's level and actor, at this game's size. Each map gets one list of entities. An entity is
    `{id, kind, at, when, …}`: where it is (a named spot from the Tiled file), what kind it is, and when it is there. A **kind**
    is defined once in the core pack and says which **parts** it has: a sprite, solid or not, lines when looked at, a talk, loot,
    a gate, a light, a patch picture, a herd. A person, a barrel, the east gate, the storm light and the ducks are all entities.
    The engine gets one lookup, "the entities on this map that are true now", and each part is one small file that knows how to
    show itself and what A does to it.
*   **Replaces:** the eight lists of section 1A and their eight lookups; the four fixed calls in `walk.refresh`; the branch by
    type in the A button; `animals.json` `herds`; the patch position in Python.
*   **Does not replace:** the Tiled files (positions stay there), talks, scenes, quests, the script words, the pages, the battle.
*   **Cost:** medium. An adapter first (the loader builds entities from today's lists, so the pack and the compiler do not change
    on day one), then the lookups move one at a time. About 8 to 12 Qwen cards (guess), plus compiler work for Claude that
    overlaps Piece 3.
*   **Qwen cards:** this is where it pays. A new part is a new file with a fixed shape. A card that adds a file cannot erase
    another card's line, so two such cards can be queued together. A page for Qwen becomes "write `parts/patch.js` to this
    contract" instead of "insert these lines at this anchor in `walk.js`".
*   **Handheld:** entities are worked out when a map is entered and after a script, as today (`walk.js:58`, `:122`). Nothing new
    runs per frame. The engine's rule "nothing is created in the per-frame loop" (`DESIGN.md` §7.5) holds. All data is 316 KB
    today against a 1 MB budget; kinds make it smaller. This is not an entity-component system that loops over every component
    every frame; a map has tens of entities, and that machinery would buy nothing here.
*   **Prologue:** the adapter keeps the pack as it is, so the play-through runs after every card. See section 5.
*   **Weak points:** (1) It changes the pack's shape, so the approved design's "byte-identical pack" gate cannot be used for the
    last step; it needs a different guard (section 5). (2) "Kind" and "part" are two new words for the author and for Qwen's
    pages. (3) If it runs apart from Piece 3, the compiler is reworked twice.

### Shape C. A gameplay framework: controller, pawn, game rules, registered systems

*   **What it is.** Unreal's split of who decides what. `walk.js` becomes three things: a controller (keys to intentions), the
    hero's body on the map (step, face, run), and the rules of the chapter (are fights on, what does a first look give). Systems
    register themselves with the engine and say what they listen to: map entered, world refreshed, each frame, a moment fired.
    `main.js` stops naming them one by one.
*   **Replaces:** the hand wiring in `main.js:257-304`, the `everyFrame` list, the guards, the hub role of `walk.js`, the 25
    `'rowan'`s.
*   **Cost:** the full version is high and risky: it rewrites the two most-touched files (21 and 17 commits), and most of the 69
    stand-in tests know their shape. 10 to 15 cards (guess), each on a shared file, so strictly one at a time.
*   **A small slice is cheap:** only the hooks (entered, refreshed, frame) and one shared test kit. 2 to 3 cards (guess). Shape B
    needs this slice anyway.
*   **Handheld:** no effect either way.
*   **Prologue:** the full version is the most likely of the four to break it quietly, because it changes timing (what runs
    before a fade, when triggers drain) and the tests are weakest there.
*   **Weak point:** the full version gives the author nothing he can see, and no chapter needs it. "Chapter rules" (pick 17) is
    already marked for "later in Chapter 1 if a beat needs it".

### Shape D. An editor

*   **What it is.** Unreal's most visible part: a tool where you place things on the map and press play.
*   **Already decided against in part.** Live preview: No. Content browser: Later.
*   **What exists already.** Tiled is the placement editor: the spots, doors and zones are Tiled objects, and the map machine
    writes those files (`docs/designs/map-machine/DESIGN.md`). The author approves pictures and words; he does not place things by
    hand (guess, from how the sessions run).
*   **Cost:** a real editor is the largest of the four and would be written by Qwen with no tests to lean on.
*   **A cheap cousin:** a read-only "map sheet": one picture per map with every entity drawn and labelled, made by a script from
    the data. It is only possible once Shape B exists, and it is close to the content browser the author put at Later.
*   **Weak point:** an editor without a human who edits is a tool for nobody.

### Side by side

| | A. Finish approved | B. Entities + kinds | C. Framework (full) | D. Editor |
|---|---|---|---|---|
| Removes the eight lists | no | yes | no | no |
| New world feature = one new file | no | yes | partly | no |
| Qwen cards can run side by side | no | yes, for parts | no | n/a |
| Risk to the Prologue | low | medium, guarded | high | none |
| Extra cards (guess) | 0 | 8-12 | 10-15 | 20+ |
| Conflicts with an earlier pick | no | no (builds picks 6, 14, 7) | no | yes (10 No, 11 Later) |

--------------------------------------------------------------------------------

## 3. Recommendation (revised after the author's answers)

**Shape B in full, the slice of C that reuse needs, and a hard line between engine and game. Not the full C. No editor now.**

"The right balance" (answer 3) is set by one test: **what would stop a second, similar game from running on this engine
without touching its code?** Whatever fails that test is in. Whatever passes it is out, however un-Unreal it looks.

**In, because reuse or "content only" needs it:**

1.  **Entities, kinds and parts** (Shape B). A second game's map must be filled from data alone.
2.  **Hooks for systems** (the slice of C). So a new mechanic is a new file, not an edit to the hub.
3.  **Every game name out of the engine.** The hero's id (25 places), the save's name (`core/store.js:4`), the page title, the
    bundle's name (`game-v2/package.json`), the "keepsake" bag section (`core/bag.js:88`).
4.  **The game says what it is made of.** The list of data files is fixed in code today (`core/content.js:25`) and two are loaded
    by hand in `main.js` (:295-299). The game's own `game.json` should list them.
5.  **The compiler takes any game and any chapter.** Today the Prologue's setup is Python (`emit_engine.py:68`) and the word
    list the engine and compiler should share is not a file yet (`emit_engine.py:316-318` falls back to a default).
6.  **A sample game.** A tiny second game kept with the engine's tests: one map, a hero with another name, one person, one
    kind, one quest, one fight. The engine's tests run on it. It is the proof of reuse, and it replaces the stand-in engines
    that each card copies today.
7.  **A boundary check.** A test that fails when any id from a game's data (a person, a map, an item, a quest) appears in
    engine code.

**Out, because a similar game does not need it:**

*   Rewriting `walk.js` and `main.js` around controller, hero's body and chapter rules (the full Shape C). They get thinner as
    parts and hooks take work from them. That is enough.
*   Other screen sizes, tile sizes, rule systems, or a party of several heroes. "Similar" is read as: same screen, same grid,
    same d20 rules, one hero. If the second game differs there, this list changes (new question N1).
*   An editor. The entity data is plain lists an editor could read and write later, and positions stay in the Tiled files.
*   A separate repository for the engine. Not needed to prove reuse; a later, mechanical step (new question N3).

**The line.**

| Engine (no game name in it) | Game (CinderKing, or the next one) |
|---|---|
| The code: `main.js`, `core/`, `systems/`, `pages/`, `gfx/`, `input.js`, `audio.js`, `hook.js`, the vendored drawing library | `game.json`: title, save name, start, the hero's id, which files and packs |
| The word lists: conditions, commands, moments, parts | The data files: cast, items, shops, texts, layouts, audio, overlays, covers, backdrops, vistas, animals' kinds |
| The rule code: battle, hero's numbers, shop, bag (d20) | The rule numbers (`data/srd/`), unless shared (new question N2) |
| The screens: title, menu, items, gear, sheet, shop, reader, journal | Which screens the menu lists, their looks and their words |
| The data checker and the shapes it checks | The packs: the core pack (kinds) and one per chapter (entities, talks, scenes, quests, books) |
| The tools: story compiler, map tools, card kit, play-through runner | The maps (paintings and Tiled files), the pictures, the sounds |
| The engine's tests and the sample game | `story/` (the words' sources), `art/`, the game's play-through, snapshots and kept saves |

**Strongest argument against this.** It is a refactor of working code just before the first new chapter, and reuse is for a
game that does not exist yet. Building for an unknown second game is the classic way to build the wrong abstraction. The
defence is the test above: nothing goes in "for flexibility", only what the sample game needs in order to run. If the sample
game runs and the Prologue is unchanged, the work stops.

--------------------------------------------------------------------------------

## 4. Questions for the author (answered 30 Nov; see "Decisions" at the top)

Kept as asked. Only the ones that change the design. Each has options and the answer recommended at the time.

**1. What do you want to be able to do after this that you cannot do now?**
*   (a) Add a new kind of thing to a map (a lever, a bridge that gets repaired, a bump fight) without a round of engine cards
    through the same crowded files.
*   (b) See everything that is on one map in one place.
*   (c) Use the engine for another game later.
*   (d) Arrange a map yourself in a tool.
*   Recommended: (a) and (b). They lead to Shape B. (c) leads to Shape C and reopens pick 25 (Later). (d) leads to Shape D and
    sits next to pick 10 (No) and pick 11 (Later).

**2. Is this the same project as "2. Refactor into packs", or a second one?**
*   (a) The same: the engine-style rework is the engine half of the pack refactor, and one design covers both.
*   (b) A separate project before the packs.
*   (c) A separate project after Chapter 1.
*   Recommended: (a). Otherwise the compiler and the pack's shape are changed twice before Chapter 1.

**3. How deep does it go?**
*   (a) Data only: the compiler writes one section per map; the engine is untouched (the loader flattens it back into today's
    lists).
*   (b) Data and one entity model in the engine: one lookup, parts as small files, hooks for systems. `walk.js` gets shorter but
    is not rewritten.
*   (c) All of (b) and the full framework: `walk.js` and `main.js` rewritten around controller, hero and rules.
*   Recommended: (b). (a) leaves the six-places cost. (c) puts the Prologue at most risk for nothing a player or an author sees.

**4. An editor?**
*   (a) None. Tiled and the map machine stay the placement tools.
*   (b) A read-only map sheet per map (a picture with every entity labelled), made by a script, after the entity model exists.
*   (c) A real editor.
*   Recommended: (a) now, (b) as an option once B is in. (c) no.

**5. When does it start, relative to your play-through and the push?**
*   (a) After your play-through of the finished Prologue and its fixes, and after the push, so the public version is the one you
    played.
*   (b) Now, alongside the play-through.
*   Recommended: (a). A tagged, pushed Prologue is the fixed point every later phase is compared with. Your standing rule already
    says push only when the Prologue is done, with your go.

**6. What proves it worked?**
*   (a) The Prologue play-through passes unchanged, a late-Prologue save loads with nothing lost, and each map looks the same
    at a set of fixed moments.
*   (b) All of (a), plus the approved design's final gate with one addition: the throwaway Chapter 1 scene also places a **new
    kind** on a new map, with no change to engine or compiler code.
*   Recommended: (b). Without the new-kind test the rework could pass while proving nothing.

**7. Start with a pilot you can look at?**
*   (a) Yes: one small map first (the chapel, the newest room) through the whole path, shown to you before the rest.
*   (b) No: convert all eight maps in one go.
*   Recommended: (a). It costs about a day and shows the new data on one page before it is everywhere.

**8. Should the hero's name leave the code?** ('rowan' is written 25 times in the systems.)
*   (a) Yes, as a small card now. It is an engine rule already.
*   (b) Only if the engine is to be reused (question 1c).
*   Recommended: (a) if it rides along with cards that touch those files anyway; not as its own round.

--------------------------------------------------------------------------------

## 5. Migration outline (revised: branches, no pilot, starts now)

Enough to show it can be done. The detail is in [design.md](./design.md). Card counts are guesses.

**Branches (answer 7).**
*   The current version is frozen on its own branch. The author plays it, on the PC and the handheld, for as long as the rework
    takes.
*   The rework happens on a separate branch, in its own folder (a second working copy), so both can be served at once.
*   One merge at the end, when the author is happy. No phase is shown as a pilot; the checks below run after every card instead.
*   Not settled: what "master" means here (the repository's `main` is 212 commits behind `engine-v2`, which was never pushed),
    and what happens to the 167 uncommitted entries in the working folder before the branches are cut (new questions N4, N5).

**Phase 0. The guards, taken from the frozen version (no engine change).**
*   World snapshots: for each map at fixed moments, what the world works out (who stands where, what shows, closed blocks,
    patches, light). Golden files.
*   Screenshots at the play-through's checkpoints, compared with the frozen version's, for "looks the same".
*   A folder of kept saves that every build must load (pick 21).
*   The sample game and the boundary check (they fail at first; that is the list of work).

**Phase 1. Names out.** Hero id, save name, title, bundle name, the bag section. About 6 small cards.

**Phase 2. Hooks, and the game lists its own files.** About 3 cards.

**Phase 3. Entities behind an adapter.** The loader builds entities from today's lists; the lookups become parts, one per
card: patch, light, herd, thing, person, lock, gate, encounter. About 8 cards. The pack on disk does not change yet.

**Phase 4. Kinds.** The core pack; barrel, crate, sign, chest, bookshelf first. About 3 cards.

**Phase 5. The compiler writes entities itself, for any game.** The Prologue's setup leaves Python (Piece 3 of the approved
design); the adapter and the old lists are deleted; the word list becomes a file. Claude's work, no cards.

**Phase 6. The proof, then the merge.**
*   The Prologue: play-through passes, snapshots and screenshots match the frozen version, every kept save loads.
*   The sample game plays through on the same engine code, with a kind CinderKing does not have.
*   The handheld: 60 fps and one press per press.
*   The author plays the rework branch. When he is happy, it is merged.

**How the Prologue keeps playing.** The frozen branch is never touched by the rework. On the rework branch the play-through
and snapshots run after every card.

**What the frozen branch may receive meanwhile.** Word and data fixes from the author's play-through, made in `story/` and
compiled; they are merged forward. Engine fixes go to the rework branch only, unless the frozen game cannot be played without
one (new question N6).

--------------------------------------------------------------------------------

## Goals vs. Non-Goals

*   **In scope:** entities, kinds and parts; hooks for systems; every game name out of the engine; the game listing its own
    files; a compiler for any game and chapter; a sample game; the boundary check; world snapshots, screenshots and kept saves as
    guards.
*   **Out of scope:** an editor (in the future); live preview (No, pick 10); a content browser (Later, pick 11); an
    entity-component system that runs every frame; rewriting `walk.js`, the battle, the pages or the talk box; other screen
    sizes, rule systems or a party; a separate engine repository; changing the script words or the conditions; Chapter 1 content.

## Key Decisions & Staging for Next Steps

*   **Decided by the author, 30 Nov:** the table at the top.
*   **New questions for him** (N1 to N6) are in [design.md](./design.md), "Open Questions".
*   **Not yet done, and required by the process:** the reviewers' pass on the design, then the author's approval, before any
    card is written. The six-reviewer pass on this brief was not run.
*   **To check in the draft, not checked here:** how many of the 234 step tests would need the shared kit; whether `reach.js` and
    `hint.js` (which decide what A points at) fit the parts contract without a rewrite; the exact list of moments, against the
    author's pick 7; whether the herds' boxes can be Tiled zones.
*   **Depends on:** the approved `docs/designs/systems-before-ch1/design.md` (Piece 3 above all) and the picks in
    `engine-content-picks.md`.
