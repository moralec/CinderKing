# Music (design, in review)

The author, 2 Dec: item 4 of the Prologue polish, "Music (free licensed medieval guitar)", after the handheld test; started on its
own branch (`music`) before the test.

## What a player hears

- The title: a soft guitar piece while the title shows.
- Brindlemere: a walking tune in the village. Going into a house changes the tune; going out brings the village tune back.
- The Brass Kettle: a tavern tune. The cellar: quieter, or none.
- A fight: the map's tune keeps going (no fight tune yet; see question 3).
- Scenes can change it: the storm night is rain only, no music; the morning after starts with birdsong and the village tune.
- One tune never restarts when the next map has the same one (a house and its yard): it carries on.
- A change fades the old tune out and the new one in (about a second), as Pokémon does between routes.

## The tracks (a shortlist; the author listens and picks)

Only music whose licence lets a game use it, with its credit in the game's credits and `cinderking/assets/music/CREDITS.md`.

| Source | Licence | What it is | Fits |
|---|---|---|---|
| **Shards of Luddu**, maxstack (itch.io, pay what you want) | CC-BY-SA 4.0 (the author's statement on the page's comments) | 4 acoustic-guitar folk tunes, seamless loops, WAV: *Town Streets* 3:18, *Taverna* 3:04 (+ no solo), *The Cloister* 2:24 (+ soft intro), *A Meeting in the Forest* 2:45 (+ no drums) | the whole Prologue: village, tavern, chapel and houses, title |
| Fantasy Tavern Music Pack, Chris Gruchacz (itch.io, pay what you want) | the author's permission in a comment, commercial use, credit asked | 5 loops, harp, fiddle, flutes (no guitar) | a second tavern tune, if wanted |
| OpenGameArt: *Classical Medieval Guitar* (CC-BY 3.0), *Medieval Town*, syncopika (CC-BY 3.0), RandomMind's medieval set (CC0) | as listed | guitar and lute pieces, some with loops | backups; their pages could not be read from here, so each licence is checked by hand before use |

Recommended: **Shards of Luddu** for the whole Prologue. It is guitar throughout, already looped, by one musician (one sound), and
four tunes with variants cover every place. CC-BY-SA asks for the credit and that the tune files we change (cut, converted to ogg)
stay under the same licence; the game itself does not.

Proposed places:

| Place | Tune |
|---|---|
| Title | The Cloister (Soft Intro) |
| Brindlemere | Town Streets |
| Brass Kettle | Taverna |
| Kettle cellar | none (the rats and the dark) |
| Chapel | The Cloister |
| Rowan's house, Orwyn's, Maren's, Fenn's store | A Meeting in the Forest (No Drums) |
| The storm night (Scene 4) | none, the rain loop only (as today) |

## The engine pieces (each copies a proven pattern)

| Piece | What it does | Copies |
|---|---|---|
| **A map's tune** (Tiled map property `music`: a tune id, or `none`) | entering a map plays its tune; a map without the property keeps the one playing | Solarus's map `music` (an id, "none" or "same"); Tuxemon's map property and `play_music` |
| **Tunes as data** (`audio.json` gains `music: {id: file}`) | ids to files, as sounds and loops already are | the existing sounds and loops |
| **Play it** (`audio.music(id or null)`) | fades the old tune out and the new one in; the same id carries on; its own volume, below the sounds | Solarus `sol.audio.play_music` (same tune: not restarted); Pokémon's fade between routes |
| **A scene's tune** (command `music: <id>` / `music: null` / `music: map`) | a script changes or stops it; `map` gives it back to the map | Tuxemon `play_music` / `stop_music`; the `music` command cut from engine v2 (record engine-v2, finding 39) comes back with a use |
| **The title** (`game.json` `title.music`) | the tune of the title screen | Solarus's title script playing a tune |

Files: ogg Vorbis, about 96 kbps stereo (a 3-minute tune is about 2 MB; the Prologue's five tunes about 10 MB). Loaded when first
needed; the title loads the village tune while it shows, so the first step into Brindlemere does not wait. A browser plays sound
only after a key: the title's first key starts it (on the handheld too).

Nothing CinderKing-specific goes into the engine: which tune where is map and story data.

## Tests

- engine review: entering a map with a tune plays it; the same tune across two maps is not restarted; `none` stops it; the
  `music` command changes it and `map` gives it back; a fight leaves it playing; the volume of music is its own.
- data-check: every map's `music` and every command's id is in `audio.json`; every file exists; every tune has a line in
  CREDITS.md.
- the Prologue play-through runs unchanged (music does not change what happens).
- by ear, on the handheld: the author.

## Questions for the author

1. The tunes: Shards of Luddu for the whole Prologue (recommended), or listen to the others first?
2. The places table above: as proposed (recommended), or changes?
3. Fights: keep the map's tune (recommended for now: no guitar fight tune found yet), or find a separate fight tune?
4. A music volume in the settings, apart from sounds: later, with the settings screen (recommended), or now?

## Size

Half a session: the engine pieces with their tests, the tunes converted and placed, the credits.
