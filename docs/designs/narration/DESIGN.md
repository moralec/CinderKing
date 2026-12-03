# Narration and voices (design, in review: draft 1, the author's direction and answers, 3 Dec)

The author, 3 Dec: "I suggest we give each character a small hello or expression. 'Hello there' kind of thing. Each one on its own
unique voice. It uses it every time we interact. We keep the voice for the prologue text and some key stories. The story that is
told by the old man in his hut, we can change from there on screen so an animated scene similar to the one we did in the graveyard.
So it's important. Everything else stays as text."

Built on the music branch's audio (docs/designs/music: tunes, loops, sounds, loading outside Phaser's loader). Background: the
research note docs/research/music-and-narration.md (3 Dec): partial voice is the norm (Octopath, DQXI, Persona voice the story
scenes, town talk stays text); a short spoken line or sound as a talk opens is Fire Emblem's and Animal Crossing's pattern;
Bastion's narrator rules (short lines, only what the player cannot see, never instructs, never repeats).

## What a player hears

1. **A greeting per person.** Talking to Orwyn, Maren, Pella, Mabel or Old Hollis, the talk box opens with their short spoken
   greeting ("Hello there" kind), in their own voice, every time. The talk itself stays text, as today. The greeting is heard, not
   written (the text box shows the talk as now), so the rule that the player never reads the same line twice still holds.
2. **The narrator** reads the Prologue's text (its cover and chronicle) and a few key stories, in one narrator voice. The text shows
   as it does now; the voice reads it; the music drops to about a third while the narrator speaks (the research note: a voice about
   10 dB over the music) and comes back after.
3. **Old Hollis's tale becomes an animated scene**, like the storm-night vista over the crypt: painted pictures that pan and change,
   the narrator telling the tale over them (today's 14 pages, cut to fit the pictures), sounds as in the vista. Sitting on his
   bench starts it; B leaves it at any moment, as the tale's pages can be left today.
4. Everything else stays text: Rowan's thoughts, the rest of every talk, signs, books, cards, game messages.

## How the voices are made

Spoken lines are made once, on the PC, with a local text-to-speech model, and shipped as ogg files (mono, like the tunes): nothing
speaks live on the handheld. Each person gets their own voice from the model's set (different age, pitch, accent); the narrator
another. A voice sampler page, like the music picks page, lets the author hear each person's greeting in three or four candidate
voices and pick. The model (and its licence for a game) is chosen when the sampler is built; the research note's warning applies:
players call synthetic character voices "robotic", which is why voice stays short (a greeting) or narrated (a storyteller).

## The engine pieces (to be detailed in draft 2)

| Piece | What it does | Copies |
|---|---|---|
| A greeting sound per person (cast.json `greeting: <sound id>`) | played as their talk box opens (systems/converse.js) | Fire Emblem's voiced line at a talk's start; Animal Crossing's per-character voice |
| A voice channel (`audio.voice(id)`) with music ducking | one voice at a time; the tune drops while it plays; B or the next page cuts it | the research note: ducking about 10 dB, down fast, back slower |
| Narrated pages (a page's `voice: <sound id>`) | a cover or chronicle page, a scene's line, plays its spoken file | Bastion's narrator over play |
| A scene of several shots (vistas.json: a list of shots, each a picture, pan, time, narrator line) | Old Hollis's tale as pictures with narration | the storm-crypt vista (card V2VS), extended from one shot to several |
| A build step for voices (tools/voice: text in, ogg out, by voice id) | makes and remakes the spoken files from the story text | the map and story compilers: data in, game files out |

## The author's answers (3 Dec: "All your recommendations accepted")

1. **Greeting every time, one per person** (as asked), or two or three greetings per person taken in turn so it wears less? One per
   person, as asked (recommended); variants can be added later per person.
2. **Rowan has no voice** (he is the player, as in Pokémon and Zelda), only the five villagers and the narrator. Recommended.
3. **The narrated texts:** the Prologue's cover and chronicle, Old Hollis's tale, and the Chapter 1 cover. Any other "key story"?
   Recommended: these four, and each later chapter names its own.
4. **Old Hollis's tale as a scene: four or five painted pictures** (Retro Diffusion, as the storm-crypt vista; the tale's moments:
   the dragon, the king, the fire, ...), the narration cut to about a minute. Recommended. The pictures are new art.
5. **Settings later:** a Voice choice (Narrator and greetings / Off / read all text aloud) comes with the settings screen.
   Recommended.

## Size

Two sessions: one for the voices (the model, the sampler page, the build step, the greetings and the narrated pages); one for Old
Hollis's scene (the pictures, the multi-shot vista, the narration).
