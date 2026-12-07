# Action battles, addendum C: fight frames for Rowan and every foe

* **Author:** Carlos Morales (decisions); Claude (addendum)
* **Date:** 2026-12-07
* **Changes:** `design_draft.md` (approved 6 Dec), addenda A and B (approved 7 Dec): what pictures the two fighters show in
  each moment of the fight. The rules, the dice, the pace, the lunges' timing and the HP bar do not change.

## What the author asked for

* "DO you think we should animate an attack per monster? just like our character moves the sword, each mosnter coudl have a
  different attack movement. Like the wolf jumping and going back?"
* On the mock-up (Gemini frames, every foe): "This works gor all so lets do all monsters like this".
* "We need also the same for hour hero". On the mock-up with Rowan: "wow this is perfect!"

The mock-ups are `fight-beasts.gif` and `fight-dead.gif` (scratch, 7 Dec); the frames came from one Gemini picture per
foe and two for Rowan ($1.83 in all), cut and reduced by `art/machine/keyer.py`.

## The changes

1. **Every foe has 7 frames**: 4 walk, wind-up, attack, recoil. It walks while it comes in and walks back, shows the
   wind-up during its tell (under the "!"), the **attack frame while its picture lunges** (addendum B, change 1), the
   **recoil frame for the first 0.25 s of its recover**, and the walk frames after that. When Rowan hits it, it shows the
   recoil frame while it blinks. The frames face right and the arena mirrors them to face Rowan (as addendum A does).
2. **Each foe lunges in its own shape.** Two numbers per foe, in room pixels, in `battle.json moves.<id>.lunge`:
   `arc`, how high the picture rises on the way (a leap; below 0 it dips, a dive), and `lift`, how far above the ground
   it is drawn all the time (a flyer). The distance stays addendum B's (all the way to Rowan). Both default to 0.

   | foe | arc | lift | | foe | arc | lift |
   |---|---|---|---|---|---|---|
   | wolf | 13 | 0 | | stirge | -11 | 17 |
   | stray-dog | 9 | 0 | | ash-shade | 0 | 5 |
   | fox | 17 | 0 | | everyone else | 0 | 0 |
   | giant-wolf-spider, tomb-spider | 10 | 0 | | | | |

   The rats dart and the dead lurch because their pictures differ, not their numbers.
3. **Rowan has his own fight frames**: 4 walk, ready, wind-up, slash, hurt, drink (`battle.json arena.hero.frames`). He
   stands in the ready frame, walks in the walk frames, shows the wind-up for the first 40% of his swing (0.1 s) and the
   slash for the rest, with his lunge; the hurt frame while he blinks from a hit; the drink frame while he drinks. They face
   right and are mirrored when the foe is on his left. Without `arena.hero.frames` the arena draws his overworld sprite,
   as today.
4. **Shared pictures.** 13 sheets cover the 16 foes, as their portraits do today: the ham thief uses the giant rat's, the
   crypt leech the stirge's, the tomb spider the giant wolf spider's.

**What does not change.** Bodies, reach, dice, the tell's timing, where the foe walks back to: all as addendum B. Only
the pictures drawn change.

## Open point

**The roll frames.** Rowan's second sheet has three roll frames, but the game has no roll: B opens the menu (design,
decision 3). Recommendation: keep them in the art folder and use none now; they are ready if a dodge comes back.

## Where

| Where | Change | Who |
|---|---|---|
| `cinderking/assets/foes/arena/<id>.png` (13) | one strip per foe, 7 cells of one size, feet on the cell's bottom row | art (Claude) |
| `cinderking/assets/people/rowan-arena.png` | Rowan's strip, 9 cells | art (Claude) |
| `battle.json moves.<id>.frames` | sheet, size, faces "right", walk, tell, hurt (lists, already read by the engine) and new `strike`, `recoil` | data |
| `battle.json moves.<id>.lunge` | `arc`, `lift` as the table | data |
| `battle.json arena.hero.frames` | sheet, size, faces, walk, stand, wind, strike, hurt, drink | data |
| `core/content.js` | checks the new lists (`strike`, `recoil`, optional, frame numbers) and `lunge` (numbers; `lift` at least 0), and `arena.hero.frames` the same way | card |
| `systems/arena.js` | the foe's strike and recoil frames, arc and lift; Rowan's frames by state, mirrored to face the foe | card |
| `PROVENANCE.md` | one row per strip: Gemini via OpenRouter, the prompt, the date, the cost | Claude |

One card (C6e), with step tests: the foe shows its strike frame while it lunges and its recoil frame at the start of
recover; arc raises the picture mid-lunge and not the body; lift raises it always; Rowan's frame for each state, and
mirrored when the foe is on his left; the overworld sprite when no hero frames are given.

## Alternatives

* **Only the foes' frames (data, no card).** The engine already plays walk, tell and hurt. Rejected as the whole answer:
  the attack frame, the leaps and Rowan's frames are the part the author liked.
* **A separate animation per foe in code.** Rejected: the engine holds no game names; the shape is two numbers in data.
* **Retro Diffusion animation sheets.** Tried 7 Dec ($0.35); every style drew humanoids and the beasts were unusable
  ("ok that is no good").
