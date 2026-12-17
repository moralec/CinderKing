# The unsupervised loop: one change per round (the author, 12 Dec)

The author: "give me a plan of new tasks you can do in a loop command. One round per change, so you can continue unsupervised."
Each round of `/loop` takes the **first round below that is not ticked**, does only that one change, and ends.

## Rules for every round

1. **One change.** Do the round's task and nothing else. If it turns out bigger than a round, split it: do the first part, and
   write the rest in as a new round straight after this one.
2. **Check before committing:** `node engine/test/data-check.mjs --content cinderking --strict`; when story files change, compile to
   scratch and copy in (memory: chapter loop), then `python3 -m unittest discover -s tools/story/tests -q`; the suite's tests for
   what changed (`node tests/run.mjs --v2 --content cinderking --only "<prefix>"`). Red: fix it in the round, or undo the change.
3. **Commit locally** with the author's words in the message. **No push, no install, no Netlify deploy, no paid generation.** These
   wait for the author's go at the end.
4. **Engine changes** get a PROVENANCE row; anything new the author must judge (words, pictures, a design) goes on an artifact page.
   The round **records** the page in this file and moves on. It does not wait (memory: chapter loop unsupervised).
5. **Tick the round here** (`- [x]`, the commit and one line on the result), and update docs/BACKLOG.md and the checklist row it
   touches.
6. When every round is ticked, or the next round needs the author, **stop the loop** and say what is waiting.

## Rounds (smallest first)

- [x] **1. The votive candle's own icon.** f4778b6: hand pixels, a tall white candle with a flame.
- [x] **2. Rowan's head overlaps the work table in the beekeeper's cottage** (BACKLOG, housekeeping). Find the cause: the table's
      over-layer cut, or the walk grid lets him stand inside it. Fix it, then take a screenshot with the real-game harness.
      **Done 12 Dec, no code change:** the table fits its squares; Rowan stands in front of it on the only walkway, so his head is drawn over its front (correct order). Options A leave / B lower table / C smaller Rowan on https://claude.ai/artifact/DFEeWWS7TSzAKhGYJEhaNT, waiting.
- [x] **2a. Words over a picture** (the author, 12 Dec: "his reflection has to overlap the painting, not shown after"). Engine:
      a look with a vista keeps the picture on screen while Rowan's thought shows over it in the talk box, and the picture fades only
      after the last page (today the vista closes first and the words follow). Try it on Maren's painting; screenshots; PROVENANCE row
      (the author asked for it, so it counts as his OK).
      **Done 12 Dec:** Maren's painting shows Rowan's two lines over it, then the room fades back; story.play.P, compiler gate and unit tests pass. Approved 12 Dec with a change: the picture alone first, A for the words, A or B to close (done).
- [x] **2b. Which looks get a picture** (the author, 12 Dec: "I would not overdo it. Most things will and should be text only. However
      some important things (like the hero tomb) would be nice to show and it's a clue of 'this is important'"). A short list of looks
      for Prologue and Chapter 1: the stone knight's tomb first, then only clues and lore that matter (a handful at most). For each: why
      it matters, how it would be made (from the place's own art, memory: paintings) and the cost. An approval page; nothing paid.
      **Done 12 Dec:** three proposed (the stone knight's tomb, Thornreach's bell, the founder's mark at the end), about $0.50, cap $1; the map's knight holds a whole sword while the line says broken (to retouch). Page https://claude.ai/artifact/GVKP2w8yWy4JjEDZd7Zr4m, waiting.
- [x] **2c. Make the approved pictures** and wire them to their looks (the thought over each). Only once the page of 2b is approved,
      with its cost; otherwise leave it unticked and go on.
      **Done 12 Dec** (approved: "approve making the pictures for those"): the knight's tomb, the bell and the founder's mark, $0.34; drawn above the crypt's light map; the map's knight now holds a broken blade.
- [x] **3. The handheld's own description** (gameinfo.xml still has the old line). Only if the handheld answers on Wi-Fi; the author
      asked for this on 11 Dec ("Worth updating the wording on the metadata on the device"). Otherwise leave it unticked and go on.
      **Done 12 Dec:** gameinfo.xml has the approved short back cover, as gamelist.xml (backup gameinfo.xml.bak-11dec).
- [x] **4. Chapter 1's fights: music and sounds** (checklist 1 S2, open: "no battle music"). Check that Chapter 1's fights use the fights'
      tune and sound set A as the Prologue's do. Wire them in if not. Nothing new is made.
      **Done 12 Dec:** nothing to wire: the tune and set A are game-wide (audio.json `battle`); checklist 1 S2 closed.
- [x] **5. Fix the Chapter 1 play test** (tests/chapter1-play.mjs): it loses a level-1 fight on the road. Give the test's player the
      kit and HP a real player has at that point, or let it use draughts and rations (the healing rules of 11 Dec). Do not make the fight easier.
      **Done 12 Dec, first part:** the test now drinks draughts in the arena (B, Items) at half HP, walks home-and-back after a loss,
      fights out random fights that start mid-walk, waits for walking foes, and meets the foes in sight where they stand; it gets
      through 22 steps (to the Captain's tomb, Rowan level 3). The fights are unchanged.
- [ ] **5b. The trek back down to the Catacombs after a loss** (split from 5): at step 23 (the stash) Rowan, level 3, full HP and
      no draughts left, was beaten four times running on the way from home back down to the Catacombs, and the test gave up. Find out
      which fights beat him (the walkers in the Catacombs? random fights on the way?) and whether a real player would have more
      (gold for draughts at 50 gp; the shrine candle). Do not make the fights easier: if it is balance, put the numbers on a page for the author.
      **12 Dec, where it stands (not ticked):** the test now rests on Tobin's cot on the way back down, stops retrying a draught
      the arena menu will not give, and meets the camp's acolytes before the stash. With Thornwood's random fights cut to two
      meadows it reaches the Catacombs at level 2 (xp 421, was level 3) and wins the Ash Shade and the Captain's tomb (22 steps).
      Two runs then ended with the screen **black at home** after a loss deep down (mode walk, Rowan on his bedside square, the test
      unable to walk out): suspected engine bug in the fade after a lost fight (systems/defeat.js wakes him with walk.enter while a
      script may still be running, so enter skips its fade-in). Not reproduced by hand yet; an engine fix needs the author's OK.
      **12 Dec, after the black-screen fix (walk.js, defeat.js; the author: "Let's fix it"):** the play test now passes 22 steps and every loss wakes at home with the screen visible; it stops at step 23, the camp's second acolyte beats a level-2 Rowan (20 HP) four times. Balance, not a bug: in BACKLOG, waiting on the author.
- [ ] **6. Keys-only play-through of Chapter 1** (checklist 1 T2): the fixed test from end to end and the full suite. Log the
      result in the checklist and the BACKLOG.
- [x] **7. The healing in play:** with the real-game harness, eat a ration (and again with no Hit Die left), sleep in Rowan's bed,
      light the candle at the catacombs shrine. Screenshots, and fix anything that reads wrong.
      **Done 12 Dec, no change needed:** in the real game, a ration at 4/12 HP heals one Hit Die (4 -> 12, "HP 12/12."); with no die left it says "Not hungry. Just tired." and the ration stays; the bed's "Sleep a while?" Yes heals fully and gives the dice back (3 -> 12); the candle at the catacombs shrine: "It's warmer here. My legs stop shaking.", full HP and 50 XP (a level, the sheet opens).
- [x] **7b. Uses for what Mabel sells** (the author, 12 Dec; checklist I8, reopens the Prologue): the 50 feet of hempen rope, the
      torches and the hooded lantern have no use. Propose a use for each in Chapter 1's places (or cut it from the stock) on an
      artifact page, with where it lands in the maps and the words it needs; record the page here and move on.
      **Done 12 Dec:** proposed on https://claude.ai/artifact/52g9NJRW4wY7kXiNNv1akz (the rope down a shaft in the collapsed wing; three dark alcoves, a torch each; the lantern a lasting light and Hale takes his lamp back at the end), waiting.
- [x] **8. One reading page for the words still unread** (checklist 1 W1, W3, W10): the 11 looks in SCENERY.md, the barn, mill and
      hook lines, Chapter 1's new-text list, and the healing lines of 11 Dec. Publish it as an artifact and record the link here.
      **Done 12 Dec:** https://claude.ai/artifact/7MHBT9VXxRA2ct2eJK7niC (the 11 village looks and the two rooms' lines, the well/barrels/mill looks and their talks, the healing lines), linking the whole Chapter 1 story tree https://claude.ai/artifact/TiT6iZoiiMxxsuWbLni1Dg; waiting for the author's read.
- [ ] **9. Chapter 2's starting point** (checklist 1 Z4): from the play test's last save, Rowan's level, XP, HP, gold, gear and
      keepsakes at the end of Chapter 1. Write them into story/CAMPAIGN-RECIPE.md as Chapter 2's start.
- [x] **10. Paintings for Chapter 1** (checklist 1 A13, I7; memory: paintings): which places get a painting, from a 3D-model shot of
      the map, and the cost of each. A plan page for approval; nothing is generated.
      **Done 12 Dec:** plan on https://claude.ai/artifact/Qjkdyxg1qdjEXn4gMgWqgF (Thornreach before the Ash over Tobin's hearth, from a 3D model of Thornwood; the ruined chapel's window, optional; nothing for Hale's hut; about $0.34), approved ("Let's do both") and made the same day: both in the game, $0.14; the Thornreach painting taken off again the same day (the author: "unnecessary noise"), the chapel window kept.
- [x] **11. Chapter 2's beat sheet** (BACKLOG "Next"; memory: chapter process): the first layer only, from story/CHAPTERS.md and the
      saga straw man, with the healing of 11 Dec built in (candles on sale, an inn, campsites). An approval page. **Then stop the loop:**
      everything after it waits for the author.
      **Done 12 Dec:** story/CHAPTER-2-PLAN.md, page https://claude.ai/artifact/1uu1BUzrxoUPrcKykokmYF (10 beats, 5 questions); waiting. The loop stops here.

## Waiting for the author at the end

The push and the install (ask first), and the pages from rounds 2 (the table, A/B/C), 2b (which looks get a picture), 8, 10 and 11.
