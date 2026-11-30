# CinderKing backlog (written 30 Nov, end of session)

What happens next, in order. Each line says who does it and what it waits on. Standing rules are in CLAUDE.md and memory; the
author's approvals are quoted in the card overviews and PROVENANCE.md.

## 1. In flight when this was written

| # | Item | State | Next action (who) |
|---|---|---|---|
| 1.1 | Pop-ups wired (main.js `engine.gains`, layouts.gains, texts.gains), candle heal `magic: true` (emit_engine.py), mice in the cellar (animals.json + assets/animals/mouse.png), r15/r21 updated, step-448/601/698 superseded | **Installed, NOT committed.** Full suite was running (`/tmp/claude-1000/v2suite-gpwire.txt`); `ui.layout.battle` failed (likely expects the removed spoils line) | Claude: read the failure; fix or supersede; commit with PROVENANCE rows (mouse sheet: hand-drawn by Claude; gains data) |
| 1.2 | Card V2CP, the Controls page (sprints/cards/v2-controls-page, step 910) | Qwen started 15:22:59 | Claude: land with `v2pipe-af.sh V2CP v2-controls-page`; then move `layouts.controls` / `texts.controls_page` from assets/controls.json into data/, delete the old `texts.controls` table |
| 1.3 | Card V2VS, the storm-night vista (sprints/cards/v2-vista, step 911) | Queued after V2CP | Claude: land; main.js `engine.vista = createVista(engine)` + scene step `{"vista": id}` (add "vista" to the emitter's commands/CMD_FIELDS); data/vistas.json + assets/vistas/storm-crypt.png (from art/library/vistas/storm-crypt-game.png); play it in p5-storm/p6-night after Orwyn sends Rowan home, the storm overlay without its tint while it shows; PROVENANCE row |

## 2. Approved, not yet carded

| # | Item | Notes |
|---|---|---|
| 2.1 | Open east gate (approved 30 Nov: "This is approved") | Picture done: art/maps/patches/brindlemere-east-gate-open.png (38x34, at map pixel 910,158). Needs a small Qwen card: map patches, a picture drawn over a map's ground when a condition holds (`pack.patches: [{map, image, at, when}]`, core/story.js `patchesOn`, systems/map.js `setPatches`, walk.js refresh). The gate's `when` = its gate's `until` (`stage:the-restless-crypt:1-5`) |
| 2.2 | XP for first interactions (the author: "experience after every fight, interaction") | Content: a small `give xp` on first looks and talks, written in the packs; shows as the +XP pop-up |
| 2.3 | Orwyn's books (split APPROVED 30 Nov: "that split is srihg"; the pages wait, story/drafts/ORWYN-BOOKS-PROPOSAL.md): Night Watch to 8 chapters; Herbs 8 plates and Charts 6 charts made visual; Grammar short with a rune chart | Claude writes the texts for the author's OK; then pictures, price shown first |

## 3. Proposed, waiting on the author

- More vistas, if the storm-night one plays well ("if we are happy we do more"); at most 2-3 per chapter.
- The night's own sprites: Rowan sitting / lying (`pose "sit"` has no picture: data-check gap).

## 4. Closing the Prologue

1. The author's play-through of the finished Prologue (served at http://100.118.247.99:9988/, no-cache server in the scratchpad).
2. Fix what it finds.
3. Push engine-v2 to the public repo, **only with the author's go**.
4. The pack refactor (one pack per chapter) before Chapter 1.
5. Chapter 1, layer by layer, beat sheet first, in a new session.

## 5. Housekeeping

- localAI's answers on calling the GPU door and the sprint runner are in INBOX.md (20261130T133312Z-6e21d819); the author will have a
  skill written from them. Until then: read `GET http://100.118.247.99:9980/gpu-queue/status`; never `gpu-lease <word>`; start the
  runner only when it is inactive and bench/q1/runs/CODING-R4F4-STOP is absent, with CUTOVER.md (e)'s line; never touch DONE markers.
- Card round names and folders must be new: check `bench/q1/runs/CODING-<R>-DONE` and `sprints/cards/<folder>` before using one
  (V2CT and v2-controls were taken on 30 Nov).
- The updates page for the author: https://claude.ai/artifact/WZRCyou9nXuRrqXnkreEiK (scratchpad/updates/index.html).
