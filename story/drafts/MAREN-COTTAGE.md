# Maren's cottage, the pilot house (approved 28 Nov, prologue review: the room as painted, Maren inside in the morning, the ledger keeps its one page, the book's three chapters to write)

Card CK-165 (the plan's block 3 item 12: "A pilot house (Maren's cottage): painted room, her bookshelf, two things to look at, words
for approval"). The room is painted (board/designs/maren-cottage/p01-room.png, beside Rowan's house in p01-beside-rowan.png; one
Gemini call, $0.07; spec art/machine/rooms/maren-cottage.json). At your "wire everything now" (27 Nov) it is in the game for you to try: the door "maren" on the village map leads in (marked
walk grid and spots, data/maps/maren-cottage.tmj), and the three things below answer A. Everything here waits for your review.

Sources: story/LORE.md (Brindlemere was a waystation on the Thornreach road; after the Night of Ash the village fed the survivors and
buried those who died on the way; the champion rested here; only the chapel's records and Hollis remember, muddled), COMPENDIUM.md
(the honey, the duck pond, Mother Hesk's Harvest Home), CHAPTERS.md (Maren sends Rowan east; the ash-ring token she does not
know; it was the bell's founder's mark until 12 Dec). Nothing about the crypt's secret. Each line is narration (no face) unless it says Maren; each sentence a row.

## When Maren is home

Today Maren stands outside her door (the Prologue's places). Proposal: in the morning, after she gives the mission, she goes back in and
sits at her desk; A on her there gives one line, never about Rowan's quest:

> **Elder Maren:** Two hundred souls, and every one of them owes the chapel a candle. I write it all down. Somebody has to.

## Her bookshelf: one book

**The Brindlemere Rolls** (blurb on the shelf page: "Maren's copy of the village records, the oldest pages in another hand."), three
short chapters in the approved reader, each with a picture like book 1's:

1. *The Waystation* - when Brindlemere was a stop on the Thornreach road: carters, a well, a stone house that fed travellers.
2. *The Year of Ash* - the old clerk's list: "fed: 340; buried by the road: 41"; a woman in armour who rested three days and paid in
   star-shaped coins (a wink at Hollis's tale, never named).
3. *Harvest Homes* - a light chapter: the best honey, the duck that would not leave the chapel, the year the bell rang for a wedding
   twice.

Each chapter about 150 words, drafted after you agree the outline.

## Things to look at (A on them; wired 28 Nov, to review)

The story compiler reads the sections below (STAGING "looks" in tools/story/emit_engine.py): a section `## <thing id>` is one thing at
its spot in the room, each `> ` line one page of narration. Change the words here and recompile.

## maren-painting when asked-knight

The same, once Rowan has Pella's story of the lady knight (the author, 11 Dec: "this is awesome"; page G3Rv3mwY9kZRRg2jMJPKCp).

- vista: maren-painting
> The old waystation, back when it had a roof. A woman in armour is sitting on the well.
> In the corner, in faded paint: "The Waystation, the year of the Ash." Is that Pella's lady knight?

## maren-painting

The painting on the top wall (maren-cottage#painting, faced from 5,2): shown full screen (data/vistas.json `maren-painting`,
until A), then Rowan's lines. The woman in armour on the well is the champion of the Rolls and Pella's carving (11 Dec; it was
"A small painting: a stone house by a long road, under a dawn sky." / "The Waystation, before the Ash.").

- vista: maren-painting
> The old waystation, back when it had a roof. A woman in armour is sitting on the well.
> In the corner, in faded paint: "The Waystation, the year of the Ash."

## maren-hearth

The hearth (maren-cottage#hearth): what is cooking.

> Barley and onion stew, with a ham bone in it.
> It smells better than anything at home.

## maren-ledger

The open ledger on the desk (maren-cottage#desk, faced from 2,7).

> The village ledger, open at this week: "Thatch for the chapel roof. Pella's barrels in."
> Under it, in the same hand: "Ask Hollis to stop telling the children about dragons. M."

---

**Open points for you:**

1. The room as painted? (The door came out in the middle of the bottom wall, not the left: fine either way.)
2. Maren inside in the morning, or always outside?
3. The ledger: this timeless page, or (once things can change with the story) after the storm "Bell rang at the dead of night.
   From Thornwood? M." / "Ask Tobin."?
4. The book: these three chapters, or other ones?
