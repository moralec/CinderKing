# Rowan's tips (approved 28 Nov; wired)

The author, 28 Nov: "what are your thoughts on having some of his own reflections as tips! like 'I should put this on' or 'I can
finally hunt down some rabbits in the tall grass'" -> "yes". Each tip is a thought in Rowan's voice, with his face, said once, at the
moment it helps; never in the middle of a talk or a quest scene; few of them. They only name what the Prologue really has (the wheat
holds rats once he is armed: the pack's encounters).

The story compiler reads the sections below (STAGING "tips" in tools/story/emit_engine.py): `## <id>` a tip; `- on:` the moment
(`enter <map>`, `enter <map> from <map>`, `wear <item>`, `pickup keepsake`, and with card V2TP: `win`, `level`, `hurt`); `- when:`
conditions (optional); `- mood:` his face (calm, happy, worried); `> ` the lines; `- message:` a game message after them (the
dark box, [yellow] words; the author, 30 Nov: "a system comment that says it is good to fight enemies to gain experience ... tall
grass and unexplored areas"). Each tip fires once.

The author, 28 Nov (all approved, one change): "not tips that tell the character how to do things. Those should be separate popups."
Rowan's lines are his thoughts only; what to press goes in `- help:`, a separate popup marked (i) after the thought (mockup:
board/designs/help-popup/; not wired until the author picks one).

## gear

- on: enter brindlemere from rowan-house
- when: morning has:rapier not:armed
- mood: calm
- help: Press START, then Gear, and choose the rapier.
> Father's rapier, and I'm carrying it like a loaf of bread. I should wear it properly.

## armed

- on: wear rapier
- mood: happy
- message: Foes hide in [tall grass] and in wild places off the road. Beating them earns [experience], and experience makes you stronger.
> Armed at last. The rats in the north wheat had better watch out.

<!-- keepsake tip removed 30 Nov (the author: each find should say what to do with it; KEEPSAKES.md's find lines now do) -->

## shop

- on: enter fenn-store
- when: gold:5
- mood: calm
> Coin in my pocket, for once. I'd better spend it on something I need.

## morning

- on: enter brindlemere from rowan-house
- when: morning
- mood: worried
> Everyone's out of doors. The bell, the storm... Elder Maren will want to see me.

## first-win

- on: win
- mood: happy
> Ha! Not bad for a boy who's only ever fought the washing line.

## level

- on: level
- mood: happy
> I'm getting better at this. Father would laugh to see it.

## hurt

- on: hurt
- mood: worried
> That hurt more than I'd like. There's a draught in my bag, if it comes to it.
