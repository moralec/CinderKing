---
design: storm-light
status: approved
review: docs/designs/storm-light/review.md
opened-on: 2026-12-08
approved-by: operator
approved-on: 2026-12-08
approval-quote: approved
needs-design-because: 2. a changed data shape the engine reads (overlays.json flash: strikes, light, fade, beam)
---

# Storm light: a strike lights the room, brightest from the window

After play note 22 ("Thunder should light the entire room (and more one area direct to the window!)") and the mock-up
(https://claude.ai/artifact/9VUngEEtUP5KvRh3TRJskq; the author: "Visually both look great."). A flash picks one of its `strikes`
(near, middle, far, by weight on the looks dice); each lights the map's area at its strength, with flickers and a fade, the window
box white with a glow and a beam of rows across the floor, and its thunder after a delay. Old flashes read as one strike.
Supersedes the 30 Nov "flashes at the window only" for rooms. Full draft: `docs/designs/storm-light/design.md`.

## Review findings

Review: docs/designs/storm-light/review.md (fresh-context reviewer, 22 findings: 1 blocker, 11 major, 10 nits); the draft was revised the same day.

| # | Finding | Outcome | Note |
|---|---|---|---|
| 1 | see review | fixed | no `at` lights the whole screen (vista); `at` uses mapArea |
| 2 | see review | fixed | keep/drop rule in fx terms (overlay with/without flash) |
| 3 | see review | fixed | strike checks overlay id each frame, ends at once |
| 4 | see review | fixed | hook.js fx.lastStrike {index,id,at}; strikes get optional id |
| 5 | see review | fixed | new checkOverlays, every field listed, sample game passes |
| 6 | see review | fixed | defaults light #ffffff, fade 0; written in all three |
| 7 | see review | fixed | glow in data: px frames, alpha |
| 8 | see review | fixed | beam row formula, cut to map area |
| 9 | see review | fixed | one level k(t) for all parts |
| 10 | see review | fixed | next wait after the light; thunder on its own |
| 11 | see review | fixed | old path unchanged keeps 693/907 green |
| 12 | see review | fixed | no extra / no map: whole screen |
| 13 | see review | fixed | delay_ms |
| 14 | see review | fixed | strikes plus old fields refused |
| 15 | see review | fixed | fx.flash unchanged, strike code beside it |
| 16 | see review | fixed | places asked every frame |
| 17 | see review | fixed | reworded (border pale) |
| 18 | see review | fixed | beam falls down from a top-wall window; others own overlay |
| 19 | see review | fixed | rects once per strike, alpha per frame; 60 fps checked on device |
| 20 | see review | fixed | intended: the flash washes the rain out |
| 21 | see review | fixed | claps added before the card's data |
| 22 | see review | fixed | paths added |
