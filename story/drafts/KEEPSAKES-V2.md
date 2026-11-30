# Keepsakes v2: fewer finds, each with a use, found in containers (approved 29 Nov, the author: "Ok"; wired)

The author, 29 Nov: "they have to have some use. So either be able to use them in battle or be able to unlock some kind of content
with another character. I would also not overdo it, but maybe have one almost like a little side quest... the toy is something
related to Pella"; "most of the things will be found in crates... barrels and boxes or chests should be the standard thing we need
to get the player used to scanning every time". Choices made the same day: the side quest is Pella's; no throwable stone.

Replaces the table in story/drafts/KEEPSAKES.md once approved. Rules kept: Rowan's thoughts never instruct (the how-to is a game
message, dark box, [yellow] words); no line twice; item cards keep the world's voice.

## The four that stay

| Keepsake | Where (container) | XP on finding | Its use |
|---|---|---|---|
| Old Horseshoe | **a crate by Rowan's own door** (the first container: it teaches) | 5 | Mabel buys it, 1 gp |
| Thornreach Penny | a barrel by the Brass Kettle's door | 5 | show it to Old Hollis: a short tale; Mabel still buys it, 2 gp |
| Carved Knight | a feed sack by the barn door | 5 | **Pella's Knight**, the one side quest (below) |
| Candle Stub | a honey jar by the beekeeper's hives | 5 | kept for Chapter 1: it lights the crypt's dark stair |

Cut: Smooth Stone, Jay's Feather, Corn Dolly, Waystation Token (their pictures stay in assets/ in case).

Every container holds something (no empty ones in the Prologue). A searched one shows its opened picture and says nothing more.

## Finding things: the one how-to

The first time Rowan searches a container (the crate by his door), after his find, once, in the game-message box:

> Barrels, crates and chests often hold things. Search them with [A].

A find then reads, every time: Rowan's own line (the "Rowan picks it up" column, kept from KEEPSAKES.md), then the game message
`Rowan found [the Old Horseshoe].` with its XP.

## Pella's Knight (the side quest)

**New fact, for your OK:** Pella's gran carved toys, and her version of the old story is that the champion who rested in
Brindlemere was a woman. (LORE: the champion was a woman; Hollis tells it as "Sir Cador"; she rested here on her way south.) Nothing
here says more than a village would know: no name, no tomb, no sword.

Picking it up (Rowan, replacing the knight's current line):

> A wooden knight the size of my thumb. Her sword's snapped off. Pella had one just like this when we were small.

Then the quest is added: `Quest added: [The Wooden Knight]`. Its journal line: *I found a little wooden knight in a feed sack by the barn. I think
it was Pella's.*

At the Brass Kettle, Pella has a new reply while Rowan carries it: **"I found something of yours"**

> **Pella:** Is that... my knight! I lost her behind the barn when I was seven. I cried for a week.
> **Pella:** Gran carved her. She said a lady knight slept at the old waystation once, on her way south, the year after the fire.
> **Pella:** Gran always carved her with a braid down her back. 'So nobody forgets she was a woman,' she said.
> **Pella:** She's going on the shelf behind the bar. Here. For bringing her home.

Then: the knight goes to Pella, `Rowan received [a healing draught].` with 25 XP, the quest is done. Journal: *I gave Pella her
knight back. Her gran said the knight who stayed here was a woman.*

(29 Nov, the author: "keep them separate": Pella's third line no longer names Hollis; chosen: the braid.)

## The penny and Old Hollis

Hollis has a new reply while Rowan carries the penny: **"Whose face is on this?"**

> **Old Hollis:** Give it here. Ha! A Thornreach penny. See the three towers on the back? That's the old capital.
> **Old Hollis:** Burned the night the sky went black, three hundred years gone. The ones who got out came down this road.
> **Old Hollis:** Paid for their bread with pennies like this one. Some of that bread was never paid for at all, mind.
> **Old Hollis:** Keep it. Mabel will give you a couple of coins for it, the old magpie.

Once (10 XP); the penny stays in the bag.

## What it needs

- Data only for the containers, the quest, the talks and the XP (no engine card).
- **Pictures:** a barrel, a crate and a small box, each closed and opened: 6 pieces from Retro Diffusion, about $0.36 in all, in
  the painted map's style (like the keepsakes'). Until they exist the containers would be invisible on the map.
- The four cut keepsakes come out of the map, the items list and the Keepsakes count ("Keepsakes 0/4").

## Wired (29 Nov)

The table and the quest live in story/drafts/KEEPSAKES.md; the answers in story/drafts/TALKS.md (`- takes:`, `- gives:`, `- quest:`
are new answer fields). Found while wiring, and settled by the approved plan: Old Hollis already had a remark on the penny ("six
towers") and on the knight ("Sir Cador", carved by his father): the penny's is replaced by the approved answer, the knight's removed
(the knight is Pella's now); the remarks on the four cut keepsakes are removed. Mabel's on the horseshoe and Maren's on the candle stay.
Prices: the horseshoe and the penny get `cost_gp` 2 and 4 (Mabel pays half: 1 and 2 gp); the knight and the candle cannot be sold.


**29 Nov, later:** every container is now one painted on the map (the author: "use the barrels that appear in the painting, not add new ones (just like we do with the doors)"): the penny in the Kettle's barrel (42,20), the knight in the feed sack at the barn door (9,8), the candle in a honey jar by the beekeeper's hives (20,14); the journal line says "in a feed sack by the barn". Pella's "I lost her behind the barn" stays (she lost it long ago).
