# Asking before doing (approved 2 Dec)

The author, 2 Dec: "just like you interact with people you may have the option to interact with things. Like 'Place candle in
the rack' / yes / no. Pokemon has a lot of this input." Approved the same day: "I like all of them. And I think in this case yes
should be the default. A bit like starting a fight is meant to happen. That is not as bad as drinking by accident." So Yes is the
first answer and where the cursor starts in every one, fights included. And the answers are always the same two (the author, 2 Dec:
"I would say the answer is always Yes / No. That is more a way to make it standard"): `## answers` below.

Same shape as the bed ("Sleep now?" **[Yes]** **[Not yet]**, PROLOGUE-SCRIPT.md Scene 5): Rowan's look, then his question as a
thought, then the answers in the choice box (A picks, B is the last answer). The question comes back each time until he says
yes, as the bed's does.

The story compiler reads this file (staging "prompts", tools/story/emit_engine.py `prompts`). Grammar: `## <thing id>`, then

- `- ask:` his question. The answers are `## answers`'s `- yes:` and `- no:`, the same for every question.
- Part 1, a thing that acts on A today: `- when:` the condition of the entry that gets the question (as the thing has it), and
  `- look:` lines of that entry said before the question (none: only the question). Everything else the entry does today
  happens on Yes, unchanged; No does nothing.
- Part 2, a thing that is only looked at today: `- flag:` the flag Yes sets (in story/flags.json) and `> ` lines, said once on
  Yes. The question follows the thing's look until he has said yes; afterwards only the look.

## answers

- yes: Yes
- no: No

# Part 1: things that act at once today, and ask first now

## chapel-candles

Rowan has the candle stub. Yes: he sets it beside the old one and lights it (the heal and 50 XP, as today).

- when: has:candle-stub
- look: A rack of dawn candles. One burns at the end of the row, low and steady. Someone has kept it lit for two winters.
- ask: Set my stub beside it and light it?

## fathers-chest

Orwyn's search done, the brass key in the bag. Yes: the key turns (his father's things and note, as today).

- when: done:lost-things has:brass-key
- ask: Father's key is in my hand. Open it?

## cellar-sacks

A giant rat. Rowan's look ("The sacks are moving.") stays as it is, the first time only.

- when: stage:cellar-rats:1 not:beaten-cellar-sacks
- ask: Kick them and see?

## cellar-kegs

A giant rat. The look ("Something hisses behind the kegs. Something big.") stays, the first time only.

- when: stage:cellar-rats:1 not:beaten-cellar-kegs
- ask: Look behind them?

## ham-thief

The mission's last fight, in the crates. The look ("A crate stamped with a ring of ash...") stays, the first time only.

- when: stage:cellar-rats:1
- ask: Pull the lid off?

# Part 2: new small things to do, as in Pokémon (once each, no reward)

## chapel-bell-rope

- flag: pulled-bell-rope
- ask: Give it a pull?
> My hand's on the rope. One pull and Maren would be here before the bell stopped swinging. I let go.

## chapel-altar

- flag: prayed-altar
- ask: Say a word for the road?
> "Aurelan, keep the road short and the nights warm." Mother's words. I haven't said them since she went.

## well

- flag: drew-well
- ask: Draw a bucket?
> Cold enough to make my teeth ache. Best water in the valley, Maren says, and for once she's right.

## pond

- flag: skipped-stone
- ask: Skip a stone?
> Three skips. Four, if nobody was counting. Orwyn always gets six and never lets me forget it.
