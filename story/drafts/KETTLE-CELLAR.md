# The Kettle's cellar (stage 2 of the Prologue: Rats in the Kettle; approved 30 Nov: "This sounds great")

The plan: story/drafts/PROLOGUE-THREE-STAGES.md ("The cellar fights"), approved by the author on 29 Nov ("change the order so the
storm happens AFTER beating the ham eater"). Three rats in plain sight; the painted things searched with A; two of them hide a giant
rat, the corner crate stack hides the Ham Thief; the barrel rack by the stairs holds a healing draught. The cellar is the painted
room (art/machine/out/kettle-cellar/p01): only what is painted can be searched (the author, 29 Nov: "use the barrels that appear in
the painting, not add new ones"), and a group counts as one ("if they are together they count as one"). It has one crate stack, so
the two giant rats hide in the sacks and behind the kegs.

The story compiler reads the sections below (STAGING "cellar" in tools/story/emit_engine.py). `## <spot>`: a thing at
kettle-cellar#<spot>. `- foe:` a fight (a monster of data/srd/monsters.json); `- sprite:` a foe in plain sight (no sprite: hidden in
the painted thing, a fight when searched). `- title:` a container on the loot screen, `- items:` what it holds (none: empty). `- mood:`
Rowan's face. `> ` Rowan's look, the first time only (at most one line each, never repeated). `## enter`: Rowan's thought on the
first step down while the mission is open. Fights run while the mission is open; a beaten foe stays beaten, a fled one stays where
it was; the loot containers are open any time.

## enter

- on: enter kettle-cellar from brass-kettle
- mood: worried
> Something scrabbles in the dark. More than one something.

## rat-a

- foe: rat
- sprite: foes:rat

## rat-b

- foe: rat
- sprite: foes:rat

## rat-c

- foe: rat
- sprite: foes:rat

## sacks

- foe: giant-rat
- mood: worried
> The sacks are moving.

## kegs

- foe: giant-rat
- mood: worried
> Something hisses behind the kegs. Something big.

## crates

The Ham Thief's crate (STAGING "defeats" cellar-rats step 1, `search`): searched while the mission is open, the fight.

- mood: worried
> A crate stamped with a ring of ash. Something inside it is eating.

## rack

- title: THE BARREL RACK
- items: healing-draught
- mood: calm
> Pella's barrel rack. Something is tucked behind the end barrel.

## shelf

- title: THE SHELF
- mood: calm
> Jars and rounds, all sealed tight. Nothing has got at these yet.
