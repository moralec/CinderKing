# At most two screens (approved 29 Nov)

The author, 29 Nov: "Things like posts should have only a single screen. Let's minimize the things that have multiple pages. 2 should
be the max."

The rule, from now on: **a sign or notice is one screen; anything else is at most two.** The compiler will refuse a longer one, so a
new line can't slip past. One screen holds up to about 19 rows of text (fewer with the face and the replies), so most lines below are
the same words on fewer screens. Where words change, they're marked *(new words)*. A `/` is a screen break.

## Signs: one screen

**The crossroads signpost** (3 to 1)
> The old signpost, its paint long gone grey. North: Larkspur Fields. East: Thornwood. South: Willowfen. West: Wrecker's Coast. Under
> WEST someone's scratched: "and mind the hag's lights."

*(new words: "on the Thornreach road" dropped to fit)*

**The notice board** (4 to 1)
> Notices, pinned three deep. HARVEST HOME at the chapel, first dawn after the wheat is in: bring a dish, bring a bench. LOST: a brown
> goose called Duchess; ask at the Kettle. HONEY at the beekeeper's door. Knock gently.

*(new words: each notice shortened; "The ink's run in the rain", "of Aurelan", "Last seen chasing the ducks off the pond" and "The bees
do not like surprises" go)*

## Talk: two screens

**Pella, "Need a hand behind the bar?"** (3 to 2)
> You? Behind my bar? You'd drink the profits. Look at you, though. When did you get so tall? You'll be a proper man one of these days,
> Rowan. / Don't look so pleased with yourself. It wasn't a compliment. It was a warning to my barrels.

**Pella, "Remember when we were small?"** (3 to 2)
> You followed me everywhere. Like a duckling. You fell in the pond trying to catch me a frog, and Orwyn fished you out by the collar. /
> You did catch it, though. I kept it a whole week. Don't you dare tell anyone.

**Pella, "I found something of yours"** (4 to 2)
> Is that... my knight! I lost her behind the barn when I was seven. I cried for a week. Gran carved her. She said a lady knight slept at
> the old waystation once, on her way south, the year after the fire. / Gran always carved her with a braid down her back. "So nobody
> forgets she was a woman," she said. She's going on the shelf behind the bar. Here. For bringing her home.

**Old Hollis, "Whose face is on this?"** (4 to 2)
> Give it here. Ha! A Thornreach penny. See the three towers on the back? That's the old capital. Burned the night the sky went black,
> three hundred years gone. The ones who got out came down this road. / Paid for their bread with pennies like this one. Some of that
> bread was never paid for at all, mind. Keep it. Mabel will give you a couple of coins for it, the old magpie.

**Orwyn, "Tell me about my father"** (3 to 2)
> He was the best tracker the Greenway had. Quiet man. Stubborn. Like you. He'll be back. You'll see. / He packed that chest the night
> before he left. Wouldn't tell me what was in it.

**Orwyn, "I'm curious about the Wardens"** (3 to 2)
> The Wardens of the Greenway? A handful of rangers, lad. No more than that. They keep the forest roads open between the towns. No
> banners, no castles. A green cloak, a good bow and a long walk. / Villages love them. Cities have never heard of them. Your father
> liked it that way.

**Orwyn, "And the Hollowhorn Hills?"** (3 to 2)
> Goblins came down off the high moor two winters back and took the sheep farms one by one. Sergeant Brakenridge holds what's left,
> with too few men. / The Wardens asked for your father by name. Nobody reads a trail like Daveth. His letters came every month. Then,
> in the spring, they stopped.

**Orwyn, "Were you really in the watch?"** (3 to 2)
> Twenty years in the Highmarrow watch. That oak shield and I kept the library gate, nights. A quiet post. Too quiet for most. I spent
> it reading by the lamp, every book they'd let me borrow. / When my knee gave out I came home with a cart full of them. Taught you
> your letters out of them, didn't I?

**Orwyn, "All those books of yours?"** (3 to 2)
> My house is more shelf than house. Histories, herbals, sea charts, a dwarf's grammar I still can't read. The Loremistress of
> Highmarrow still writes to me, now and then. She says I have the best library south of the hills. She's being kind. / Come and read
> whenever you like. A man who reads is never only where he stands.

**Orwyn, "C'mon, tell me something new."** (3 to 2)
> Something new? Hm. He couldn't carry a tune in a bucket. Sang anyway, every time we took the boat out. Scared off more fish than he
> ever caught. / That's all you'll get out of me today, lad.

**Orwyn, "Hollis told me about the dragon"** (3 to 2; the break moved so the screen with his four replies under it fits)
> Hollis and his dragon. Every child in Brindlemere's had that one. I'll tell you a thing he gets wrong, though. Sir Cador? My
> grandmother always said the champion was a woman. And that she came through here once, on her way south. / Don't tell Hollis I said
> so. He'd never forgive me.

## Scenes: two screens

**Orwyn in the storm** (4 to 2)
> There you are. Look at you: your father to the life. Feel that wind? A big storm is coming, lad. / I'd get some rest if I were you.
> We can go fishing in the morning. Go on. Inside with you.

**The night** (3 to 2)
> A bell. Far off, towards Thornwood. / The rain's stopped. The bell's stopped. I lie awake a long time. Then I sleep.

## Old Hollis's tale: stays long

**The author, 29 Nov: "Keep it long"** for the tale, and for the rest: "This is all approved. Awsome". The tale is the one line the
compiler lets past two screens (emit_engine.LONG_OK). The chain below was the proposal, not taken.

### The proposal, not taken: four short answers

The tale is the one long story in the Prologue. Cut to two screens it loses everything, so instead it becomes a chain of questions,
each answered in at most two screens (the "chained topics" Talk Depth uses, approved 28 Nov). Rowan asks the next question only if he
wants to hear more.

1. **"Sit down"**
   > Three hundred years ago, give or take a winter, there was a kingdom called Thornreach, and a dragon called the Cinder King, and the
   > dragon ate the kingdom in a night. You know that bit. Everyone knows that bit. / What they don't know is Sir Cador. The king's own
   > champion, the biggest man in Thornreach, with a beard you could hide a goose in.
2. **"What did Sir Cador do?"** *(new reply)*
   > When the city burned he took the king's sword, Winter's Tooth, the one the dwarves made, and he walked out through the fire with
   > it. Not ran. Walked. / My grandmother's grandmother saw him go past this very pond. That's why the ducks won't nest on the east
   > bank, she said. Still won't. Go and look.
3. **"Did he find the dragon?"** *(new reply)*
   > Seven years he hunted it. Seven years! Up through the Emberscar where the ground still smokes, to the mountain at the end of the
   > world. And at the mouth of Cindermaw, Sir Cador and the Cinder King had it out. / The dragon breathed, and the shield melted.
   > Cador swung Winter's Tooth, and it went into the beast's chest a hand deep. And broke. Snapped clean in three. The dragon screamed
   > so loud they heard it in Saltmere, and crawled back into the mountain. He hasn't come out since.
4. **"And Sir Cador?"** *(new reply)*
   > The lords built a wall across the road, the Cindergate, to keep him in. And Cador? Some say he died on the mountain. Some say he
   > came home and kept bees. I say he's up there still, standing guard, with three pieces of a sword in his pack. / Is it true? Of
   > course it's true. The dragon part, anyway. The rest I might have improved. *(then, as today: "Orwyn's things? ... Look where nobody
   > looks." while Lost Things is on, or "Orwyn's been hollering for you, lad. Go on.")*

The tale's XP and "heard the tale" flag move to the last answer, so it still counts only when Rowan has heard it all.

## What else changes

- A compiler check: a sign or notice (a thing whose sprite or name is a sign, post or notice board) with more than one screen, or any
  other line with more than two, fails the compile and names the line.
- No engine change.
