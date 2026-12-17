# Music tools: measuring and cutting fight tunes

Made 17–18 Dec 2026 while picking the undead's fight tune. Run with numpy through uv (numpy is not installed system-wide):

    uv run -q --with numpy python3 tools/music/rank.py <mp3s...>          # busiest 50 s of each track + its "movement" score
    uv run -q --with numpy python3 tools/music/tempo.py <mp3> <from> <to> # beat length (check the long-lag lines: 8 and 16 bars)
    uv run -q --with numpy python3 tools/music/loop.py <mp3> <name> <start_lo> <start_hi> <bars> <beat>

`loop.py` finds the best start in the window whose bar-line repeat matches (loop length tuned within ±1 %), adds an 80 ms
crossfade, peaks at 0.84 and writes `<name>.f32` (mono, 44.1 kHz). Then:

    ffmpeg -f f32le -ar 44100 -ac 1 -i <name>.f32 <name>.wav
    ffmpeg -i <name>.wav -af volumedetect -f null -        # aim for mean about -14.4 dB, like the other fight tunes
    ffmpeg -i <name>.wav -ac 1 -ar 44100 -c:a libvorbis -b:a 48k cinderking/assets/music/<name>.ogg

Measure every clip for sound before anyone listens to it (a silent clip once cost a whole review round).

## Movement

"Movement" is spectral flux (how much the sound changes frame to frame) averaged over the busiest 50 seconds, after
bringing every track to the same level, so loudness doesn't count. It says how busy a tune feels, not whether it is good.

What the author decided, and why it matters:

- 17 Dec, from four tunes, the author picked Night of Chaos (movement 20). In the game it didn't feel like an action
  scene: "We need something more as an action scene." The living foes' Master of the Feast scores 32.
- 18 Dec, from thirteen tunes with their scores shown, the author picked **J, Darkling** (35). So a fight tune
  should score above about 30. The author chose it over the top scorers
  (Death and Axes 43, Killers 41), so the score is only a first filter.

The thirteen on the listening page (https://claude.ai/artifact/AWpeRCa9wgvcUixYhRMtU9), all Kevin MacLeod, CC BY 4.0:

| Letter | Tune | Movement | Cut from |
|---|---|---|---|
| 0 | Master of the Feast (the living foes' tune) | 32.1 | |
| A | Danse Macabre | 31.9 | |
| B | Unholy Knight | 36.8 | |
| C | Gathering Darkness | 14.6 | |
| D | Night of Chaos (undead tune 17 Dec, replaced) | 20.3 | 2:05 |
| E | Hall of the Mountain King | 37.6 | 1:31 |
| F | Killers | 40.9 | 0:03 |
| G | Death and Axes | 42.5 | 0:27 |
| H | Grim Idol | 39.3 | 2:40 |
| I | Strength of the Titans | 38.4 | 0:04 |
| **J** | **Darkling (the undead's tune since 18 Dec)** | **34.6** | 0:05 |
| K | Return of the Mummy | 35.8 | 1:53 |
| L | Aggressor | 35.6 | 2:03 |

Darkling in the game: 140 bpm (beat 0.4287 s), 32 bars from 0:03.8, 54.9 s, mean -14.5 dB. At the joint the sound
changes less than in three frames out of four elsewhere in the loop. Sources come from
`https://incompetech.com/music/royalty-free/mp3-royaltyfree/<Title>.mp3`. 44 tracks were ranked in all; the page
had thirteen of them.
