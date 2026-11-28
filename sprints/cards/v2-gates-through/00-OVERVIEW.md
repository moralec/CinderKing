# Engine v2, card GT (queue round V2GT, after V2BL): the east road's honest end (step 836)

Plan of the next 8 hours, block 2 item 10 ("places you can't get to: ... the east road at the end of the Prologue (an honest 'the
road to Thornwood: Chapter 1' end)"). Every road already has its line (the four gates of Scene 0). The bug: Maren's mission advances
The Restless Crypt, so `chapter-1` is true and the east gate opens; walking out east then enters `thornwood#west`, a map the game does
not have ("unknown map"). The script says "The road east to Thornwood opens" and "The Prologue ends".

**Done outside the card** (Claude, 28 Nov): the sheet's Scene 7 has a second east gate (until chapter-2) whose line is the honest end,
new words for the author: "The road to Thornwood: Chapter 1. It is still being written, so for now the Prologue ends here." The
compiler gives a road's end (`to`) and its drawn gate (`block`) to the first gate of an exit only (its tests pass); `data/story/P.json`
recompiled (one gate added). The suite's Prologue play (tests/play.mjs) walks each exit's first gate at the start, and after the
Chapter 1 cover walks through the open gate to the honest end (tests/lib/v2play.mjs: a drawn gate the game reports open is free).

**Step** 836 (model): `core/story.js` `gateFor`: the first closed gate of an exit answers; an open one lets the next answer.

**Checked 28 Nov** in a scratch copy of game-v2: step 836 fails today and passes with a one-line reference (then thrown away); with
it every landed card's tests, the review tests and the suite's data and story parts pass (story.play.P: 40 steps, the last the east
road's end).
