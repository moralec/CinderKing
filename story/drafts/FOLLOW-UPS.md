# Follow-ups: what Rowan asks the second time (DRAFT, wired 28 Nov, to review)

The author's rule, 27 Nov: "for the flags, once you ask a quesiton once (tell mea botu my father) you should not be able to ask it
again. Insted either it dissapear or a follow-up appears (e.g. Cmon, tell me something I do not know already)". The author then said
"wire everything now": these words are in the game already (engine card V2RA, steps 820-824) and wait for his review here. To change
one, change its lines below and run the story compiler (`python3 tools/story/compile.py P --emit engine --out <dir>`): it reads this
file (STAGING "follow-ups" in tools/story/emit_engine.py) and the words go into the pack as new text.

**Since 29 Nov** (the author: "Is better that we do not have a continuation for everything"): `once` is the default; a
follow-up only where it repeats something the player needs (a hint) or the author asked for it (the father).

How it plays: a reply Rowan has picked once is either gone from the list (`once`) or replaced, in the same talk and every talk after,
by its follow-up: a new reply in his words with its own answer, which he may ask as often as he likes. The game remembers which
replies were asked (the save's `asked`). A reply that ends the talk ("See you, Pella", "I'm going", "I'll keep looking") is never
hidden and never has a follow-up.

How the compiler reads it: a section `## <person>: <reply as the script words it>` is one reply of that person, in every talk of
theirs that has it (Pella asks about the noise in the morning and again after the key: one reply, asked once). When the same words
are asked under different conditions with different answers, the heading ends with the condition in brackets, the talk's or the
reply's own: `## orwyn: Tell me about my father (done:lost-things)`. Under it, either a line `once` (the reply goes), or a line
`then: <what Rowan says now>` (29 letters at most: one row of the reply box), an optional `mood: <mood>` for the answer, and the answer's
pages, one line starting with `> ` each, in order (A turns the page). Other lines are notes and are not read.

**Since 1 Dec** (design compiler-any-game, fixed ids): each section has exactly one line `- id: <id>`, the reply's id as the
save's `asked` holds it. It starts with the person's id and a dot, and it is written once and never made from the words: when
a reply is reworded, the heading and the sheet change and the `- id:` line stays, so a save that has asked it still finds it. A
section with no `- id:`, or an id used twice, stops the compile.

Sources: story/PROLOGUE-SCRIPT.md (Scenes 0 to 3: Pella's and Orwyn's lines, the voice); the finds (the draught in the north grass across
the road, the shield in the reeds by the water, the key in the magpie's nest in the west trees); Fenn's Store sells rations (Scene 0,
Mabel). Nothing new about the father, his chest or the crypt: Orwyn knows no more than the script lets him say.

---

## pella-thrushcombe: What's that noise downstairs?

- id: pella-thrushcombe.whats-that-noise-downstairs

Morning and after the key. The rats become her mission in Scene 7 (Rats in the Kettle); until then she will deal with it.

once

(29 Nov, the author: "Lets remove still those rats and any more of that cheese. Is better that we do not have a continuation for
everything." Was: "Still those rats?" / "Still at it. Scratching all night long." ...)

## pella-thrushcombe: Anything to eat?

- id: pella-thrushcombe.anything-to-eat

"On the house... this once." The second time she holds her to it.

once

(29 Nov, removed with the rats one. Was: "Any more of that cheese?" / "This once, I said. Mabel sells rations, if you've the coin.")

## pella-thrushcombe: Seen anything of Orwyn's? (stage:lost-things:1-3, moonpetal-bottle-at-1)

- id: pella-thrushcombe.seen-anything-of-orwyns.stage-lost-things-1-3

Her hint (the draught). The follow-up gives the same place again, shorter, so the hint is never lost. The draught lies in one of four spots, picked each game (the author, 18 Dec); this is spot 1. The id is the one from before the spots, so old saves keep it.

then: Where was that glint again?
> Across the road, north side. In the grass. Honestly, Rowan.

## pella-thrushcombe: Seen anything of Orwyn's? (stage:lost-things:1-3, moonpetal-bottle-at-2)

- id: pella-thrushcombe.seen-anything-of-orwyns.stage-lost-things-1-3.spot-2

Her hint (the draught). The follow-up gives the same place again, shorter, so the hint is never lost. The draught lies in one of four spots, picked each game (the author, 18 Dec); this is spot 2.

then: Where was that glint again?
> On the chapel path. Honestly, Rowan.

## pella-thrushcombe: Seen anything of Orwyn's? (stage:lost-things:1-3, moonpetal-bottle-at-3)

- id: pella-thrushcombe.seen-anything-of-orwyns.stage-lost-things-1-3.spot-3

Her hint (the draught). The follow-up gives the same place again, shorter, so the hint is never lost. The draught lies in one of four spots, picked each game (the author, 18 Dec); this is spot 3.

then: Where was that glint again?
> Under the big tree behind the Kettle. Honestly, Rowan.

## pella-thrushcombe: Seen anything of Orwyn's? (stage:lost-things:1-3, moonpetal-bottle-at-4)

- id: pella-thrushcombe.seen-anything-of-orwyns.stage-lost-things-1-3.spot-4

Her hint (the draught). The follow-up gives the same place again, shorter, so the hint is never lost. The draught lies in one of four spots, picked each game (the author, 18 Dec); this is spot 4.

then: Where was that glint again?
> In the garden by your house. Honestly, Rowan.

## pella-thrushcombe: Seen anything of Orwyn's? (stage:lost-things:4)

- id: pella-thrushcombe.seen-anything-of-orwyns.stage-lost-things-4

All three found: "the hints stop". Nothing more to ask.

once

## orwyn: Any idea where they went?

- id: orwyn.any-idea-where-they-went

While the search is on. The follow-up adds no find: it points at the kinds of place (the water, up high) his first answer names.

then: Nothing else to go on?
> The edges, lad. Where the wind drops things.
> Look low, by the water. And look up, too. The wind doesn't only blow along the ground.

## orwyn: Tell me about my father (active:lost-things)

- id: orwyn.tell-me-about-my-father.active-lost-things

The author's own example. A small thing about the man, nothing about where he went.

then: C'mon, tell me something new.
> Something new? Hm. He couldn't carry a tune in a bucket. Sang anyway, every time we took the boat out. Scared off more fish than he ever caught.
> That's all you'll get out of me today, lad.

## orwyn: Hollis told me about the dragon

- id: orwyn.hollis-told-me-about-the-dragon

A tale told once.

once

## orwyn: Tell me about my father (done:lost-things)

- id: orwyn.tell-me-about-my-father.done-lost-things

After the key: the Scene 1 lines and the chest. The second time he sends Rowan to the chest.

then: Anything more about him?
> Whatever he wanted you to have, lad, he put in that chest. Not in me.
