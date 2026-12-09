# Action battles, addendum G: the arena's numbers come from the D&D stats

* **Author:** Carlos Morales (decisions); Claude (addendum)
* **Date:** 2026-12-09
* **Approved:** 2026-12-09, the author: "this is awesome"
* **Changes:** battle.json `moves` (each foe's speed, reach, tell, recover, bold, chase, overreach, hand-set since 6 Dec) and
  `arena.hero` / `arena.dodge` (Rowan's speed, reach, roll). After this they are worked out from the SRD stats the game already
  holds (srd/monsters.json, the hero's stats and gear), by fixed rules in the engine. Addendum F's rules (reach at the moment a
  strike lands, the chase, the roll) do not change; only where their numbers come from.

## What the author asked for

9 Dec, after approving addendum F: "trying to future proof this, we should make the parameters (long reach for example) something
that we can deduce directly from the stats in D&D. So it fits the lore and the rules seamlessly."

Today the numbers are hand-tuned and drift from the stats: the rat (walk 20 ft) runs at 70 px/s, faster than the risen (20 ft) at
35; the stirge and the crypt leech have the same stats and different numbers. A new foe needs six numbers invented for it.

## The two scales

* **Distance: 5 ft = 34 room pixels** (6.8 px a foot): a plain 5-ft reach is Rowan's reach today.
* **Movement: 1 ft of speed = 3 px a second**: Rowan's 30 ft is his 90 px/s today. (The arena runs faster than D&D's 6-second
  round, as addendum B's pace already does.)

## The rules

`mod(score) = floor((score - 10) / 2)`, as everywhere in the SRD.

| Number | From | Rule | Why it fits |
|---|---|---|---|
| foe speed | its fastest SRD speed (walk, fly, climb, swim) | ft x 3 px/s | a 40-ft wolf outruns Rowan; a 20-ft risen does not |
| foe reach | its attacks' reach (SRD "reach 5 ft." or "10 ft."; a new field `reach` on an attack, 5 when left out) | ft x 6.8 px | long reach (an ogre's 10 ft, a whip) is the SRD's own |
| foe pace (round) | its speed (addendum B, as today) | 1.3 s x 30 / speed | unchanged |
| tell (the "!") | DEX modifier and CR | 0.6 s - 0.05 s per DEX point - 0.05 s per CR, at least 0.3 s | quick and dangerous foes warn less |
| overreach (the lunge) | its arena speed | speed x 0.1 s | it keeps moving for the tenth of a second it lunges |
| chase | its speed | any speed above 0 | a creature that can move keeps coming |
| bold (impatience) | WIS modifier | 4 s + 0.5 s per WIS point, at least 2 s | a wise foe waits; a mindless one rushes |
| recover, enter | — | 0.6 s each, the rules' own | as today |
| Rowan's speed | his speed in feet (30; the SRD's heavy armour without the STR takes 10 ft off) | ft x 3 px/s | his gear can slow him |
| Rowan's reach | his weapon (the SRD's reach property: 10 ft, else 5) | ft x 6.8 px | a glaive or spear reaches further |
| the roll's distance | DEX modifier, capped as his armour caps it for AC (medium armour +2, heavy 0) | (5 ft + half the DEX modifier) x 6.8 px | heavy armour does not roll well |
| the roll's wait | the same capped DEX modifier | 0.8 s - 0.1 s per DEX point | an agile hero rolls again sooner |
| the roll's time | — | 0.3 s, the rules' own | |

Rowan (DEX 14, speed 30, a 5-ft sword, no armour cap) comes out exactly as tuned today: speed 90, reach 34, roll 41 px, wait 0.6 s.

A foe's entry in battle.json `moves` keeps only its pictures (`frames`, `lunge`'s arc and lift). A number written there still wins
over the rule, for a story reason (a foe that must stand still); CinderKing writes none.

## What it gives (simulated 9 Dec, same bots and fights as addendum F)

| foe | SRD speed | today | from stats: stand | roll well | step back |
|---|---|---|---|---|---|
| rat | 20 | 100% | 100% | 100% | 100% |
| giant rat | 30 | 89% | 89% | 96% | 81% |
| stray dog | 40 | 78% | 73% | 74% | 12% |
| wolf | 40 | 11% | 10% | 5% | 0% |
| giant wolf spider / tomb spider | 40 | 45% | 23% | 23% | 5% |
| stirge / crypt leech | fly 40 | 81% / 95% | 81% | 80% | 21% |
| risen | 20 | 40% | 43% | 100% | 16% |
| thornreach dead | 30 | 79% | 79% | 97% | 74% |
| choir acolyte | 30 | 67% | 67% | 91% | 50% |
| ham thief | 30 | 64% | 64% | 92% | 45% |
| ash shade | 40 | 8% | 7% | 1% | 0% |
| Gate Warden (boss, L3) | 25 | 19% | 19% | 100% | 13% |
| Gravecaller (boss, L3) | 30 | 8% | 8% | 8% | 4% |

What the stats say: a foe slower than Rowan (risen, Gate Warden) can be rolled away from every time; one faster than him (40 ft:
wolf, ash shade, spiders) catches him after the roll, so trading blows and draughts is the way. Standing and trading blows is about
as today, except the 40-ft spiders and the crypt leech, which are faster than their tuned numbers were.

**The Gate Warden, settled 9 Dec.** It was the SRD's Animated Armor with its HP cut to 22; at 25 ft it was a boss beaten by rolling
alone. The author: "lets match the gate warden to some stats of a known strong enemy in dnd. We just copy the stats". Simulated,
level-3 Rowan, no draughts (trading blows / rolling well): Animated Armor uncut 1% / 100%, Bugbear 1% / 23%, Ghast 1% / 34%,
**Wight 1% / 40%**. The author picked the Wight (CR 3 undead warrior, 30 ft, AC 14, 45 HP, Life Drain, XP 700), copied exactly into
srd/monsters.json under the id and name `gate-warden`, "Gate Warden" (its picture, the armour, stays). Open for the Chapter 1 pass:
the plan's "an empty suit of armour" becomes a dead warrior in armour; XP 700 instead of 200 moves Rowan's level after it; the
fight is meant to need draughts and a good roll.

## Where the rules live (approved 9 Dec: "approved")

* **The formulas: `core/arena-stats.js`**, beside `core/hero.js` (whose `derive()` turns the hero's stats into HP, AC and attack);
  pure, tested by card V2DS. After Tuxemon: a monster's battle numbers by formula from its stat block.
* **The knobs: battle.json `arena.from_stats`**, every number in the rule table above (px_ft, speed_px, tell, tell_dex, tell_cr,
  tell_min, lunge, bold, bold_wis, bold_min, recover, enter, roll_ft, roll_dex_ft, roll_time, roll_wait, roll_wait_dex). Left out,
  the engine's defaults, which are CinderKing's. An unknown knob is a data-check error.
* **The tools:** `node tools/arena/stats.mjs` prints Rowan's and every foe's numbers with the stats they come from (`*` marks a number
  written in battle.json); `node tools/arena/sim.mjs` plays N fights a foe through the engine's own rules (stand, roll, step back;
  `--as gate-warden=wight` tries a stat block before copying it).
* **Correction to the table above:** the Thornreach Dead is an ordinary foe (Rowan level 1), not a boss: 22% / 75% / 12%.

## Where

| Where | Change | Who |
|---|---|---|
| `core/arena-stats.js` (new) | `foeMoves(monster, rules)`, `heroMoves(hero, gear, rules)`: the table above, pure | engine card |
| `systems/arena.js` arenaInput | the moves from `core/arena-stats.js`, a number in battle.json over it | engine card |
| `core/content.js` | an SRD attack's `reach` (feet, 5 or more); battle.json moves numbers optional (default included) | engine card |
| `battle.json` | moves keep frames and lunge only; `arena.dodge` and the hero's speed and reach removed | data (Claude) |
| `srd/monsters.json` | `reach` on any attack with more than 5 ft (none of today's 16 foes); the Gate Warden as the Wight (done 9 Dec) | data (Claude) |

One engine card after V2RD (addendum F), which is being built now.
