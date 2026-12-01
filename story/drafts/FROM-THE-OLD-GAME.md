# From the old game (approved 30 Nov)

The fourteen strings the Prologue takes from the two old builds of the game, moved into the repository once so that the story
compiler opens no folder outside it (design docs/designs/compiler-any-game/design.md, Q6, approved by the author 30 Nov). The
Prologue's sheet (story/sheets/P.json) lists this file under `quotable`, and quotes these strings like any other approved text. The
quest names and the monster's name are quoted from here by story/quests.json. Nothing here is new writing: each string is in the
game today, in cinderking/data/story/P.json.

How the compiler reads it: each string is one paragraph under a heading that says where it came from (CK96A: the build before
CK-148; CK148C: the build with CK-148's data). To change one, change it here and in the sheet or in story/quests.json together.

---

## quest name: lost-things            (CK96A, data/world.json, quests.side)

Lost Things

## quest name: cellar-rats            (CK96A, data/world.json, quests.side)

Rats in the Kettle

## quest name: the-restless-crypt     (CK96A, data/world.json, quests.main)

The Restless Crypt

## the monster's name, cellar-rats step 1   (CK96A, data/world.json, quests.side, the defeat step's `as`)

the Ham Thief

## mabel-fenn, Scene 0, her second line     (CK96A, data/world.json, npcs)

My sister Greta hunts in Pinewatch. Tell her to write.

## mabel-fenn, Scene 0, her third line      (CK96A, data/world.json, npcs)

I sell Pella at the Kettle more lamp oil than the rest of the village.

## journal: cellar-rats, stage 0            (CK96A, data/journal.json)

Pella at the Brass Kettle looks worried about something.

## journal: cellar-rats, stage 2            (CK96A, data/journal.json)

The Ham Thief is dead: a giant rat. Pella will want to know her cellar is safe.

## journal: cellar-rats, done               (CK96A, data/journal.json)

Pella's cellar is safe. The rat had nested in a crate that is not hers, stamped with a ring of ash.

## pella-thrushcombe, Scene 7, while the rat lives     (CK148C, data/world.json, quests.side, cellar-rats `wait`)

It is still down there. I can hear it chewing.

## pella-thrushcombe, Scene 7, her thanks              (CK148C, data/world.json, quests.side, cellar-rats step 2; cut to its first two words, the author 24 Nov)

Bless you.

## pella-thrushcombe, Scene 7, the crate               (CK148C, data/world.json, quests.side, cellar-rats step 2)

Odd thing: it nested in a crate that is not mine. Stamped with a ring of ash.

## pella-thrushcombe, Scene 7, after the mission       (CK148C, data/world.json, npcs, after done:cellar-rats)

Back behind my own bar, thanks to you. That ham is avenged.

## pella-thrushcombe, Scene 7, after the mission, her second line   (CK148C, data/world.json, npcs, after done:cellar-rats)

I asked Mabel about the crate. She sells nothing stamped with ash.
