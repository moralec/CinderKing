# R5: the sample game's second chapter (the chapter hand-over, proven on another game)

Draft 2, 1 Dec 2026, in review. Follows R3 draft 2 (door-conditions) and R4 draft 2 (behaviour-pieces); the five cross-design
findings of draft 1 are in the record, docs/design-records/sample-chapter-2.md. Step R5 of the second refactor (docs/BACKLOG.md:
"The sample game's second chapter, using R3 and R4"). It builds on drafts still in review (R3, R4, R2 schema-check) and on
compiler-any-game's hand-over (packs, `begins`, later packs first). "The sample game's folder" is `game-v2/test/sample-game/`
today and its own top-level folder after R1b; its story sources are `tools/story/tests/sample-game/story/`.

**The rule this draft follows** (the author, 1 Dec): every fork is decided by what Solarus or Tuxemon does; where they differ, the
simpler one for a data-only game folder wins, and each decision names what it copies.

## What and why

The hand-over is proven today on CinderKing only, with a stub chapter in a scratch tree (`tools/story/tests/stub.py`,
`lift.chapters.*`). compiler-any-game left two clauses to this step: G6's "a second chapter of the sample game, compiled and
played" and G11's "the same seen ... on the sample game". R5 writes that chapter **as content only**: data, one map, story
sources and tests. No engine file changes. If a step finds it needs engine code, it stops and the need is recorded as a finding
against R3 or R4, not patched here.

**What it copies.**
- **Solarus, quest progress as savegame values** (solarus.md:31-33): no chapter idea; a value set by the last event of one part
  (`game:set_value("b905", true)`) is what later entities read. Copied: chapter 1's last talk sets one flag, the `begins` of pack S2.
- **Solarus, the door that opens on a savegame value** (`opening_condition`, `cannot_open_dialog`; solarus.md:260, :269-270),
  through R3: the hall's stair door carries `until` and `shut`.
- **Tuxemon, stories inside the one mod** (tuxemon.md:55-58: the three official stories are not separate mods) and **a later mod
  wins** (:51-52). Copied: chapter 2 is a second pack in the same game folder, listed after S in `game.json`, tried first.
- **Solarus's chest as a typed entity with an opened sprite** (solarus.md:216-226), through R4a: the locker's kind says
  `is: "container"` and `sprite_used`; the compiler expands it into today's script. **Solarus's NPC `subtype`**, through R4b: Wren's
  lamp-room place says `face: keep`.

## Decisions

- **D1. The chapter.** Pack `S2`, title "The Dark Lamp", file `data/story/S2.json`, listed as
  `{"chapter": "S2", "file": "data/story/S2.json", "begins": "parcel-delivered"}`. Its `start` is empty (compiler-any-game rule 8).
- **D2. The new way, shut until chapter 2 (R3).** The hall already has a spiral stair painted at cells 10-12,1-4. A second door
  object, `stairs`, goes on it: `to: sample-lamp#stairs`, `until: parcel-delivered`, `shut: lamp-stairs`, after the front door in
  object order. `lamp-stairs` is a key under `data/texts.json` `shut`, beside R3's `see-keeper`. It is written by
  `board/designs/sample-coast/write_tmj.py` (which R3 teaches `until`/`shut`/`to`), never by hand. This is the case
  compiler-any-game could not do ("Maps are not marked", RD7): a way on an old map that waits for a later chapter.
- **D3. Small and new (the content list).**

  | what | where | uses |
  |---|---|---|
  | map `sample-lamp`, the lamp room, about 10x8 cells (small rooms stay small) | picture in assets/maps/, `.tmj` by `write_tmj.py`, `game.json` `maps` | spots `stairs`, `keeper`, `locker`; door `stairs` back to `sample-hall#stairs` |
  | the hall's stair door | `write_tmj.py` → `sample-hall.tmj` | R3 `until`, `shut` |
  | spot `flask` beside the boat, off the tide-pools zone | `write_tmj.py` → `sample-yard.tmj` | a later pack's thing on an old map (the mark on `show`) |
  | quest `sample-lamp`: fetch the flask, then talk to Wren | `quests.json` (`"pack": "S2"`), `items.json` one quest item, as the parcel | sheet `sheets/S2.json`, script `SAMPLE-SCRIPT-2.md` |
  | Wren in the lamp room while `sample-lamp` is on or done, `face: keep` (she tends the lamp) | S2 `staging.places`, copied as written; the compiler's place check accepts `face` (R4b D9) | R4b `face`; the mark on `places` |
  | the locker: one rule item (`rope-hempen-50-feet`), a look line, the opened picture | `drafts/LAMP.md` with a new kind `locker` in `kinds.json`: `"is": "container"`, `sprite: containers:box`, `sprite_used: containers:box-open` | R4a, expanded by `tools/story/pieces.py`; `box-open.png` copied from CinderKing (PROVENANCE row) |
  | about twelve lines: Wren's three states, the flask, the trigger thought, the shut line, the locker, three journal lines | the script, texts.json | no repeated line (the compiler checks) |

  A new kind, not `sprite_used` on the sample's `chest`, so chapter 1's chest and S's bytes change only by D4's flag. No new
  person, sprite or portrait: Wren, `ui:bottle` and `containers:box` exist. Placeholder words, house rules kept.
- **D4. How chapter 1 ends (reference rule).** Solarus sets the value in the event's own script, at the moment it happens
  (`game:set_value` in the map script); Tuxemon does the same with a `set_variable` action in the event. Both agree: **the flag is
  set by the talk that ends the chapter.** No sheet field does that today (a talk step writes only `give` and `quest`,
  `emit_engine.py:320-335`), so the S sheet's last quest step gains `"sets": "<flag>"`: a small compiler change, written by Claude,
  unit-tested, with P's bytes unchanged (no P step uses it; `lift.compiler.gate`). S is recompiled; `flags.json` declares the flag.
  Not chosen: a once trigger on stepping out, which neither engine uses for this and which makes two triggers race on one entry.
- **D5. How chapter 2 starts.** As the stub does, Tuxemon's pattern of an event on entering a map: once `parcel-delivered` is set,
  stepping out to the shore plays a thought of Tamsin's (the lamp is dark) and turns `sample-lamp` on. No line instructs (memory:
  tips and help).
- **D6. The lamp room's picture (reference rule).** In both engines each map is drawn in the game's own art and lives in the game
  folder; neither borrows another game's room. So it is **painted as the two coast maps were** (PROVENANCE.md rows for
  sample-hall/-yard): a block plan (`plan.py`), `paint.py` (Gemini, cloud, about $0.07 a take, two takes), `reduce.py`, the walk grid
  marked by hand (`lamp-walk.txt`), the `.tmj` by `write_tmj.py`. Not the map machine (`tools/maps/export_tmj.py`), which is
  CinderKing's. The spend (about $0.14) is told to the author before the first call, as the coast's was.
- **D7. Nobody wanders (reference rule).** Both engines place a person at a spawn point and need no movement for a quest; R4b D10
  gives no game a wanderer. R5 uses `face: keep` only.
- **D8. Who builds it.** Claude writes everything: content, `write_tmj.py`'s additions, the compiler's `sets`, the tests. No card
  for the local model. Compile: `compile.py S` and `compile.py S2`, `--root tools/story/tests/sample-game --content <the sample
  game's folder>`.

## The tests that prove the hand-over

- **`lift.sample.compile`** compiles S and S2 and compares both packs byte for byte.
- **`lift.sample.data`** passes with S2 listed (the `begins` checks: S2 names it, S declares and sets it).
- **`lift.sample.play`** keeps its seven steps and now runs with S2 listed: chapter 2 does not leak into chapter 1 (the sample's
  `lift.chapters.play`). Test-only fix: `throughDoor` picks the door by its `to`, not `doors[0]`, since the hall has two. Its chest
  finder (`open: loot` in `says`) is unchanged: R4a keeps `says` byte for byte.
- **New `lift.sample.chapter2`**, its own session (a chapter-2 failure is named apart). **Reference rule:** Solarus proves its
  engine with a testing quest that drives the real game (as R4 draft 2 copies for `lift.wander`), not by setting state; so chapter
  1's steps move into a helper shared with `lift.sample.play` and are played by keys, crossing the boundary for real, then:
  1. at the start: walking up the stairs says the `lamp-stairs` line and Tamsin stays in the hall; the flask is not drawn, not solid;
  2. after Wren's last talk: `parcel-delivered` is set (hook);
  3. out to the shore: the thought plays, `sample-lamp` is on, the flask is drawn; A on it moves the quest on;
  4. back in the hall Wren is gone; up the stairs to `sample-lamp`;
  5. A on the locker: the loot screen, take the rope, the opened picture drawn;
  6. A on Wren: her facing is unchanged (`face: keep`), the quest done, XP up;
  7. save, reload, Continue: on `sample-lamp`, quest done, flag set; no console errors; zero schema warnings (R2) on both packs.

## How CinderKing is shown unchanged

No file under the engine or `cinderking/` changes (the diff's file list). `lift.compiler.gate` (P.json and items, same bytes),
`lift.chapters.*`, `lift.saves.*`, `lift.boundary` (no sample word in the engine) and the whole `--v2` suite give the baseline's
results; CinderKing's built `ship/` is the same, hash for hash, including `game.js`.

## Risks

- **It depends on three drafts.** R5 is the last step; it starts only when R3, R4a and R4b have landed and the sample's R3 data
  (`write_tmj.py`, `see-keeper`) is in. The names `until`, `shut`, `is`, `sprite_used` and `face` are written here as draft 2 has them.
- **Wren vanishing in front of Tamsin.** Her S2 place waits for the quest (on in the yard), so she moves while off screen.
- **A chance fight on the way to the flask.** The spot is off the tide pools and the path does not cross them (the parcel lesson).
- **Paths after R1b.** `write_tmj.py` hard-codes `game-v2/test/sample-game` (its `MAPS`); whichever of R1b and R5 lands second
  updates it, and the compile command's `--content`.
