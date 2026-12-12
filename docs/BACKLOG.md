# CinderKing backlog (rewritten 10 Dec, end of the 9 Dec session)

What comes next, in order. Each line says who does it and what it waits on. Standing rules are in CLAUDE.md and memory; the
author's approvals are quoted in the card overviews, PROVENANCE.md and the play notes. The 30 Nov backlog is in git history.

## Where things stand (10 Dec, evening)

- `main` on GitHub has everything (PR #1 merged 10 Dec); PR #2 (README: no Prologue motto, three GPUs) waits for the author's
  merge. `prologue-polish` carries the same README fix locally. Ask before each push.
- Test site https://aoa.ag-insights.co.uk and the handheld: ce4e8ad (backup game.bak-10dec-c). Ask before each deploy.

## Done 10 Dec

- The web version on phones (touch controls, upright Game Boy layout, loading screen, "Tap to start").
- The narrator card V2CV landed; chapter covers speak and play their own tune from the moment they appear.
- Orwyn's shield is off the wall until the lost things are home.
- Brindlemere's doors: Old Hollis's hut and the beekeeper's cottage are rooms; the barn and the watermill say their locked lines.
  The ruined chapel's doorway in Thornwood stays shut ("2 Closed").
- All stand-in art replaced and approved: Old Hollis, the Gravecaller (with his arena strip), the heather, Hale's charm, Mabel's
  Hesk charm, the Night Watch badge. Hollis and the Gravecaller use their new moods in talk.
- The wheat look at Brindlemere 44,9 no longer blocks its square.
- The quest-giver help lines ("Rowan, a hand?") were already in the game since 9 Dec (c048080, card V2HL); the author has heard
  them.
- README rewritten.

## 1. Next

1. **The author plays the new build** (Chapter 1 complete with its art): expect a new notes round.
2. **Chapter 2, "The Ash-Ring Trail"** (was "The Bell's Maker"): the beat sheet drafted 12 Dec, page 1uu1BUzrxoUPrcKykokmYF; for approval (memory: chapter process; outline in story/CHAPTERS.md).
3. **Healing in Chapter 2** (the author, 11 Dec): votive candles on sale (5 gp, data/items.json votive-candle), an inn (1 gp a night, full rest), campsites on the road; every holy site takes one candle, once. The votive candle has its own icon (hand pixels, tools/art/votive_candle_icon.py).

## 2. Waiting on the author
- **Balance: Rowan too weak for the camp's acolytes** (12 Dec, the play test after the black-screen fix, step 23): he reaches the Catacombs at level 2, 20 HP (xp 590-705), and loses the second acolyte four times. Likely the XP lost when Thornwood's fights moved to the tall grass. Options: more XP or a fight or two before the crypt, or softer acolytes.
- **Uses for the rope, the torches and the lantern** (checklist I8): proposal on https://claude.ai/artifact/52g9NJRW4wY7kXiNNv1akz.

- **New words to read while playing:** the 11 looks in the two new rooms (story/drafts/SCENERY.md), the barn and watermill lines,
  Orwyn's empty-hook line (story/drafts/ORWYN-HOUSE.md).
- **PROVENANCE.md's claim** ("every line of code ... local") no longer holds: 18 of 49 engine commits since 27 Nov were made by
  Claude sessions. Reword it, or route engine changes through cards again.

## 3. Art still standing in

None left among people and side-mission items (10 Dec; but see the borrowed icons under 6, found 11 Dec): Old Hollis, the Gravecaller (faces, walk sheet, arena strip), the heather and the side missions' own items are
made and approved (the author: "This is aweosme! Approved"; artifact https://claude.ai/artifact/1BUT1t58xmCct68e2QqsHs). The
recipe is a script now: art/characters/nbpeople.py.

## 4. Chapter 1 (the pilot; memory: chapter process)
- **Hale's second spot (the author, 11 Dec):** once he is out, Hale waits outside the graveyard, not by the lych-gate door. **Done 11 Dec:** spot `thornwood#hale-out` (24,14), on the grass beside the path outside the wall; the lamp hand-over fires there.
- **The catacombs lit by a light map (the author, 11 Dec: "worth trying this for the dungeon too"):** the same light map as Rowan's room at night: dark everywhere, light only from torches, candles and Rowan's own light. His light moves with him, so the map is remade as he walks (or a light sprite follows him). Try it on a mockup first. **Done 11 Dec:** the author picked A (torchlit); in the engine since this commit.

- The 9 Dec round of Chapter 1 notes is done (1-9 to 1-14: cover line, Hale's hut, replies once, Rowan's looks box, Tobin and
  Hale art). The author plays it next on the test site or the handheld: expect a new notes round.
- Thornwood: 225 squares opened from his walk-map marks; Rowan walks behind the lodge roof, tower and chapel wall. Recheck the
  walk map after his next play (http://100.118.247.99:9988/walk-map/, rebuilt by tools/maps/walkmap_build.py).
- `tools/maps/reach_check.py <chapter>` is the check that everything a chapter places can be reached; run it after any map or
  placement change. Every map now has no unreachable walkable squares.
- Open story questions S2 (where the star-iron comes from) and S3 (where the other two blade pieces are) block Chapters 4-5 only.

## 5. Set aside by the author (don't start without him)

- 7 Dec #8: the arena's red "!" warning design ("8 we can ignore for now").
- 7 Dec #9: simpler arena backgrounds ("and 9 also").

## 6. Housekeeping (no input needed)
- **Rowan's legs in tall grass** (Thornwood's grass, 12 Dec): a static over layer cannot hide them (grass over one cell's legs covers the head of Rowan standing in the cell below); needs the engine to clip his sprite while he stands in grass. Engine change: ask first.
- **The arena's foe header: a long name runs into the HP** (seen 12 Dec in the play test: "Thornreach Dead" and "13/13" overprint). Engine (systems/arena.js header): shrink or cut the name to fit; needs the author's OK as an engine change.
- **Fewer random fights in Thornwood means less XP on the way** (12 Dec, the cut to two meadows): the play test reached the Catacombs at level 2 (xp 421) instead of level 3 before. Check the XP road (checklist L1, L7) and whether the Catacombs still suit level 2.

- Clear the stale tests (old battle screen r31/33/34/35/37, data.placed, r54 Fenn tune, r15 door counts, older card tests) and
  look at r37's page error ("reading 'id'").
- ~~CREDITS.md still lists Phaser and the old art packs~~ cleaned up 11 Dec (approved).
- ~~A sitting picture for Hollis~~ dropped by the author 11 Dec ("lets not do either"; checklist P B3/E3).
- Rowan's head overlaps the work table in the beekeeper's cottage: correct drawing order (he stands in front); options on https://claude.ai/artifact/DFEeWWS7TSzAKhGYJEhaNT, waiting for the author (12 Dec).

- Fixed 11 Dec: data.placed and data.reachable (and reach_check.py) now allow a keeper on the closed square behind a counter and
  skip picture-only things (Orwyn's shield on its hook); both pass.
- ~~The stale review tests (r15, r31, r33-37, r54)~~ brought up to date 11 Dec with the author's OK (also r45, r47); 57/57 pass.

### From the checklist audits (11 Dec; the board: story/checklist, artifact 5YKmWPoFzGzp88fmDHDPto)

- Icons: the seven borrowed ones and the healing draught replaced 11 Dec (approved).
- Journal: rewritten 11 Dec (approved), Tobin's founder's mark folded into the stage-5 paragraph.
- story/BACK-COVER.md rewritten for the whole saga 11 Dec (approved); its short version is the handheld's Ports description since 11 Dec (gamelist.xml and the port's gameinfo.xml, 12 Dec).
- Books 9-10 still drafts, not on the shelf. (The after-reading thoughts were taken out of every book 11 Dec, the author.)

## 6. Known gaps to keep in mind

- The kie.ai key refuses this machine (its IP list). Image work goes through OpenRouter (art/machine/paint_room.py `call`).
- The shop test `ui.shop.buy` showed as "waiting" in the last run; story.play.P (which talks across both counters) passed.
  Run the shop tests once after the closed counter rows.
