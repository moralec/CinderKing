# Chapter 1: every picture and sound, with its source and price (step B1, 5 Dec)

Prices are the ones already paid for the same kind of piece (PROVENANCE.md): a Retro Diffusion 64 x 64 face or icon $0.06, a
walking sheet $0.10-0.28. "Free" means our own script, the game's own pictures, or Dungeon Crawl Stone Soup tiles (CC0).

## Already done, free (5 Dec)

| Piece | Source |
|---|---|
| Battle pictures of the ten foes | the foe sheet: eight were there (skeleton, giant rat, stirge, giant wolf spider, cultist, gray ooze, shadow, cult fanatic); the Risen (zombie, frame 71) and the Gate Warden (animated armour, frame 72) added from DCSS tiles, CC0 |
| Foe stats | all ten in data/srd/monsters.json (SRD 5.1) |
| Six maps | painted and installed (A8, A11) |

## To buy (B2: the author's OK on the price)

| # | Piece | Size | Source | Price |
|---|---|---|---|---|
| 1 | Brother Tobin's face: calm, happy, worried | 64 x 64 x 3 | Retro Diffusion, as the Prologue's faces (art/characters/portraits/gen.sh) | $0.18 |
| 2 | Brother Tobin's walking sheet | 48 x 48 x 10 | Retro Diffusion four-direction sheet, cut by cut48.py | about $0.28 |
| 3 | Hale's face: calm, happy, worried (scared) | 64 x 64 x 3 | Retro Diffusion | $0.18 |
| 4 | Hale's walking sheet | 48 x 48 x 10 | Retro Diffusion | about $0.28 |
| 5 | The Gravecaller's face (one mood: cold), for his words before the fight | 64 x 64 | Retro Diffusion | $0.06 |
| 6 | The Gravecaller on the map (hooded, at the bell), one standing frame | 48 x 48 | Retro Diffusion topdown asset | $0.06 |
| 7 | Icons: crypt key, captain's key, ash-ring token, red rag, Hesk charm, the lamp | 64 x 64 x 6, shown at 16 | Retro Diffusion topdown asset, as the keepsakes | $0.36 |
| | One retry each for the faces and sheets (the Prologue needed three rounds) | | | about $1.00 |
| | **Total** | | | **about $2.40, at most $3** |

## Free, made by the loop

| Piece | How |
|---|---|
| Foes seen on the maps (two Risen in the graveyard, the Ash Shade, the Gate Warden, the kneeling dead) | cut from the foe sheet at 16 px, as the Ham Thief's rat (PROVENANCE row 100); the kneeling dead are the skeleton frame darkened |
| Battle backdrops: graveyard, crypt | colours in data/backdrops.json (a biome each), no picture |
| Two 1-minute loops (graveyard: wind and crows; crypt: drips and a low hum) and the bell rung backwards | tools/sfx/make_sfx.py, seeded noise and sine waves, as the five Prologue sounds; the backwards bell is the bell.ogg reversed |
| Music | the tracks already in data/audio.json (the-cloister for the crypt, a-meeting-in-the-forest for Thornwood) |
| Tobin's and Hale's one- or two-word voices | the local voice model the Prologue's voices use (assets/voice/manifest.json) |
| Stand-ins until B2 is approved | Tobin: Orwyn's sheet and faces in a monk's brown; Hale: Pella's sheet and faces recoloured; the Gravecaller's face: the cult fanatic's battle picture at 64 px; icons: ui/key.png for both keys, ui/torch.png for the lamp, keepsake pictures recoloured for the token, the rag and the charm. Each is listed in PROVENANCE as **STAND-IN** |
