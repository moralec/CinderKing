# Action battles, addendum F: a strike lands only in reach, and Rowan can roll away

* **Author:** Carlos Morales (decisions); Claude (addendum)
* **Date:** 2026-12-09
* **Approved:** 2026-12-09, the author: "this is great"
* **Changes:** the design's rules 3 and 4 (approved 6 Dec: "the strike is committed then") and adds a dodge roll. The dice, the
  reach, the round and the foes' pace by speed (addendum B), bold, the hold, the B menu and the frames (addendum C) do not change.

## What the author asked for

Play notes #8 (7 Dec) asked whether dodging should matter, since the red "!" warns of a strike that cannot be avoided. On 9 Dec:

* "can we do dodging in the arena now, I think we had some animations ready for that"
* "I think if you are not close enough strike always misses. And this should be for both. If Rowan also swings but he is far away,
  he naturally does not hit it and he needs the recovery time based on speed, no?"

The roll frames exist: Rowan's second sheet (art/arenas/frames/sheets/rowan-b-sheet.png, addendum C) has three, crouch, roll and
landing, kept unused "ready if a dodge comes back".

## The changes

1. **A strike is decided when it lands, not when it starts.** Today a swing is committed at the press of A if the foe is in reach,
   and a foe's strike when its tell begins; both roll wherever the other has gone. Now:
   * **Rowan's swing** (rule 3): A with the round ready starts the 0.25 s swing and restarts the round, as now. When the swing ends,
     if the foe is within reach the swing rolls as now; if not, it misses with no die.
   * **The foe's strike** (rule 4): the tell starts the step Rowan is within reach (twice the reach when bold), as now. At its end
     the foe lunges (the picture only, addendum B); if Rowan is within reach then, the strike rolls as now; if not, it misses with
     no die. Then it recovers and walks back, as now.
   * **Revised 9 Dec, after the simulation (see below): the foe chases and overreaches.** During its tell a foe with `moves.chase`
     keeps walking towards Rowan at its own speed (never inside `arena.space`), and its strike lands within its reach plus
     `moves.overreach` pixels (the lunge). CinderKing: `moves.default` chase true, overreach 10; tuned per foe in data.
   * A miss with no die shows the big **Miss!** word over the target (addendum D's words) and plays the miss sound; no hold, no
     roll panel. Reach is still the longer of the two (rule 1), so whenever Rowan's swing can land, the foe's can too.
2. **The recovery is the round, by speed.** Every attack, landed or missed, restarts that side's round: Rowan's 1.3 s, each foe's
   scaled by its speed against Rowan's (addendum B). A miss costs as much time as a hit, so swinging from afar or a foe lunging at
   empty air both leave an opening.
3. **The dodge roll: Y.** (Pad Y, keyboard Shift: the run button on the map, unused in the arena.) With Rowan free (not swinging,
   drinking, in a hold or the menu) and no roll in the last `arena.dodge.wait` seconds (0.6), Y rolls him `arena.dodge.px` room pixels (CinderKing 40) over
   `arena.dodge.time` seconds (0.3) in the direction held, or straight away from the foe when no arrow is held. Walls and the foe's
   body stop him (rule 10). He shows the three roll frames in order, then stands. **Revised 9 Dec:** the roll leaves his round
   alone, so he may swing straight after; only the next roll waits. He is **not** untouchable while rolling: what counts is where
   he is when the strike lands (change 1). So the roll is the fast way out of reach during the "!".
4. **The help says so.** The arena's (i) help (texts.json `controls_help`) gets one line: Y rolls away from a strike.

**What this does to the odds.** Simulated 9 Dec (300 fights per foe; Rowan level 1, level 3 for the three bosses; full HP, no
draughts; script in the session scratchpad, sim-F.mjs). Bots: *stand* walks up and swings whenever he can, except at a foe backing
off; *step* walks back during every "!"; *roll* rolls at the last moment of every "!".

* **As first approved** (strikes decided where they land, foes standing still in their tell, the roll costing his round): *step* won
  **100% against every foe, bosses included**. Walking is free, so the "!" became a free miss and the roll was never needed.
* **The author's pick, 9 Dec** ("Foe chases + longer lunge"; "No, short wait only"): *stand* is about as today (within a few points,
  e.g. wolf 11%, risen 32% against 40%); *step* falls below *stand* (risen 16%, wolf 3%); *roll* with perfect timing wins nearly
  every fight (wolf 73%). Its timing window is wide against slow foes (the risen and the Gate Warden: a roll 0.17 to 0.5 s before
  the strike works) and narrow against fast ones (the wolf, the ash shade). So a slow foe is easy to dodge and a fast one is not; the
  bosses' overreach and tells are tuned in data after the card lands, so that a boss is not beaten by timing alone.

The author's answers, 9 Dec, to "How should we close it?": "Foe chases + longer lunge (Recommended)"; to "Should the roll cost Rowan
his next swing?": "No, short wait only (Recommended)".

## Where

| Where | Change | Who |
|---|---|---|
| `core/arena.js` | rules 3 and 4 decide at the end of the swing or tell; a miss event with no roll; a foe's `chase` during its tell and `overreach`; the dodge state (`roll`): keys `y`, distance, time and wait from `arena.dodge`, direction held or away from the foe, walls and space stop it, the round left alone | engine card |
| `systems/arena.js` | Y in the arena's keys; the roll frames while rolling (`arena.hero.frames.roll`, three cells); the Miss! word and sound for a miss with no die; stepN's keys take `y` | engine card |
| `core/content.js` | `moves.<id>.chase` (true or false), `moves.<id>.overreach` (0 or more); `arena.dodge` {px, time, wait} checked; `arena.hero.frames` may have `roll` (three cells) | engine card |
| `cinderking/assets/people/rowan-arena.png`, `battle.json arena.hero.frames.roll`, `arena.dodge` {px: 40, time: 0.3, wait: 0.6}, `moves.default` {chase: true, overreach: 10} | the three roll frames cut from rowan-b into Rowan's arena sheet, same cell size and feet line | art and data (Claude) |
| `texts.json controls_help` | the Y line | data (Claude) |

The engine work is card V2RD, two steps: 994 the rules (changes 1 and 2, with the chase and overreach), 995 the roll (change 3).
