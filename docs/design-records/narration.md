---
design: narration
status: approved
review: docs/designs/narration/review-1.md
approved-by: operator
approved-on: 2026-12-03
approval-quote: "This is approved. Let's implement and give me a link to the game I can test."
opened-on: 2026-12-03
needs-design-because: 1. a new build step (tools/voice) and a text-to-speech model as a dependency; 2. new data shapes (cast.json greeting, a page's voice, multi-shot vistas, audio voice channel)
---

# Narration and voices

The author's direction, 3 Dec: a short spoken greeting per person, in their own voice, every time a talk opens; the narrator's
voice for the Prologue's text and a few key stories; Old Hollis's tale as an animated scene like the storm-crypt vista; everything
else text. Answers, 3 Dec ("All your recommendations accepted"): one greeting per person; Rowan has no voice; narrated: the
Prologue's cover and chronicle, Old Hollis's tale, the Chapter 1 cover; Hollis's scene with four or five new pictures and about a
minute of narration; voice settings with the settings screen. The draft is docs/designs/narration/DESIGN.md; background in
docs/research/music-and-narration.md. Draft 2 answers review 1; the author's answers to it, 3 Dec: "A. Yes. B. As is. C. Once. D.
Drop." (Hollis tells his tale in bm_fable, the narrator is bm_george; the tale word for word; the greeting once per visit, a short
line on later talks; no "read all text aloud").

## Review findings

| # | Finding | Outcome | Note |
|---|---|---|---|
| 1 | The narrator can't tell Hollis's first-person, wrong-on-purpose tale | fixed | Hollis tells it in his own voice; the narrator is bm_george (answer A, 3 Dec) |
| 2 | Cutting the tale to a minute rewrites canon | fixed | word for word (answer B, "As is", 3 Dec); a cut needs the author's approved text |
| 3 | 14 pages / bench trigger don't match the code | fixed | the scene replaces the pages of the three replies; state-dependent closing line stays text; no bench trigger |
| 4 | The scene loses 'heard only on the last page' | fixed | play() resolves with reached-the-end; the vista's flag is set only then |
| 5 | A wordless scene loses the tale with voice Off | fixed | each shot shows its text in the game-message look, with a fit check |
| 6 | A shot's length vs its voice | fixed | voice + 600 ms, else len, else a reading time; never waits on 'complete' alone |
| 7 | Keys in a scene and on a cover unspecified | fixed | a keys table; tests for each |
| 8 | The scene gets the map's overlay | fixed | an overlay per vista, none by default, set and restored |
| 9 | Data shape of multi-shot vistas unwritten | fixed | optional shots[], old form valid, pictures preloaded, lines stay in the sheet |
| 10 | Greeting: sound or voice channel? | fixed | audio.json voices table; audio.voice(); greetings don't duck |
| 11 | 'Every time' would greet on every page/press | fixed | every talk, not every page: the greeting on a visit's first talk, the author's short line on later ones (3 Dec) |
| 12 | 'Heard not written' is a loophole in the no-repeat rule | fixed | recorded as the author's deliberate exception; greetings' words in the sheet, checked by repeats() |
| 13 | The draft cites the research for the opposite of its advice | fixed | stated plainly; beeps kept as the fallback |
| 14 | Where in converse.js; approaches; name clash with greet | fixed | in talkTo after talkFor (so approaches too), never in a script's say; field named hello |
| 15 | Narration under sounds would decode at boot | fixed | voices load when asked and leave the cache after, like tunes |
| 16 | No ducking in audio.js | fixed | one _duck factor in every music/loop volume, one tween owner, held across a cover |
| 17 | A late voice over the wrong page | fixed | ask number as music(); no voice without Web Audio |
| 18 | Chronicle pages are made at run time | fixed | one file per sentence, played in showChroniclePage, stopped by A and close() |
| 19 | No sound heard on the handheld yet | fixed | the handheld check is the first step |
| 20 | Regenerating voices and staleness | fixed | tools/voice manifest by text hash; data-check fails stale voices; files named by hash |
| 21 | Licence after the work | fixed | Kokoro-82M, Apache 2.0, no cloning; voicebox on the Mac Pro, no GPU lease; assets/voice/CREDITS.md before files ship |
| 22 | No file-size plan | fixed | mono 48 kbps Vorbis, -16 LUFS, ~2 MB for the Prologue; decoded only while playing |
| 23 | No tests | fixed | review tests and data-check listed; playing() gains voice and duck |
| 24 | 'Read all text aloud' contradicts no live speech | fixed | dropped (answer D, 3 Dec); audio.json voice switch until settings exist |
| 25 | Conversation-only wording | fixed | paths for the sound-check page and the graveyard vista; recommendations written under each answer |
| 26 | Session estimate leaves out art and canon | fixed | five sessions, the handheld check and the pictures included |

## Changed after play

4 Dec, the author: "I just tested and I think the narration is not working. Is better to keep it with music and text only. For
the characters I suggest only very short voice snippets." The narrator, the ducking and the narrated covers are removed; the
greetings and short lines are one or two words. See the design's "Changed after play (4 Dec)".

4 Dec, the author: "I suggest we keep Hollis scene as is for now. We should not over complicate." The tale stays text; the
multi-shot scene is dropped. The design ends at the people's short voices.
