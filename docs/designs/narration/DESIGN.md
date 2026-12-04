# Narration and voices (design, approved 3 Dec: "This is approved.")

The author, 3 Dec: "I suggest we give each character a small hello or expression. 'Hello there' kind of thing. Each one on its own
unique voice. It uses it every time we interact. We keep the voice for the prologue text and some key stories. The story that is
told by the old man in his hut, we can change from there on screen so an animated scene similar to the one we did in the graveyard.
So it's important. Everything else stays as text." ("The graveyard" is the storm-crypt vista: vistas.json `storm-crypt`, played by
the storm script, story/sheets/P.json:1378.)

Draft 2 answers review 1 (docs/designs/narration/review-1.md, 26 findings; each finding's number is given in brackets). Built on the
music branch's audio (docs/designs/music/DESIGN.md: tunes, loops, sounds, loading outside Phaser's loader). Background: the
research note docs/research/music-and-narration.md (3 Dec).

**Against the research note, knowingly [13].** The note recommended text plus a per-character beep for villagers (Animal Crossing's
Animalese is syllables, not words) and warned that players call synthetic voices "robotic". The author chose spoken greetings over
beeps (3 Dec); the voice samples on the sound-check page (board/designs/music/listen.html) were heard and picked before this draft
("Let's go with your recommendations for the first version", 3 Dec). Beeps stay the fallback if the greetings sound robotic on the
handheld.

## What a player hears

1. **A greeting per person.** Talking to Orwyn, Elder Maren, Pella, Mabel or Old Hollis, the talk opens with their short spoken
   greeting, in their own voice; the talk itself stays text. "Every time we interact" is taken as **every talk, not every page**
   [11]. The greeting plays on the first talk with that person on a visit to a map; **every later talk on the same visit plays
   their short line** instead (the author, 3 Dec: "Let's also add a secondary shorter stub per character. 'Yes?' 'Aha' 'you
   again'"). Talking to Pella three times in the Kettle: "What'll it be, Rowan?", then "Back again?", "Back again?"; leaving and
   coming back greets again. An approach (someone walks up to Rowan, docs/designs/npc-approach) opens with the greeting too, after the "!" and the walk
   [14]. Lines said in a script (`say` with `who`: the storm night, cutscenes) have no greeting.
2. **The narrator** reads the Prologue's cover line and its chronicle, and the Chapter 1 cover and chronicle, in one narrator voice.
   The text shows as it does now; the voice reads it; the music drops while the narrator speaks.
3. **Old Hollis's tale becomes a scene**: four or five painted pictures that pan and change, **Hollis telling it in his own voice**
   [1], his words shown at the bottom of each picture [5]. It is the tale word for word, as in the game today (TALES.md piece 5;
   12 pages, about two minutes spoken) [2]: no canon is rewritten. It replaces the pages of the three replies that tell it today
   ("Sit down" in his first talk, "Tell me the story again?", and "Sit down" in the lost-things talk) [3]; the closing line that
   depends on the story ("Orwyn's been hollering for you, lad." / the lost-things one) stays a text page after the scene. Watched to
   the last picture, the tale counts as heard (`hollis-tale`), as turning its last page does today; left with B, it does not [4].
4. Everything else stays text: Rowan's thoughts (Rowan has no voice), the rest of every talk, signs, books, cards, game messages.

### The keys [7]

| Where | A | B |
|---|---|---|
| A talk with a greeting | as today (the greeting plays on; the next talk page does not cut it) | as today |
| A narrated cover or chronicle page | turns the page and cuts the voice (50 ms fade) | nothing, as today |
| Hollis's scene | the next picture (cuts that picture's voice) | leaves the scene: the tale is not heard |

## The voices

| Who | Voice (Kokoro) | Greeting (first draft, the author to change) | Short line |
|---|---|---|---|
| Orwyn | bm_lewis | "Ah, Rowan, lad." | "Yes, lad?" |
| Elder Maren | bf_isabella | "Well, child? Speak up." | "You again?" |
| Pella Thrushcombe | bf_lily | "What'll it be, Rowan?" | "Back again?" |
| Mabel Fenn | bf_emma | "Come in, come in!" | "Yes, love?" |
| Old Hollis | bm_fable | "Sit, sit, lad." (and his tale) | "Yes, yes?" |
| The narrator | bm_george | the covers and chronicles | |

**The model [21].** Kokoro-82M (hexgrad), Apache 2.0, voices included: commercial use and redistribution of the output allowed; no
voice is cloned from a recording of a real person. It runs in voicebox, the speech service on the Mac Pro (port 9977), on its own,
not through the GPU door: no lease, nothing to wait on. The licence and the model card's URL are read again and written into
assets/voice/CREDITS.md (model, voice, licence, URL, date read) before the files are made, and the credits get a Voices part.

**The words are in the story [12, 20].** Each greeting and short line is written in the story sheet's cast (`hello: "<words>"`,
`again: "<words>"` per person, from story/drafts), so the compiler's repeat check sees them against every written page and against
the other people's. A greeting or short line heard on every visit is **a deliberate exception** to "the player never sees the same line twice", made by the author ("It uses it every
time we interact"); the record says so. The narrated texts are the cover and chronicle sentences in covers.json and the tale's pages
in the sheet: the voice speaks exactly what is written.

## How the voice files are made: tools/voice [20, 22]

- A manifest, `cinderking/assets/voice/manifest.json`: one row per spoken text: `{id, voice, text, hash, file, seconds}`, plus the
  generation settings (model, voice, speed). The hash is of the normalized text. It is built from the compiled pack (greetings, the
  tale's pages) and covers.json.
- `tools/voice` makes only the rows whose hash changed (TTS may read the same text differently each time, so nothing is remade for
  no reason). Files are named by hash (`assets/voice/<hash>.ogg`), so the tale's pages, which appear in three talks, share one file.
- Files: mono, 48 kbps Vorbis (the tunes' format), loudness-normalized to one level (-16 LUFS) so a voice sits the same over every
  tune. About 0.35 MB a minute; the whole Prologue's voice about 2 MB.
- data-check fails a voiced text whose hash is not in the manifest ("stale voice: <text>"), a missing file, and a person with no
  `hello` or `again`.
- Every text is checked by voicebox's speech recogniser after it is made (as the sound-check page did): a reading whose words come
  back wrong is listed for the author, not shipped silently.

## The engine pieces

| Piece | What it does | Copies |
|---|---|---|
| audio.json `voices: {id: file}` [10] | the voice table, apart from `sounds` (which load at boot) | the `music` table |
| `audio.voice(id)` [10, 15, 17] | one voice at a time (a new one, or `voice(null)`, cuts the last); loaded when asked, through `screen.loadAudio`, and taken out of the cache after it plays, as tunes are (`letGo`); an ask number so a voice that loads after a newer ask never starts (as `music()`'s `_musicAsk`); without Web Audio, no voice at all (never queued with the pictures) | music() in engine/audio.js |
| Ducking [16] | one `_duck` factor (1, or 0.35 while the narrator speaks: about 9 dB) multiplied into every music and loop volume (`start`, `volume`, `letGo` read it), with one tween owner; down in 200 ms, back in 800 ms; held across a cover's pages (no pumping between them) and released in its `close()`. Greetings do not duck (short; the note: no ducking for blips) | the note's ducking numbers; Unity's audio mixer course |
| Greetings in converse.js [14] | in `talkTo`, once `talkFor` has found a talk (so an approach too): `audio.voice(hello)` on the first talk with that person on this visit to the map, `audio.voice(again)` on every later one (a
set of who has talked, emptied when Rowan enters a map); a cast field `hello` (not `greeting`: talks already have `greet` pages) | Fire Emblem's voiced line as a talk opens |
| Narrated covers [18] | covers pack sentences into pages at run time, so the voice is per sentence: `showChroniclePage` plays the page's sentences' files one after another; A and `close()` stop them | Bastion's narrator, read with the text |
| Multi-shot vistas [6, 8, 9] | vistas.json gains an optional `shots: [{picture, pan, len?, voice?}]` (the one-picture `storm-crypt` stays valid); every picture is loaded before the fade-in and freed at the end; a shot lasts its voice plus 600 ms, or `len` without a voice, or, when the voice is Off or its file missing, a reading time from its words; each shot shows its text in the dark game-message look at the bottom (layout in layouts.json, a fit check in data-check); an `overlay` per vista (none by default), set and restored by the vista; `play()` resolves with whether the last shot was reached, and the `vista` command sets its `flag` only then; never waits on the sound's 'complete' alone (a time limit on every shot) | the storm-crypt vista (engine/systems/vista.js), extended |
| The tale's lines | stay in the story sheet (the tale's pages), compiled into the pack; vistas.json holds pictures and timings only, keyed to the pages | the story compiler's quote coverage |
| A voice setting [24] | audio.json `voice: true|false` until the settings screen exists; then "Narrator and greetings / Off" | — |

`audio.playing()` gains `voice` and `duck`, for the tests.

## Before anything: the handheld [19]

No sound has been heard on the handheld yet (the music design's first build step: the pad unlocking audio, Vorbis in its browser).
That check comes first, when the author is home; if Vorbis fails there, the voices ship in the tunes' fallback format.

## Tests [23]

Review tests, real game, headless (muted: they read what the engine plays, `audio.playing()`, not the sound):
- a greeting on A and on an approach; none in a script's `say`; the short line on the next talk of the same visit; the greeting
  again after leaving the map;
- the cover's voice for each chronicle page, cut by A, gone and unducked after close; a tune that starts while ducked comes in ducked;
- the scene: A to the next shot, B leaves without `hollis-tale`, the last shot sets it; the overlay restored after;
- a missing or never-loading voice file never holds a page or a shot (r40 extended); pages are never busy because of a voice;
- data-check: every voice file exists, no stale hash, every person has a `hello` and an `again`, every shot's text fits.

## The author's answers

3 Dec, to draft 1 ("All your recommendations accepted"):
1. One greeting per person, as asked. Recommended: one; variants later, per person.
2. Rowan has no voice (he is the player, as in Pokémon and Zelda). Recommended.
3. Narrated: the Prologue's cover and chronicle, Old Hollis's tale, the Chapter 1 cover. Recommended: these, and each later chapter
   names its own.
4. Hollis's tale as a scene of four or five new pictures (Retro Diffusion, as the storm-crypt vista). Recommended. (Draft 1's
   "narration cut to about a minute" is replaced by answer B: word for word.)
5. Settings later. Recommended (the "read all text aloud" choice is dropped by answer D).

3 Dec, the sound-check page: the voices in the table above, and the tunes cut to loops. 3 Dec: a short line per person for every
later talk on the same visit (this settled how often a greeting plays); the short lines in the table are recommendations from the page's
two candidates each.

### The author's answers to draft 2 (3 Dec: "A. Yes. B. As is. C. Once. D. Drop.")

Given to draft 2's questions as first lettered:
- **A. Yes:** Hollis keeps bm_fable and tells his tale himself; the narrator is bm_george.
- **B. As is:** the tale word for word (about two minutes over four or five pictures); no canon edit.
- **C. Once:** the greeting once per visit to a map; later talks on the visit play the short line.
- **D. Drop:** no "read all text aloud"; the settings screen offers "Narrator and greetings / Off".

## Size [26]

Five sessions:
1. The handheld check (with the author) and the licence written down.
2. tools/voice, the manifest, the greetings' words in the sheet, the files made and checked.
3. The engine: voice channel, ducking, greetings, narrated covers, with their tests.
4. Hollis's pictures: Retro Diffusion trials and the author's picks (paid generations, the price shown first; winners to art/,
   PROVENANCE, docs/WHERE.md).
5. The multi-shot scene, the tale's voice, its tests.

## Built (3 Dec)

Sessions 2 and 3, and the licence from session 1:
- story/drafts/SPOKEN.md and the sheet's staging `spoken`; the compiler checks them and writes the pack's `spoken` (a new pack key
  after `sounds`).
- cast.json `voice` per person; audio.json `voice`, `narrator`, `voices`; tools/voice/make.py; 21 files in assets/voice (62 s, about
  0.4 MB); assets/voice/CREDITS.md; a Voices part in the credits.
- engine/audio.js: `voiceId`, `voiceFor`, `voice`, `keepVoices`, `duck`; `playing()` gains `voice` and `duck`. Greetings in
  systems/converse.js `greet` (the visit counted in walk.enter); narrated covers in pages/reader.js. data-check: voice files, stale
  voices, credits. Review test r55.

Still to do: the handheld check (session 1, with the author); Hollis's pictures and the multi-shot scene with his voice (sessions 4
and 5).

## Changed after play (4 Dec)

The author, 4 Dec, after testing: "I just tested and I think the narration is not working. Is better to keep it with music and text
only. For the characters I suggest only very short voice snippets." So:
- **No narrator.** The covers and chronicles are music and text, as before the voices; the narrator's files, the ducking (`duck`)
  and the narrated covers are removed. Old Hollis's tale, when it becomes a scene, is pictures, text and music, with no voice
  (sessions 4 and 5 lose the voice; the scene still sets `hollis-tale` only when watched to the end).
- **Very short snippets.** Each person's greeting and short line are one or two words (story/drafts/SPOKEN.md); tools/voice cuts the
  silence before and after: every clip is 0.75 to 1.3 s, 10 s in all.

## Hollis's scene: not built (4 Dec)

The author, 4 Dec: "I suggest we keep Hollis scene as is for now. We should not over complicate. And better to polish and go for the
next chapter." Old Hollis's tale stays as it is: text pages in his talk. Sessions 4 and 5 (the pictures and the multi-shot scene) are
dropped from this design; the vista stays one picture. What is built and stays: each person's short spoken greeting and short line.
