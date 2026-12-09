# Card V2RD: a strike lands only in reach, and Rowan can roll away (steps 994, 995)

Design: docs/designs/action-battle/addendum-f-reach-dodge.md, approved 9 Dec by the author ("this is great"). The author, 9 Dec: "if
you are not close enough strike always misses. And this should be for both. If Rowan also swings but he is far away, he naturally
does not hit it and he needs the recovery time based on speed"; "can we do dodging in the arena now".

* Step 994 (changes 1 and 2): Rowan's swing is decided when it ends and the foe's strike when its tell ends: the other within reach
  then, it rolls as now; else an event `{kind: 'miss', by}` and no die. Either way the side's round has been spent (as now). So that
  walking back does not beat every foe (simulated 9 Dec: it won 100% of fights): `moves.chase`, the foe walks on during its tell;
  `moves.overreach`, its strike reaches that many pixels beyond the reach.
* Step 995 (change 3): Y rolls Rowan `arena.dodge.px` pixels over `arena.dodge.time` seconds, the way held or away from the foe; his
  round is left alone, the next roll waits `arena.dodge.wait`; walls and the foe's body stop it; he is not sheltered. `arena.hero.frames.roll` (three cells) is drawn over it.

CinderKing's data (`moves.default` chase and overreach, `arena.dodge`, the roll frames in rowan-arena.png, the dodge sound, the help line) goes in after the card lands:
today's data check refuses `arena.hero.frames.roll`.

Tests: `tests/step-994.mjs`, `tests/step-995.mjs` (core/arena.js with scripted dice from the arena-core card's helpers, then a headless
browser with CinderKing's folder as the game; both read their helpers from the card folder when `plans/` lacks them). Checked 9 Dec
in an engine-only build: both fail before, pass with the reference diffs. Old tests 977 and 978 were changed the same day to swing
only at a foe that is not backing off (under the new rule a swing at a recovering foe misses); they pass before and after.

## Rules

Touch only the files each step names. Never edit a test. Do not create `data/`.
