# Action battles: a one-against-one arena

* **Author:** Carlos Morales (decisions); Claude (brief)
* **Date:** 2026-12-05

## Overview

Fights in The Cinder King move from today's menu battle (engine/systems/battle.js) to a small arena where Rowan walks
freely and fights one foe. A attacks. B opens the options: Item, and Run except against bosses. There is no dodge. Every
attack that reaches its target, Rowan's or the foe's, is settled only by a d20 against armour class: a die tumbles over the
target for about a third of a second while the arena holds still, then one word, Hit!, Miss! or Critical!. The author: "speed
can only delay the outcome and the real result will depend mostly on numbers". Foes show a tell before they strike. Arenas
are painted per kind of place ("simple yet on brand"); bosses add their own scenery, words before the fight, attacks from a
distance and new behaviour as they weaken. The mock-up the author played:
https://claude.ai/artifact/1mTCtT38ZaAEUzGWUCRJMa (it still has a dodge roll, now dropped).

## Analysis

Six independent reviews (design, the code as it is, simplicity, the player's view, readiness to build, structure) agreed
on these points.

1. **Keep the battle's outside the same and replace only the inside.** `engine.battle.fight(foe, opts)` returns won, lost or
   fled, and three places call it: story steps (main.js), encounters (walk.js) and the test hooks (hook.js). If that stays,
   encounters, bosses-by-flag, the 34 story fight steps, gain pop-ups and defeat (defeat.js `fall()`) need no change.
2. **Take the dice out of turn order.** Today one call settles Rowan's swing and the foe's answer together. The rules that
   roll hits and damage (core/battle-rules.js `checkHit`, `damageWithCrit`, `spoils`) stay, behind one pure
   `strike(attacker, defender, dice)` that both the old and the new battle call.
3. **What movement does, without a dodge, is the central gap.** In the mock-up a foe lunges at where Rowan stood when the
   tell began, so one step aside makes it miss with no roll: the dodge comes back by itself. To keep the author's rule, a
   strike must be committed once its tell starts: if Rowan was in reach at that moment, it reaches and rolls.
4. **Kiting.** Rowan walks faster than the slow foes, so a Risen can be kept off for ever, and hit-and-step-back beats any
   foe whose tell is long. One rule is needed: foes nearly as fast as Rowan, a small walled arena, foes growing bolder if no
   blow is exchanged for a while, or Rowan slowed while recovering from a swing.
5. **Healing could become free.** Today drinking costs a turn. If B pauses the arena, a draught costs nothing. Either
   drinking takes a moment in which Rowan can be hit, or B cannot be opened during a foe's tell.
6. **Same results every run, for the tests.** The engine runs on wall-clock time, and one stream of dice serves fights,
   encounters and defeat. In real time the number of dice drawn in a fight would vary, so every later fight would differ
   between runs and between the desktop and the handheld. The fix: a fixed 60-steps-a-second clock that tests can drive,
   and a fight's own dice, seeded by exactly one draw from the world's dice when the fight opens (as core/wander.js does).
7. **Attack speed breaks the D&D balance.** If A can be pressed as often as Rowan can swing, mashing wins and levels matter
   less. A hidden round clock (about 1.2 to 1.5 seconds, at most one settled attack per side per round) keeps "mostly
   numbers" true and keeps today's balance check (`simulate()`, tests/balance.mjs) meaningful.
8. **Licence.** Solarus and Tuxemon are GPLv3; the engine is MIT. The card copies their behaviour and state design, not
   their code, and names the files it learnt from in PROVENANCE.md, as earlier designs did.
9. **Many tests read the menu** (chapter1-play, play, ui, balance, story, the replay helper). They need one shared
   "auto-fight" helper: walk to the foe, press A in reach, drink when low.
10. **The handheld.** The engine uses Phaser, not the mock-up's plain canvas, so the mock-up's speed proves nothing about the
    RG40XXV. The arena floor is drawn once as a picture, particles are capped, and frame time is checked on the device.
11. **Bosses come second.** Words before a fight already exist as story lines before the fight step. Scenery, attacks from a
    distance and phases can be a second card.
12. **For the player.** A swing that falls short needs its own look (a slash, no die), or it reads as "Miss!". The tell must
    have a clear use (a chance to strike first while the foe winds up). Controls are taught in a one-time (i) popup, not in
    Rowan's thoughts. The mock-up's "+50 XP" in the text box and "A: try again" break the house rules (gain pop-ups, no key
    hints).

## Goals vs. Non-Goals

* **In-Scope Goals:** the arena for every fight in the Prologue and Chapter 1; A attacks, B options (Item, Run, no Run
  against bosses); dice settle every attack that reaches; foe tells; arenas painted per kind of place; bosses with scenery,
  ranged attacks and phases (second card); same results every run; 60 fps on the RG40XXV; new art for the foes these two
  chapters use (about 12 to 14).
* **Out-of-Scope Non-Goals:** a dodge; a party; changes to encounters, rates, bosses-by-flag or defeat; advantage from
  position; art for the whole monster list.

## Key Decisions & Staging for Next Steps

Settled by the author: the arena (option 3); B opens the options, A attacks; no dodge, dice settle every attack that
reaches; arenas painted per kind of place; bosses: all of the above plus their own scenery.

Settled on 2026-12-06, the author taking every recommendation ("Let's go with your recommendation for all 11 in the
battle"):
1. **Committed strikes.** A strike is committed when its tell starts: if Rowan was in reach then, it reaches and rolls,
   wherever he walks. Moving only helps before a tell begins. Rowan's own swing works the same way.
2. **Anti-kiting.** The arena is one walled screen, and a foe that has gone about 4 seconds without a blow exchanged turns
   bold: its next tell starts from twice its usual reach.
   **Shared reach** (the review's B1, chosen by the author on 6 Dec, answering "A"): both sides use the longer of their two
   reaches, so Rowan cannot hit from outside a foe's reach and step back.
3. **B and drinking.** B pauses the arena, and cannot be opened during a foe's tell. A drink costs Rowan his next round:
   he stands drinking for one round clock, and a strike committed in that time lands and rolls as usual.
4. **Round clock.** Hidden, about 1.2 to 1.5 seconds; at most one settled attack per side per round.
5. **Switch.** `"battle": "menu"|"arena"` in game.json; the menu battle stays as the fallback until C8.
6. **Full arena**, free movement in two directions, as in the mock-up the author played.
7. **Missing foe art:** a still picture that bobs, plus a data check that lists the foes without frames.
8. **Blink and knockback stay, as looks only:** a 0.5 s blink and a short push (about 8 pixels), with no protection from
   the next strike (the round clock already spaces blows).
9. **Numbers shown:** the die face and the one word, the damage floating over the target, and HP bars. AC is not shown.
10. **Run:** a chance roll from the B menu, as today; none against bosses.
11. **Art price:** about $4.50, at most $6, for the Prologue and Chapter 1 foes; spent at card C7, after the design is
    approved.

Order of cards (from the review): C0 the fight's own dice and the fixed clock, applied to today's battle first; C1
`strike()`; C2 the arena behind a switch; C3 the B menu and endings; C4 arena and behaviour data, art fallback; C5 tests;
C6 bosses; C7 foe art; C8 remove the menu battle once all is green.
