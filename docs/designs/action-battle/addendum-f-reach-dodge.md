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
   * A miss with no die shows the big **Miss!** word over the target (addendum D's words) and plays the miss sound; no hold, no
     roll panel. Reach is still the longer of the two (rule 1), so whenever Rowan's swing can land, the foe's can too.
2. **The recovery is the round, by speed.** Every attack, landed or missed, restarts that side's round: Rowan's 1.3 s, each foe's
   scaled by its speed against Rowan's (addendum B). A miss costs as much time as a hit, so swinging from afar or a foe lunging at
   empty air both leave an opening.
3. **The dodge roll: Y.** (Pad Y, keyboard Shift: the run button on the map, unused in the arena.) With the round ready and Rowan
   free (not swinging, drinking, in a hold or the menu), Y rolls him `arena.dodge.px` room pixels (CinderKing 40) over
   `arena.dodge.time` seconds (0.3) in the direction held, or straight away from the foe when no arrow is held. Walls and the foe's
   body stop him (rule 10). He shows the three roll frames in order, then stands. The roll restarts his round: he cannot swing or
   roll again until it is ready. He is **not** untouchable while rolling: what counts is where he is when the strike lands
   (change 1). So the roll is the fast way out of reach during the "!", and it costs his next swing's timing.
4. **The help says so.** The arena's (i) help (texts.json `controls_help`) gets one line: Y rolls away from a strike.

**What this does to the odds.** Change 1 brings back what the design first rejected ("movement would decide the result"): a player
who steps or rolls out of reach during every tell takes no hits. Three things keep it a fight: every miss costs the round, so
avoiding a strike also means not striking back for a moment; fast foes (the wolf, 0.98 s) leave little time; and bold foes start
their tell from twice the reach. The numbers are measured after the cards land (300 simulated fights per foe, as addendum B did),
and `arena.dodge` and the foes' tells can be tuned in data.

## Where

| Where | Change | Who |
|---|---|---|
| `core/arena.js` | rules 3 and 4 decide at the end of the swing or tell; a miss event with no roll; the dodge state (`roll`): keys `y`, distance and time from `arena.dodge`, direction held or away from the foe, walls and space stop it, restarts the round | engine card |
| `systems/arena.js` | Y in the arena's keys; the roll frames while rolling (`arena.hero.frames.roll`, three cells); the Miss! word and sound for a miss with no die; stepN's keys take `y` | engine card |
| `core/content.js` | `arena.dodge` {px, time} checked (numbers above 0); `arena.hero.frames` may have `roll` (three cells) | engine card |
| `cinderking/assets/people/rowan-arena.png`, `battle.json arena.hero.frames.roll`, `arena.dodge` {px: 40, time: 0.3} | the three roll frames cut from rowan-b into Rowan's arena sheet, same cell size and feet line | art and data (Claude) |
| `texts.json controls_help` | the Y line | data (Claude) |

The engine work goes in two cards: the rules (change 1 and 2, core/arena.js), then the roll (changes 3, core and systems).
