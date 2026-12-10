# Spoken lines: each person's greeting and short line (docs/designs/narration, approved 3 Dec)

The author, 3 Dec: "give each character a small hello or expression. 'Hello there' kind of thing. Each one on its own unique voice.
It uses it every time we interact" and "Let's also add a secondary shorter stub per character. 'Yes?' 'Aha' 'you again'". The words
were first the sound-check page's recommendations (3 Dec); after playing, the author, 4 Dec: "For the characters I suggest only very
short voice snippets", so every line is one or two words. Pella teases him (the author, 4 Dec: "We should make Bella a bit more
flirty. 'Hello trouble'").

`hello` is heard on the first talk with the person on a visit to a map; `again` on every later talk of that visit. `help` (play notes #5, the
author, 7 Dec: "special voices for the missions. Like 'Rowan, help me' instead of 'Hello trouble'"; made 9 Dec) is heard instead, on the
talk that gives the person's quest. They are heard,
never shown. A deliberate exception to "never the same line twice", made by the author. The compiler checks that no two people share
a line and that none is also a written page. The voice of each person is cast.json's `voice`; tools/voice makes the files.

## orwyn
- hello: Rowan, lad.
- again: Yes, lad?
- help: Rowan, a hand?

## elder-maren
- hello: Child.
- again: You again?
- help: Rowan, I need you.

## pella-thrushcombe
- hello: Hello, trouble.
- again: Missed me?
- help: Rowan, help me!

## mabel-fenn
- hello: Hello, love!
- again: Yes, love?

## old-hollis
- hello: Sit, sit.
- again: Yes, yes?
