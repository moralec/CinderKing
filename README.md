# Ashes of Aldermoor

<p align="center"><img src="story/art/ashes-of-aldermoor-cover.png" alt="Ashes of Aldermoor cover" width="320"></p>

> **Every night, a bell tolls beneath the grave of Brindlemere.** Nobody in the village rang it. Nobody alive, anyway.

A 16-bit fantasy RPG in the spirit of the Game Boy Color classics: a small village, a haunted crypt, a cult that sings to wake a
dragon, and d20 battles drawn from the SRD 5.1 rules. I'm building it with a hybrid team of AI agents: a model running on a home
server in my office writes the engine, cloud models plan and review the work, and I play each build and say what is wrong.

<p align="center"><img src="docs/readme/screens.png" alt="Brindlemere, a look at the wheat, and a fight with the Gravecaller" width="820"></p>

## Play

- **In a browser:** https://aoa.ag-insights.co.uk works on a computer and on a phone, upright (Game Boy layout) or sideways.
  Your game saves in the browser: START, then Save; Continue picks it up after a reload.
- **Keys:** arrows move, Z or Space is A, X is B, Enter is START. A pad works too.
- **On a handheld:** it runs at 60 fps on an ANBERNIC RG40XXV (Knulli), as a port in the Ports list.

What's playable: the Prologue in Brindlemere and Chapter 1, the Thornwood graveyard and the crypt beneath it, with their side
missions. The story runs to eight chapters in three acts; the rest is written as an outline in `story/` and comes chapter by
chapter.

## Build it yourself

```
(cd cinderking && npm run ship)               # builds the game into engine/ship
python3 -m http.server -d engine/ship 8000    # then open http://localhost:8000
```

The engine and the game are separate: `engine/` holds the engine and nothing of this game, `cinderking/` holds the game's data
and pictures, and `node engine/build.mjs --content <folder> --out <dir>` builds any game folder that has a `data/game.json`.

## How it is made

- **The engine, written locally.** Qwen3.6-35B-A3B (3B active parameters) runs on a Mac Pro (2012) with two NVIDIA cards, a
  Tesla T4 and a Quadro RTX 4000, through llama.cpp and the Pi coding agent. It works from *cards*: small steps, each with a test,
  each in a fresh session, and a step only counts when its test passes. Most of the engine was written this way.
- **The senior developers, in the cloud.** Claude writes the cards, reviews each build and drafts the story text from my outline.
  Some engine changes are also made directly by a Claude session when it's quicker than a card (the phone controls, for example);
  `PROVENANCE.md` records which is which, change by change.
- **Me.** I set the direction, play every build, write the bugs and the wishes, and approve each picture and each line of story
  before it goes in.
- **Pictures.** The maps come from a map machine in `art/machine/`: it lays out pieces drawn by Retro Diffusion, and Gemini's
  image model repaints the rooms. The people, faces and items come from Gemini's image model too (Nano Banana), cleaned and cut
  by script; the smallest things are drawn pixel by pixel. Battle portraits for some monsters come from Dungeon Crawl Stone
  Soup's tiles (CC0).
- **Sound.** Open music, mostly Kevin MacLeod's (incompetech.com), each track credited in `cinderking/assets/music/CREDITS.md`;
  the short spoken lines are made locally with Kokoro-82M; the one-off sounds are synthesized by script.

Why the hybrid way: I started out aiming for 100 % local. The coding works locally; planning doesn't yet (local plans came out far
weaker than a frontier model's in blind reviews). So the code is local where it can be, and the planning comes home when a bigger
card lets me run larger models.

## What is where

| Folder | Holds |
|---|---|
| `engine/` | the engine (code, its own fonts and HUD icons, its tests, the build) |
| `cinderking/` | the game: `data/` (maps, people, items, story packs) and `assets/` (pictures, music, voices) |
| `story/` | the words: the outline, chapter scripts, and the story sheets the story compiler turns into game data |
| `art/` | approved art and the tools that make it (the map machine, the people recipe) |
| `tools/` | the story compiler, the map tools, sound and voice scripts |
| `sprints/` | the cards the local model builds from, with their tests |
| `docs/` | designs, processes, the backlog; `docs/WHERE.md` is the full rule of what goes where |
| `game/` | the first version of the game (Phaser 3), kept for its history |
| `PROVENANCE.md` | who made each part, local, cloud or me, and when |
| `CREDITS.md` | the open works the game uses and their licences |

## Licence

The game's code is under the **MIT licence** (`LICENSE`). The original story, text, world data and cover art are under
**CC BY 4.0** (`LICENSE-CONTENT`). Third-party works keep their own licences: the SRD 5.1 (CC BY 4.0), the music (CC BY, CC BY-SA
and CC0, track by track in `cinderking/assets/music/CREDITS.md`), Kokoro-82M (Apache 2.0), Dungeon Crawl Stone Soup tiles
(CC0), and the works listed in `CREDITS.md`.
