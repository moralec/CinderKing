# Thornwood's graveyard: the two Risen (Chapter 1, Scene 4; draft 5 Dec, unsupervised)

Read by the story compiler as one of Chapter 1's cellars (STAGING "cellar" in tools/story/emit_engine.py; the form is
story/drafts/KETTLE-CELLAR.md's): `## <spot>` a thing at thornwood#<spot>, `- foe:` the fight, `- sprite:` in plain sight, `> ` Rowan's
look the first time. The words are story/CHAPTER-1-SCRIPT.md's, Scene 4. They are there from Rowan's arrival until beaten. Since 11 Dec they walk (the author: "appear in the game as other character (and approach with the exclamation mark to fight when in reach)"): `- walks: <zone>` wanders the zone, `- sees: <n>` is how near Rowan comes before one spots him; the person is cast.json's tw-risen-1 and tw-risen-2.

## risen-1

- foe: risen
- walks: risen-graves-1
- sees: 3
- mood: worried
> It's wearing livery. Rotten through, but there's a thorn on it, and a bell.

## risen-2

- foe: risen
- walks: risen-graves-2
- sees: 3
- mood: worried
> Another. This one still has a ring on its finger bone.

## risen-3

A third Risen, a little further from the open graves (the author, 16 Dec: "add a third risen? It is in line with the 3 open
graves. Maybe we put it a bit further"): south-east of them, below the big tomb.

- foe: risen
- walks: risen-graves-3
- sees: 3
- mood: worried
> A third. This one still has its boots on.

## heather

Heather for Elin (story/CHAPTER-1-EXTRAS.md, part 3): in plain sight in the graveyard's far corner, from the day Rowan comes until
long after; taken once.

- while: left-for-thornwood
- items: heather
- sprite: keepsakes:heather
- mood: calm
> Heather, growing wild against the wall. Mother liked it better than roses. She said roses gave themselves airs.

## camp-thug

The bandit's friend by the fire past the east bridge (story/CHAPTER-1-SCRIPT.md, "The east bridge toll"; the author, 16 Dec: "The
thug only reacts when you kill the first bandit if you approach and attacks immediately"): there only once the bandit is beaten;
one shouted line (the author, 16 Dec: "No interaction just a 'you fool, you are gonna regret attacking my friend' or something"), then the fight.
He sees Rowan on the bridge (the author, 16 Dec: "the tug comes as he is moving on the bridge"): three steps from the middle of the
bridge, which covers it end to end and nothing else (not the chapel window, not the road graves). Until then he sits by the fire (`tw-thug-seated`, the setup's places).

- foe: thug
- says: You fool. You'll regret what you did to my friend.
- while: beaten-tw-bandit
- walks: camp
- sees: 3
- sees-from: bandit
- backdrop: forest

## bandit

The bridge toll (story/CHAPTER-1-SCRIPT.md, "The east bridge toll"; the author, 16 Dec): a person with his face and a talk like
everyone's. He sees Rowan, comes to him, and his talk is the setup's scene `tw-bandit-toll`: he blocks the bridge for good, and
only a fight gets Rowan across (the author, 17 Dec); a Charisma check on "I'm looking for the graveyard" gets the way pointed
(`asked-tw-bandit`), never the bridge. Beaten, the thug by the fire comes. He sees Rowan six
steps away (the author, 16 Dec: "the bandit approaches Rowan on the road"), so he walks off the bridge to meet him on the road;
the circle reaches no other look, person or pop-up spot.

- foe: bandit
- while: left-for-thornwood
- walks: bridge
- sees: 6
- facing: left
- runs: tw-bandit-toll
