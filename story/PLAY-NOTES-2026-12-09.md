# Play notes, 9 Dec 2026

The author's notes from playing on 9 Dec (evening). Each note as the author gave it, then sorted and addressed through its layer.

Build: the handheld's build of 9 Dec (help lines, card V2HL; installed before addenda F and G, which were built the same evening
and wait to be installed).

| # | Where | Note (the author's words) | Kind | Status |
|---|---|---|---|---|
| 1 | The Prologue's opening and each chapter's | "I suggested the narration text that starts a prolog and each chapter gets a voice over something with an epic voice. Maybe you can create artifacts with a few options. I think I would elevate the game a lot." | sound / voices: a narrator for the openings only (changes the 4 Dec rule "no narrator", memory sound-and-voices) | options page made (4 voices reading the cover's chronicle over a music bed, gpt-audio, $0.27): https://claude.ai/artifact/UaVE97mGh1fZk9gvsuVmw9; waits for the author's pick |
| 2 | Eating the apple | "Bug. Eating the Apple removes hit points" | bug (item use) | fixed: Mabel's apple heals 3, and `healHero` (core/hero.js) read a full hero's hp `null` as 0, so it set him to 3. Card V2PN (step 997): null is full |
| 3 | The wooden toy quest | "bug the image of the mission of the wooden toy ... giving away who you should give it to." | bug (the quest's picture shows the person it is for) | fixed: the quest's face is Rowan (story/drafts/KEEPSAKES.md `giver: rowan`); the compiler now allows the hero as a quest's face (tools/story/emit_engine.py) |
| 4 | The Hearth Book | "Last sentence of the hard book appears to be a commentary." | words (the Hearth Book's last sentence reads as a note, not the book's voice) | asked: the line is "Under the last saying, in a small, neat hand: For Daveth, every night." (story/drafts/BOOK-3-hearth-book.md); approved book text, so the fix waits for the author's pick |
| 5 | Arena, the ham thief | "The ham thief disappears for a second after you hit him one time." | bug (arena picture after a hit) | fixed: a hit body blinks, and a roll that froze the fight on a hidden beat kept it hidden for the whole hold (about 1.5 s); also the foe's picture hung half off the right edge at its start spot. Card V2PN (step 997): shown during a hold; pictures kept inside the room |
| 6 | The shop | "We also need alternative music for the seller." | sound / music (the shop's loop: new versions to choose from) | six Kevin MacLeod tunes (CC BY 4.0) on the same options page; waits for the author's pick |
| 7 | — | "We also need." (cut off) | — | ask |

## Round 2: Chapter 1 and the arena (the author, 9 Dec, later the same evening)

"LETS KEEP A LIST FOR A NEW ROUND OF FIXES". Photos: story/play-notes/2026-12-09-ch1-cover.jpg, 2026-12-09-thornwood-hut.jpg.

| # | Where | Note (the author's words) | Kind | Status |
|---|---|---|---|---|
| 8 | Arena | "another thing that is missing is the possibility to see the damage once you hit ... Let's mock it up." | arena look: a damage number over whoever is hit | mocked: story/play-notes/2026-12-09-damage-numbers-mock.png (A small, today's engine as is; B big edged white; C big edged, red when Rowan is hit). The engine already has the number (layouts arena.float), off in CinderKing; B and C need a small engine card. Waits for the pick |
| 9 | Chapter 1's cover | "subtitle is cut" | bug: the cover's line ("A bell tolls beneath the graveyard. Nobody rings it.") runs past the screen's edge | to fix (wrap or shorten) |
| 10 | Thornwood, the wood hut | "you can't enter the wood hut" | bug: no door into the woodcutter's hut | to look at |
| 11 | Hale | "Hale deserves a new image (both portrait and icon)" | art: Hale's portrait and map sprite | to make |
| 12 | Hale's talk | "Hale conversation gives the same options every time. Not disappearing like the others." | bug: his replies are not marked used, unlike the other people's (memory talk-layout: replies once by default) | to look at |
| 13 | Brother Tobin | "Brother Tobin also needs new images voice etc." | art + voice: portrait, sprite, voice snippets | to make |
| 14 | Chapter 1, Rowan's thoughts | "Self reflections are using the wrong type of box." | bug: Rowan's thoughts in the dark game-message box instead of the cream box with his face (memory message-looks) | to look at |
