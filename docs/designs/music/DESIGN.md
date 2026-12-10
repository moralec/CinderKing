# Music (design, approved 2 Dec: draft 2, after review 1)

The author, 2 Dec, in the list of Prologue polish items given in the session that also made the Yes / No prompts (commit b41c51d)
and the people who come to Rowan (cff7349): "Music (free licensed medieval guitar)", to follow the author's test of the Prologue on
the handheld; started early on its own branch (`music`). Then: "We also needs different songs. One per area and one for the cover
menu". This design closes card CK-38 ("music and sound, Game Boy style: not decided", docs/designs/engine-v2/DESIGN.md:159) and
brings back music, cut from engine v2 because no Prologue scene used it (docs/designs/engine-v2/review-1.md:204, resolved in
resolution-1.md:50).

## What a player hears

- The title: its own tune (A Meeting in the Forest). ~~It carries on over the Prologue's cover and chronicle after New game.~~
  Changed 10 Dec (the author: "change to the map music the moment the chapter screen appears"): it plays until the cover appears.
- Each place has its tune (the table below). Going through a door, the old tune fades out with the screen and the new one starts as
  the new room shows (the screen's fade is 300 ms each way, config.js `FADE_MS`); as in Pokémon, the old tune is gone by the time the
  new room shows. Two maps with the same tune: it carries on, not restarted.
- Fights leave the tune as it is (a fight does not touch audio today). Losing sends Rowan home, which gives his house's tune.
- The storm night: the storm in the village plays over the village tune; once Rowan is home for the night his house is silent but for
  the rain, until morning. The morning: birdsong in the village, with its tune.
- The sound effects that are silent today (thunder, rain, the bell, birdsong, the door: see "Found while drafting") are heard.
- A tune never holds the game: starting one returns at once; a file that is missing or slow is silence and one log line.

## The tunes (the author's picks on the picks page, 2 Dec)

Picked on the picks page (board/designs/music/index.html: a screenshot of each place beside its tune, three choices each, the first
recommended). The author answered "As recommended": the first choice for every place.

| Place | Tune | Musician, source | Licence | Loops |
|---|---|---|---|---|
| The cover (title) | A Meeting in the Forest | maxstack, Shards of Luddu (itch.io) | CC-BY-SA 4.0 | seamless (the pack's looped WAV) |
| Brindlemere | Town Streets | maxstack, Shards of Luddu | CC-BY-SA 4.0 | seamless |
| The Brass Kettle | Taverna | maxstack, Shards of Luddu | CC-BY-SA 4.0 | seamless |
| The chapel | The Cloister | maxstack, Shards of Luddu | CC-BY-SA 4.0 | seamless |
| The Kettle cellar | If My Complaints Could Passions Move (John Dowland, 1597), OpenGameArt node/107859 | Of Far Different Nature | CC0 | the whole piece, then again |
| Rowan's house | Suonatore di Liuto, incompetech.com | Kevin MacLeod | CC-BY 4.0 | the whole piece, then again |
| Orwyn's house | Classical/Medieval Song, OpenGameArt node/18466 | professorlamp | CC-BY 3.0 | the whole piece, then again |
| Maren's cottage | Minstrel Guild, incompetech.com | Kevin MacLeod | CC-BY 4.0 | the whole piece, then again |
| Fenn's store | Medieval: Minstrel Dance (its loop version), OpenGameArt | RandomMind | CC0 | seamless |

Every tune plays looped. The full Shards of Luddu versions are used (not No Drums, Soft Intro or No Solo). Changed 3 Dec (the author: "Let's go
with your recommendations for the first version", after the sound-check page board/designs/music/listen.html): eight tunes are cut to
a seamless loop of 49-74 s from the middle of the piece (found by self-similarity, a 25 ms crossfade at the joint), mono, 48 kbps;
Minstrel Dance is its own 34 s loop. A decoded loop takes about a third of the full song's memory on the handheld (about 14 MB at
most, from 36 MB); the files fall from 9 MB to 2.8 MB. CREDITS.md says what was changed, as CC-BY and CC-BY-SA ask. The OpenGameArt licences and authors were read on each tune's page on 2 Dec (Orwyn's tune: the picks
page called it "Classical Medieval Guitar"; its page's title is "Classical/Medieval Song" by professorlamp, and the picks page is
corrected). Shards of Luddu's licence is its author's comment on the page ("All my music on Itch.io is under the CC-BY-SA 4.0
License"); CREDITS.md keeps the comment's words, its URL and the date it was read. ShareAlike covers the tune files (they stay
CC-BY-SA); the game is not an adaptation of the music.

## Found while drafting

Nothing in the game calls `audio.ready` (engine/audio.js; its only caller is review r40), so no sound or loop file is ever loaded:
thunder, rain, the bell, birdsong and the door are silent today, in the build the author is about to test too. The five files exist
(cinderking/assets/sfx, 8-60 KB each). Fixed here: sounds and loops (160 KB) are loaded at boot; tunes are loaded when needed.

Fixing it wakes a sleeping problem: the morning's `loop: birdsong` (story/sheets/P.json, the morning script) is never stopped, so it
would play in every room for the rest of the game. Birdsong moves to the sound table below, in the village in the morning.

## Where tunes come from: a sound table (story data, like the lights)

Which tune plays is worked out from the map and the story state, as the map's light overlay already is (staging `lights`: map,
condition, overlay; applied in `walk.refresh`). A new staging list, `sounds`, with the same shape:

```
"sounds": [
  {"map": "rowan-house", "when": ["storm-night", "not:morning"], "music": "none", "loop": "rain"},
  {"map": "brindlemere", "when": ["morning", "not:<the Prologue's end>"], "loop": "birdsong"},
  {"map": "brindlemere", "music": "town-streets"},
  {"map": "brass-kettle", "music": "taverna"},
  ...one line per place
]
```

For each map the first entry whose `when` holds gives the tune (`music`: a tune id or `none`) and the loop (`loop`: a loop id; no
`loop`: none). This answers what the review asked about the storm night, a script's tune, the morning, birdsong and Continue
(findings 18-23): the tune is a function of map and state, so the storm night, a save made during it and Continue all come out the
same, and no script has to hold the music. The storm script (`p5-storm`) and the night script (`p6-night`) keep their own
`loop: rain` / `loop: null` for the moments inside them; after a script the table applies again. The morning script's
`loop: birdsong` goes (the table has it). No `music` script command: the Prologue has no scene that needs one (YAGNI, as engine v2
decided); it can come later.

When it is applied: when Rowan can walk, that is at the end of `walk.enter` and after each script (where the lights and places are
worked out again), never while a script runs. So New game's cover and chronicle (a script, entered behind the black sheet) keep the
title's tune, and the village tune starts when the Prologue's first walk does. **Amended 10 Dec:** a chapter cover applies the
place's tune and loop as it appears (`walk.placeSounds`, called by `openCover`), script or not; the author heard the title's tune run
on through the cover, the chronicle and the first lines, and change only as Rowan first moved. **Amended again 10 Dec (card V2CV, the author agreed):**
a cover with its own `music` (the narrator's bed) plays that from the moment it appears until it closes, then the place's tune;
only a cover without `music` starts the place's tune as it appears. Two changes, not three.

## The engine pieces (each copies a proven pattern)

| Piece | What it does | Copies |
|---|---|---|
| **The sound table** (staging `sounds`, compiled into the pack; `core/story.js` picks the entry for a map and state) | the tune and the loop of a place, by condition | the pack's `lights` (same shape, same place in `walk.refresh`); Tuxemon's map music by condition; Solarus's map `music` |
| **Tunes as data** (`audio.json` gains optional `music: {id: file}`, `title: <id>`, `musicVolume`) | ids to files; a game without them is silent; the file's version stays 1 | the existing sounds and loops |
| **Play it** (`audio.music(id or null)`) | fades the old tune out (300 ms, with the screen) and the new one in; the same id carries on; `musicVolume` multiplies the global volume; returns at once. A tune asked for and then replaced before it loaded never starts. At most two tunes are decoded at a time (the playing one and the one coming in); the old one is removed from Phaser's cache after its fade | Solarus `sol.audio.play_music` (same tune: not restarted); Pokémon's fade between rooms |
| **Loading outside the loader** (`screen.loadAudio(key, url)`) | a sound or tune is fetched and decoded straight into Phaser's audio cache, outside Phaser's loader, so a tune (about a second to decode) never holds up a picture: the title's art, a face in a talk. Built 3 Dec in place of the first plan (the screen's picture queue), which the real tunes showed still made pictures wait | Phaser's own AudioFile (fetch, decodeAudioData, cache.audio.add) |
| **Sounds at boot** (`audio.ready` over all sounds and loops after `createAudio`) | the one-shot sounds are cached before their first use | Solarus loading its sounds at start |
| **The title's tune** (`audio.json` `title`, played by `openTitle`) | the cover's tune | Solarus's title script playing a tune |
| **Pad unlocks audio** (input.js: on the first pad press, resume the audio context) | the handheld's pad does not count as a key for the browser's autoplay lock; the first press unlocks sound as a key does on a PC | Phaser's own unlock on the first key |

All calls guarded (`engine.audio && engine.audio.music`), so the review tests' stand-in engines, which have no audio, keep working.
Nothing CinderKing-specific goes into the engine: which tune where is story data.

Story compiler: reads `sounds` (a staging list, like `lights`), checks each map exists, each `music` is a tune id in audio.json or
`none`, each `loop` a loop id, each `when` a condition.

## Files

- assets/music/<id>.ogg: Vorbis, mono (the handheld's speaker is mono), about 64 kbps: a 3-minute tune is about 1.5 MB; nine tunes
  about 12 MB in the ship. Measured once converted.
- assets/music/CREDITS.md: one `## <id>` section per tune: Title, Author, Source URL, Licence (with its URL), Changes. It ships with
  the game (build.mjs copies assets/).
- The downloaded originals (WAV, MP3; the Shards of Luddu zip is 180 MB) are not committed: CREDITS.md names where each comes from.
- The in-game credits (`texts.credits`, 38 columns a row) gain a Music part: per tune, its title, then "<author>, <licence>"; MacLeod's
  as he asks ("Kevin MacLeod (incompetech.com)", "Licensed under CC BY 4.0").

## Before building: the handheld

No sound has ever played on the handheld (nothing loaded one). Neither the autoplay lock with the pad nor Vorbis in its browser has
been tried. First step of the build: the sounds-at-boot fix alone, on the handheld, the door and the bell. If Vorbis fails there,
tunes ship as ogg and m4a both (Phaser picks).

## Tests

- engine review (real game): the title plays its tune; New game keeps it over the cover, then the village tune; a door changes it;
  two maps with one tune do not restart it; the storm night is rain only in Rowan's house, and so is a Continue from a save made then;
  the morning has birdsong in the village and none in the Kettle; a tune asked for and replaced before loading never plays; a lost
  fight gives Rowan's-house tune; no more than two tunes are in the cache. Read through the engine (the playing id), not by ear (the
  test browser is muted).
- review r40 (a missing file never holds a script): covers tunes too; its header (written before the files existed) is corrected.
- data-check: every sound, loop and tune file exists; every `sounds` entry names known ids; `title` is a tune; every tune has its
  CREDITS.md section and its line in `texts.credits`.
- the Prologue play-through runs unchanged (music never holds a key or a script).
- by ear, on the handheld: the author.

## The author's answers (2 Dec: "This is approved", all four as recommended)

1. **The design as a whole**, with the sound table in place of a tune per map file (it is what makes the storm night, Continue and
   birdsong right). Recommended.
2. **The storm night: silence and rain in Rowan's house** until morning. Recommended (the script's "rain only").
3. **Birdsong: in the village in the morning only**, until the Prologue's end. Recommended (today it would play everywhere).
4. **Fights keep the map's tune; music volume fixed below the sounds**, a setting with the settings screen. Recommended (the two
   answers taken from the picks).

## Size

One session: the engine pieces with their tests, the table and the compiler's reader, the tunes converted and credited, the
handheld check first.
