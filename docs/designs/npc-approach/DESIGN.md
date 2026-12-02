# People who spot Rowan and come to him (design, approved 2 Dec)

The author, 2 Dec: "Pokemon has this strategy to make things moving alone, when sometimes you enter a new room and a NPC approaches
you (usually with a ! sign and then they come). We should implement this. For example when he approaches the pond and first see
the old man, or when Pella is out of the bar to tell him about the rat. That also means that they can move to a different place
after the interaction (e.g. Pella back to the bar, or the old man into his house)."

## What a player sees

1. Rowan walks near someone who wants him. He stops (the keys do nothing for the moment).
2. A **!** pops up over the person's head, with a short sound, for about half a second.
3. The person walks to Rowan, stops beside him, and both turn to face each other.
4. The person's talk opens as if Rowan had pressed A: the same lines, choices and missions as today.
5. When the talk ends, the person walks off to where they belong next (Pella into the Kettle) and is gone; the keys work again.

Each one happens once. If the player talks to the person first (walks up and presses A), it does not happen: the talk is the
same either way.

## The two first uses (the Prologue)

| Who | When | Where it starts | After the talk |
|---|---|---|---|
| Orwyn | Before his mission ("My father's things"), the first time Rowan comes within a few steps of the pond bench | the paths into the pond's south-west corner | Orwyn walks back to the bench and sits where he is today |
| Pella | Out of the house after the chest, while she waits at the well with the rat mission | near the well | Pella walks to the Kettle's door and goes in; she is behind the bar from then on (as today, by the mission's stage) |

Orwyn "into his house" (the author's example) would move where the player finds him for the rest of the search, which changes the
script (Scene 1 says he waits by the pond). Proposed: he stays at the pond in the Prologue, and "walks home" is used from Chapter 1
on; say if you want it now.

## The engine pieces (each copies a proven pattern)

| Piece | What it does | Copies |
|---|---|---|
| **A step-on trigger** (`on: reach`) | runs a script when Rowan steps onto one of a set of cells (a box drawn on the map, or cells named in the story), once, when its condition holds | Pokémon's map *coord events* (a cell, a condition, a script); Solarus's *sensor* entity; Tuxemon's event box with its `is player_at` condition |
| **The ! bubble** (`emote`) | shows a small mark over a person's head for a moment (`!` now; `?`, `...` later) | Pokémon's `emote_exclamation_mark` movement action (the trainer's "!") |
| **Walk to the hero** (`move` with `to: hero`) | the person walks the shortest way to the cell beside Rowan that faces him, then both turn | Pokémon's trainer approach (walk until next to the player); Tuxemon's `char_move` / `char_face_char` |
| **Talk from a script** (`talk: <who>`) | opens that person's talk as if A were pressed, and waits for it to close | Tuxemon's `translated_dialog` run from an event; Pokémon's `trainerbattle`/`msgbox` after the approach |
| **Walk off and leave** | already there: `move` to a place, then `place: null` | (existing: steps 135 and 121 in `engine/main.js`) |

Where people stand stays as it is: the story's `places` (who is where, by condition), as Solarus and Tuxemon decide an NPC's
presence by a save value. The walk off only shows the change; on the next visit the places put them where they belong.

Nothing CinderKing-specific goes into the engine: the trigger, the bubble, `to: hero` and `talk` are general; which people, where
and when are story data (the sheet and a draft file, compiled like every other trigger).

## How it is written (the story side)

A new draft section per approach, compiled into a trigger, for example:

```
## pella-rats
- who: pella-thrushcombe
- near: brindlemere#pella-well 3        (the cells within 3 steps of her spot, on Rowan's side)
- when: stage:cellar-rats:0
- then: brass-kettle#door               (where she walks off to; none: she stays)
```

## Tests

- engine: a review test for each piece (the trigger fires once on the cell and not before its condition; the bubble shows and
  goes; the walk ends beside the hero facing him; the talk opens and the script waits for it).
- the Prologue play-through: the two approaches happen at the right moment, the talk is the same as by A, and Pella is behind
  the bar afterwards.

## Size

About one session: the four engine pieces with their tests, the compiler's reader for the draft, the two Prologue uses.

## The author's answers (2 Dec)

- "Orwyn after his talk > stays in the pond but wanders to a new location": after the hand-over Orwyn walks to a new spot by the
  water and stands there for the rest of the search (the places put him there while the search is on).
- "Lets do Maren but she comes to him when he enters her house": in the morning, when Rowan walks into Maren's cottage, she sees
  him and comes to the door with the Chapter 1 mission. That one starts on entering the room (the engine's `enter` trigger), so
  it needs no step-on cells.
