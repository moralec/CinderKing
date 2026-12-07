# Action battles, addendum B: lunges, keeping apart, hits on the HP bar

* **Author:** Carlos Morales (decisions); Claude (addendum)
* **Date:** 2026-12-07
* **Changes:** `design_draft.md` (approved 6 Dec) and addendum A (approved 7 Dec): how a strike looks, where the foe stands after
  it, how close the two can come, and how a hit is shown. The dice, the reach, the tell, the committed strike, the round, the B
  menu and the strip do not change.

## What the author asked for

After playing the arena on the handheld (7 Dec, play notes 10 to 12, story/PLAY-NOTES-2026-12-07.md):

* "We need better animations. The blade appears like a white elements on the feet, not good."
* "Monsters should attempt and attaclk and then walk back. So the two figures do not overlap." And: "A good inspiration is
  pokweom when, durin gan attach, the image sldies foward and imemdaitely back."
* "The hit (insted of a small number like the xp) should be a better animation on the health bar instead."
* "I also suggest that our character has a constat attack speed and hte opponets are faster or slower depending on your speed
  rating."

## The changes

1. **A strike is a lunge.** When Rowan swings, his picture slides forward towards the foe and straight back, over the swing
   (0.25 s). When the foe strikes (the end of its tell), its picture slides forward to Rowan and straight back, during the
   roll's hold (the die tumbles while it is in, and it is back when the word shows). Only the picture moves: the body's place,
   the reach and the dice are as before. The white slash bar is no longer drawn.
2. **The foe walks back after its strike.** Today the foe's body jumps next to Rowan at its strike and stays there while it
   recovers, so the two overlap. Now its body does not jump (the lunge is only the picture, change 1), and while it recovers
   it walks away from Rowan at its own speed until it is a little outside its reach (reach + 8), or the room's edge stops it.
   Then it comes in again as before.
3. **The two keep apart.** Neither body comes closer than `arena.space` (room pixels between their centres; CinderKing: 24,
   about the width of the two pictures at 2x). Rowan cannot walk into or through the foe, and the foe stops when it gets there.
   Today that distance is the body size, 12, which lets the 2x pictures overlap. Rowan's reach (34) is longer than 24, so he
   can always swing at a foe that has come up to him.
4. **A hit shows on the HP bar, not as a number.** No floating damage number. When a side loses HP, the lost part of its bar
   turns light at once and then drains away over about half a second, and the bar's panel flashes once. A draught fills the
   bar the same way, from the left, in the heal colour. The die and its word (Hit!, Miss!, Critical!) stay. Rowan's HP numbers
   in his panel change at once.

5. **Each foe attacks at its own pace.** Rowan's pace stays fixed: one swing every 1.3 s (`arena.round`). A foe's time between
   strikes is that same 1.3 s scaled by its speed rating against Rowan's: `round x 30 / foe speed`, where the speed is the
   fastest of the foe's SRD speeds (walk, fly, climb) and 30 ft is Rowan's. A wolf (40 ft) strikes every 0.98 s, a rat or the
   risen (20 ft) every 1.95 s, the Gate Warden (25 ft) every 1.56 s. A foe's own `moves.<id>.round` in battle.json still wins
   when it is set (for a boss). If Rowan's speed changes later (boots, a spell), the foes' pace follows it.

   This one changes the odds, unlike changes 1 to 4. Simulated 7 Dec (300 fights each, Rowan at level 1 for the Prologue and
   Chapter 1 foes, level 3 for the three bosses, full HP, no draughts), wins now and with speed:

   | foe | now | with speed | | foe | now | with speed |
   |---|---|---|---|---|---|---|
   | rat | 100% | 100% | | thornreach-dead | 83% | 83% |
   | giant-rat | 98% | 98% | | choir-acolyte | 100% | 100% |
   | ham-thief | 93% | 93% | | crypt-leech | 100% | 100% |
   | risen | 86% | 92% | | tomb-spider | 100% | 98% |
   | stray-dog | 99% | 97% | | ash-shade | 94% | 91% |
   | fox | 100% | 100% | | gate-warden | 86% | 89% |
   | wolf | 74% | **63%** | | gravecaller | 77% | 77% |
   | giant-wolf-spider | 94% | **84%** | | stirge | 97% | 90% |

   The fast foes get harder and the slow ones easier, as asked. The wolf at 63% is the one to watch: a level 1 Rowan loses
   one wolf fight in three without a draught. The balance answer, if it plays too hard, is data (the wolf's HP or the zone it
   appears in), not this rule.

**What does not change.** A strike is still committed when the tell starts with Rowan in reach, so the odds stay those of the
menu battle except where change 5 alters the pace. Walking back only changes where the next exchange starts.

## Where

| Where | Change | Who |
|---|---|---|
| `core/arena.js` | no jump at the foe's strike; recover walks away to reach + 8; `space` (from `arena.space`, default the body size 12) keeps the two apart; the foe's round from its speed (change 5) | card |
| `systems/arena.js` input | passes the foe's SRD speeds and Rowan's speed (30 ft unless the hero says otherwise) | card |
| `systems/arena.js` | the lunge offsets for both pictures; no slash bar when `layouts.arena.slash` is left out; no damage float; the HP bar's drain, flash and fill | card |
| `pages/parts.js` | `bar(...)` handle gets `hit(from, to)` / `fill(from, to)`: the chip and its drain (if the bar needs it; the card says) | card |
| `core/content.js` | `arena.space` checked (a number, at least 12, less than the room's width); `layouts.arena.lunge` (pixels forward) and `hpbar` (drain time, chip and flash inks) | card |
| `battle.json` `arena.space` | 24 | data |
| `layouts.json` `arena` | `lunge`, `hpbar`; `slash` and `float` left out | data |

Tests: the earlier cards' step tests that check the foe's place after its strike, or the slash bar, or the damage float, are
superseded by these steps (listed in `sprints/v2-superseded.txt` when the card lands).

## Alternatives

* **Keep the slash, drawn better.** Rejected for now: a blade needs art for each of Rowan's facings and outfits; the lunge
  needs none and reads clearly at 2x. A blade swish can be added later as art.
* **The foe only stands back (no walk).** Rejected: the author asked that it walk back; standing still next to Rowan is the
  overlap he saw.
* **Damage numbers on the bar.** Not taken: the author asked for the bar's animation instead of a number.
