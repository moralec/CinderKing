# CinderKing backlog (rewritten 30 Nov, end of session)

What happens next, in order. Each line says who does it and what it waits on. Standing rules are in CLAUDE.md and memory; the
author's approvals are quoted in the card overviews and PROVENANCE.md.

## 1. Next session starts here: the engine-style rework

The author, 30 Nov: "Next session: Start wiring the game in an engine style like Unreal?" Not designed yet. Start with a design
(design-first skill): what "engine style" means here (a scene/level editor? components on actors? a data-driven world file per
map?), what it replaces, and how Qwen's cards carry it. Ask the author before deciding the shape; the Prologue must keep playing.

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
