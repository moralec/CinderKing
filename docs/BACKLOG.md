# CinderKing backlog (rewritten 30 Nov, end of session)

What happens next, in order. Each line says who does it and what it waits on. Standing rules are in CLAUDE.md and memory; the
author's approvals are quoted in the card overviews and PROVENANCE.md.

## 1. Now: the engine rework (Solarus and Tuxemon are the North Star)

- **Half 1 (lift the engine): done and merged into `main` on 1 Dec**, after the author's handheld test ("everything works").
  The hero's name and the save name come from the game's data (cards V2NA, V2NW, V2NR, V2NS); `game-v2/build.mjs` builds the
  engine with any game folder; the sample game (Tamsin, `game-v2/test/sample-game/`) plays to its end on the RG40XXV. Design
  docs/designs/engine-rework/, record docs/design-records/engine-rework.md.
- **Half 2 (the compiler for any game): done and merged into `main` on 1 Dec** (merge 2), after the author's handheld test of
  both games. The compiler reads only the repository (no old build), keeps fixed ids, compiles any chapter (each later pack
  starts with its `begins` flag; card V2LP makes later packs answer first), has no game names in it, reads one schema file
  (`game-v2/core/schema.json`) and thing kinds. The sample game is compiled from its own sources, on its own coast maps
  ($0.27). Record docs/design-records/compiler-any-game.md. Not done: the stretch (page fit), left optional.
- **Next: the second refactor, in small steps** (the author, 1 Dec: "split the second refactor into smaller chunks"). Each
  step: a short design of its own and the author's yes, its own branch, the tests, a handheld test (optional for steps that
  change nothing on screen), merge into `main`, then the next. **R1 to R3 start in a new session.**

  | Step | What | Changes the screen? | Size |
  |---|---|---|---|
  | R1 | CinderKing's data, maps and art move into a game folder of their own, as the sample game's are (a move, no behaviour change); do it before Chapter 1 so its files land in the right place | no | ~0.5 session |
  | R1b | Rename the engine folder (`game-v2/` → a name the author picks, `engine/` the plain choice) and lift the sample game beside CinderKing (`game-v2/test/sample-game/` → its own top-level folder): one engine, one folder per game. Touches outside the repo (the handheld port's build path, the sprint runner's `start_dir`), so it is a step of its own, right after R1 (the author, 1 Dec) | no | ~0.5 |
  | R2 | The engine checks a game's data against `game-v2/core/schema.json` when it loads (warnings first) | no | ~0.5 |
  | R3 | Doors and exits with conditions in the map data ("opens only after X"), no code | a little | ~0.5 |
  | R4a | Behaviours as pieces: containers (barrels, crates, chests) | yes | ~1 |
  | R4b | Behaviours as pieces: people (walk, face, talk) | yes | ~1 |
  | R5 | The sample game's second chapter, using R3 and R4: the chapter hand-over proven on another game | sample only | ~0.5 |

  Copy Solarus and Tuxemon in each step (memory: north-star engines). Steps after R1 may be slotted between chapters.
- **Optional: the text-fitting check** (Half 2's stretch, ~0.5 session): the compiler learns the new game's box and page
  sizes, so overlong lines are caught at build time instead of on the handheld; most useful once Chapter 1's text is written.
- **Chapter 1** (new session, beat sheet first; chapter process): after R1, so its files go straight into CinderKing's own folder.
- Small: `core/cond.js:75` compares with `[]` (always false; esbuild warns): a one-line card.

## 2. Done this session (30 Nov), for the record

- Cards landed: V2CP (Controls page), V2VS (storm-night vista), V2GS (pop-ups stack per column), V2MP (map patches: the east
  gate drawn open while the road is), V2FX (XP for the first talk with each person and first look at each thing; step 916, a
  guard for maps without patches). `game.json` `xp_first` = person 5, thing 2.
- Orwyn's four books: Night Watch 8 chapters, Herbs 8 plates, Charts 6 charts, Grammar a rune page; 17 woodcut pictures
  ($1.145, Gemini) in assets/books and dev/book-pics.
- The handheld (ANBERNIC RG40XXV, Knulli): the v2 bundle runs in Powerboat at 60 fps. Port in
  `~/Work/powerboat-test/portmaster-v2/`; deploy notes in memory (rg40xxv-device). Fixed: doubled presses (gptokeyb now maps
  buttons to unused F-keys and stays only for Select + Start), the FPS counter is off, Quit on the Start menu (handheld only:
  main.js, `texts.quit`), the Ports list entry with name, cover, screenshot and description.

## 3. Waiting on the author

| # | Item | Notes |
|---|---|---|
| 3.1 | The handheld test | one row per press; A and B the right way round (`POWERBOAT_PAD_DEBUG=1` writes the pad in cinderking/log.txt; turn it off after); Start → Quit; the cover in Ports (may need Update gamelists) |
| 3.2 | The play-through of the finished Prologue | served at http://100.118.247.99:9988/ (no-cache server in the scratchpad), or on the handheld |
| 3.3 | Push engine-v2 to the public repo | **only with the author's go**, after the Prologue is done |
| 3.4 | More vistas | if the storm night plays well ("if we are happy we do more"); at most 2-3 per chapter |
| 3.5 | Rowan sitting / lying for the night | `pose "sit"` has no picture (data-check gap) |

## 4. Small things for Claude or Qwen

- core/cond.js:75 `when === []` is always false (esbuild warns): a one-step Qwen card.
- Powerboat launcher: remove `POWERBOAT_PAD_DEBUG=1` once A/B is confirmed.

## 5. Before Chapter 1

1. The pack refactor (one pack per chapter).
2. Chapter 1, layer by layer, beat sheet first, in a new session.

## 6. Housekeeping

- localAI's answers on calling the GPU door and the sprint runner are in INBOX.md (20261130T133312Z-6e21d819). Until a skill exists:
  read `GET http://100.118.247.99:9980/gpu-queue/status`; never `gpu-lease <word>`; start the runner only when it is inactive and
  bench/q1/runs/CODING-R4F4-STOP is absent; never touch DONE markers.
- Card round names and folders must be new: check `bench/q1/runs/CODING-<R>-DONE` and `sprints/cards/<folder>` first.
- The updates page for the author: https://claude.ai/artifact/WZRCyou9nXuRrqXnkreEiK (scratchpad/updates/index.html).

## 7. Future improvements (engine; every chapter gains)

- **Battle music** (the author, 5 Dec: "Battle music engine we need to put in the backlog as a future improvement as it affects all
  chapters"). Today a fight leaves the map's tune playing (engine/audio.js: one tune at a time, chosen by the map's sound table;
  docs/designs/music/DESIGN.md: "Fights leave the tune as it is"), so the Gravecaller is fought to drips and the backwards bell.
  Wanted: a fight tune that starts as the battle opens, fades back to the map's tune (or its loop) when it ends, and a boss's own
  tune; chosen in data (e.g. `battle.json` or the encounter: `music: <id>`, a boss's `music`), no game names in the engine.
  Copy Pokémon's battle theme switch and Solarus's `sol.audio.play_music` (carry on, not restart). Also: hit and miss sounds
  (no battle sound exists today). A Qwen card, with a short design and the author's yes; then the tunes picked per chapter.
- **Action battles: a Zelda-style one-against-one arena** (the author, 5 Dec, after playing the mock-up
  https://claude.ai/artifact/1mTCtT38ZaAEUzGWUCRJMa: "Omg this is so much fun. I love it. Let's design it properly and make it
  part of the engine"). It replaces the menu battle: Rowan walks, swings (A) and opens the options with B (Item, Run); no dodge; foes show a tell before they strike;
  every blow that lands rolls a d20 against AC, shown as a die over the target with one word (Hit!, Miss!, Critical!). Being
  designed now: docs/design-records/action-battle.md (design-first), then a Qwen card. Copies Solarus (hero states, sword,
  enemy attack consequences, knockback, invulnerable blink).
- **The map on X, in two zooms** (the author, 5 Dec: "backlog for an x to open the map in two zooms. Again like Zelda in game
  out colour"). X opens a full-screen map, as in Zelda's map screen: one zoom shows the area Rowan is in, the other the whole
  world (the 6 x 6 world painting, story/WORLD-ROADS.md), with Rowan's place marked; areas not yet visited dark or uncoloured,
  visited ones in colour, the rest grey; mock-up approved 6 Dec: https://claude.ai/artifact/3g58oo95aBHL8d9MwiUHnG. B closes it. Engine: a map page drawn from data
  (world.json's grid, each map's own picture shrunk), no game names in the engine; copy Zelda: A Link to the Past's map screen
  and Solarus's pause-menu map (sol pause_submenu map). A Qwen card, with a short design and the author's yes.
