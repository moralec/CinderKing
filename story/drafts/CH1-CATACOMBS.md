# The Catacombs: foes in sight, finds, the shrine (Chapter 1, Scene 7; draft 5 Dec, unsupervised)

One of Chapter 1's cellars (the form of story/drafts/KETTLE-CELLAR.md, with three forms added 5 Dec: `- gold:`/`- items:` a find, given
once; `- heal:` a shrine; `- sprite:` with no foe, a figure). `## <spot>` is a thing at catacombs#<spot>. A section's `- while:` is its
own condition. The words are story/CHAPTER-1-SCRIPT.md's, Scene 7; the loot is story/CHAPTER-1-PLAN.md layer 6.

## shade-n

- foe: ash-shade
- sprite: foes:ash-shade
- mood: worried
> The air round that shadow is colder than the stone.

## captains-tomb

- while: beaten-cat-shade-n
- items: captains-key
- sound: stone
> A captain's tomb, the lid ajar. A key on a chain round the bones' neck. Sorry, Captain.

## warden

- foe: gate-warden
- sprite: foes:gate-warden
- boss: yes
- mood: worried
> A suit of armour, and no one inside it. It turned its helm when I moved.

## shrine

- heal: full
> A wheat sheaf, carved in stone. Mother Hesk's. It's warmer here.

## stash

- gold: 15
- items: healing-draught
> A cold fire, bedrolls, a stewpot. People have been living down here. Living ones.

## loot-ossuary

- gold: 8
> A purse, still tied to a belt that has nothing left to hold up.

## loot-galleries

- gold: 5
> Somebody's last supper: a heel of bread gone to stone, and a silver spoon.

## loot-vaults

- items: studded-leather-armor
> A soldier's kit. The buckles are good brass.

## loot-flooded

- items: healing-draught
> A little bottle in a bony fist.

## loot-collapsed

- gold: 6
- items: healing-draught
> Coins in the mud, as if someone dropped them running.

## bones-entry

- gold: 10
> Something shines in the bone pile. Old coins. Nobody's coming back for them.

## bones-ossuary

- gold: 10
> A rats' nest in the skulls. There's money in it, all chewed round the edges.

*The foes in sight (the author, 11 Dec, approved: "if you can see it, it can see you"; random fights only where something pops up, in
the sheet's encounters). Each walks its patch (`- walks:`) and comes at Rowan with a ! within `- sees:` steps; `- says:` is the
foe's own line before the fight (the acolytes are living people).*

## dead-oss-w

- foe: thornreach-dead
- walks: walk-oss-w
- sees: 3
- mood: worried
> Bones, walking. There's Thornreach red on the rags.

## dead-oss-e

- foe: thornreach-dead
- walks: walk-oss-e
- sees: 3
- mood: worried
> Another one. It drags its foot like it still hurts.

## dead-gn

- foe: thornreach-dead
- walks: walk-gn
- sees: 3
- mood: worried
> This one still has a soldier's belt on.

## dead-gs-e

- foe: thornreach-dead
- walks: walk-gs-e
- sees: 3
- mood: worried
> Its jaw keeps moving. Nothing comes out.

## dead-gs-w

- foe: thornreach-dead
- walks: walk-gs-w
- sees: 3
- mood: worried
> They don't stop, do they.

## risen-col

- foe: risen
- walks: walk-col
- sees: 3
- mood: worried
> A Risen, down here too. It smells of wet earth.

## aco-1

- foe: choir-acolyte
- walks: walk-camp
- sees: 3
- says: You've no business down here, boy. The Choir is singing.

## aco-2

- foe: choir-acolyte
- walks: walk-camp
- sees: 3
- says: He hears every step you take. So do we.

## aco-3

- foe: choir-acolyte
- walks: walk-stash
- sees: 3
- says: Get away from our things!

## dead-hall

- foe: thornreach-dead
- walks: walk-hall
- sees: 3
- mood: worried
> One more, right by the door. Like it's keeping watch.

## dead-hall-2

- foe: thornreach-dead
- walks: walk-hall
- sees: 3
- mood: worried
> Two of them. Whatever's in there, they're guarding it.
