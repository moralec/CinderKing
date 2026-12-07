# Action battles, addendum D: the warning, sounds, big words, the dice in full, a pause and a reward at the win

* **Author:** Carlos Morales (decisions); Claude (addendum)
* **Date:** 2026-12-07
* **Changes:** the design and addenda A to C (all approved): how a fight starts, sounds, how a roll and its result are shown, and
  how a won fight ends. The rules, the dice, the odds, the frames and the HP bars do not change.

## What the author asked for

After playing the arena build with fight frames on the handheld (7 Dec, play notes 14 to 19, story/PLAY-NOTES-2026-12-07.md):

* "fight ends up almost immediately when you win. There should be a small pause and maybe a littel reward sound."
* "We need sounds."
* "The MISS or HIT messages need to be big on the screen. Lets mock it up."
* "Also lts explre how we can make the rolls more explicit on screen"
* "pokemon announces an ucomig fight with the screen flashing and some sound that something is about to happen. We should
  incoirate that too."

On the mock-up of all of these (https://claude.ai/artifact/3PQWmpf6hCav1BFDzkqV5i): "This is GREAT> Approved".

## The changes

1. **The warning.** When a fight starts, before the arena opens: the warning sound, the screen flashes white three times (the
   engine's own `fx.flash`), black bars close from the top and the bottom (0.3 s), the arena is drawn behind them, and the bars
   open (0.3 s). Then the foe walks in as today. Data: `layouts.arena.intro` {sound, flashes, flash (s), bars (s)}; left out,
   the arena opens as today.
2. **The roll in full** (the mock-up's "Sum", the default there). A d20 drawn large over the target tumbles, lands on the
   number rolled, then the bonus appears beside it ("+5"), then the total ("= 19") and under it the AC to reach ("AC 13").
   Then the word. A natural 20's number is gold. The world holds still while this shows, as it does now for the die, so the
   hold is longer: **1.1 s instead of 0.32 s** (`battle.json arena.hold`, seconds; left out, today's 19 steps). A fight of
   eight blows is about 6 s longer. The odds do not change (nothing moves during a hold).
3. **Big words.** Hit!, Miss! and Critical! show large in the sky above the fighters (`layouts.arena.word`: where and how
   big; CinderKing: centred at y 70, 5x the font, fitted to the screen's width for Critical!), grow in over 0.1 s and stay
   0.7 s, each in its own ink as today. A critical also shakes the screen for 0.3 s.
4. **Sounds.** The warning, Rowan's swing, the foe's lunge, the dice, hit, miss, critical, a draught, the win fanfare, each
   reward, and a loss. Each is a `sounds` entry in audio.json; `layouts.arena.sounds` names which one plays at which moment
   (the engine names no sound). The files are synthesized by a script, as the thunder and the bell were
   (`tools/sfx/make_sfx_arena.py`: noise and simple waves, no samples).
5. **The win.** After the last blow the foe blinks for 0.6 s and fades out (0.35 s); a quiet pause of 0.8 s; the win fanfare;
   then the gains (XP, gold, any things) float up over Rowan **in the arena**, one after another, with a small sound each; after
   about 1.8 s the screen fades back to the map. The gains are not shown a second time on the map. A loss plays the loss sound
   and goes on to the defeat as today. Data: `layouts.arena.win` {blink, fade, pause, hold (s)}.

**Stray pixels** (play note 18) were an art fix, made already: the small specks left around some frames are removed from every
strip.

## Decided

**Which roll display** (approved 7 Dec: Sum, hold 1.1 s). The mock-up offers Sum (recommended: every number is there, the word comes last), Track (a marker runs
along 1 to 20 past an AC line) and Small (today's die, only the word big; no longer hold). The addendum is written for Sum.

## Where

| Where | Change | Who |
|---|---|---|
| `core/arena.js` | the hold's length from the input (`hold`, steps; default 19); SHOW stays the last 7 steps | card |
| `systems/arena.js` | the intro; the roll drawn in full over the hold (die, bonus, total, AC); the big word and the shake; the sounds at each event; the win's blink, fade, pause, fanfare and gains, then `open()` resolves | card |
| `systems/gains.js` | `show(list, at)`: an optional screen spot instead of Rowan's place on the map, so the arena can show the gains over him | card |
| `systems/battle.js` | an arena win: the gains go to the arena (`arena.reward(gains)`) before it closes, not to the map after | card |
| `core/content.js` | checks for `arena.hold`, `layouts.arena.intro`, `word`, `sounds` (each names a sound in audio.json), `win` | card |
| `cinderking/assets/sfx/*.ogg`, `audio.json` | the eleven sounds | Claude (script) |
| `battle.json`, `layouts.json` | `arena.hold` 1.1; `intro`, `word`, `sounds`, `win` | data |

Two cards: C7a (the intro, the sounds, the win and the gains in the arena) and C7b (the hold, the roll in full, the big words).

## Alternatives

* **Keep the short hold and squeeze the numbers into 0.32 s.** Rejected: the numbers could not be read; the author asked
  for the rolls to be explicit.
* **Recorded or licensed sounds.** Not now: the synthesized ones cost nothing and need no credit; any of them can be swapped
  for a better file later without touching the engine (they are data).
* **The gains on the map after the fade** (as today). Rejected: the mock-up shows them in the arena, after the fanfare, which
  is the reward moment the author asked for.
