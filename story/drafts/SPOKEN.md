# Spoken lines: each person's greeting and short line (docs/designs/narration, approved 3 Dec)

The author, 3 Dec: "give each character a small hello or expression. 'Hello there' kind of thing. Each one on its own unique voice.
It uses it every time we interact" and "Let's also add a secondary shorter stub per character. 'Yes?' 'Aha' 'you again'". The words
are the sound-check page's recommendations (board/designs/music/listen.html), which the author took for the first version ("Let's go
with your recommendations for the first version", 3 Dec).

`hello` is heard on the first talk with the person on a visit to a map; `again` on every later talk of that visit. They are heard,
never shown. A deliberate exception to "never the same line twice", made by the author. The compiler checks that no two people share
a line and that none is also a written page. The voice of each person is cast.json's `voice`; tools/voice makes the files.

## orwyn
- hello: Ah, Rowan, lad.
- again: Yes, lad?

## elder-maren
- hello: Well, child? Speak up.
- again: You again?

## pella-thrushcombe
- hello: What'll it be, Rowan?
- again: Back again?

## mabel-fenn
- hello: Come in, come in!
- again: Yes, love?

## old-hollis
- hello: Sit, sit, lad.
- again: Yes, yes?
