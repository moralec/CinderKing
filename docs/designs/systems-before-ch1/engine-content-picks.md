# Engine and content: the author's picks (30 Nov)

From the Unreal Tournament research (docs/research/unreal-tournament-1999.md) and the picking page
(https://claude.ai/artifact/MuAvBRkmnqJPbeQYNhSZ9B). The author picked every row, 30 Nov. This adds to the approved design
[design.md](./design.md) and does not replace it: the "Where" column says which piece already covers each pick, and which picks are
new work that needs its own short plan before it starts.

## Yes

| # | Idea | Where |
|---|---|---|
| 1 | Each chapter is a package (its own pack with a list of what it adds) | design Piece 4 (chapters merge) and the manifest |
| 2 | Ids never change; the compiler refuses an unknown id | design Piece 2 (fixed ids, links by id) |
| 3 | Version numbers on saves and packs; old saves upgraded on load | design Piece 2 (SAVE_VERSION 3) + new: a version on each pack |
| 4 | Content never runs code: only the engine's fixed word list | already true (core/effects.js, core/cond.js); write it into the design bible (22) |
| 5 | Words are only ever added, never change meaning | new rule; the compiler's vocabulary check enforces it |
| 6 | A core pack for shared things (items, monsters, screen words, layouts, kinds) | new; fits Piece 4's loading |
| 7 | Write down the list of moments (enter, wear, win, level, hurt, pick up, talk, look, nightfall ...) | new, small: a list in the design bible; a new moment = a new card |
| 8 | Overlap report: anything two pieces of content both change | new; a compiler check, next to Piece 2's id check |
| 9 | One build command per chapter: compile, check, install, play-through | new, small: wraps today's steps |
| 12 | Map tool as one pipeline (painted map to walk grid, roofs, spots, doors, reach check) | new; gathers tools/maps/* |
| 13 | Every tool has a test | rule; the compiler has tests, the map tools need them |
| 14 | Kinds: define once, place many (barrel, sign, rat nest, shopkeeper) | new; containers and signs are the first two |
| 15 | Encounter tables per area | partly there (P's encounters); make it a table per zone in the pack |
| 16 | Scenes as a content kind (picture, moving parts, one line) | new; needs a `scene` command card; waits on the pilot picture |
| 17 | Chapter rules (switch systems on or off per chapter) | new; later in Chapter 1 if a beat needs it |
| 19 | Play record + not-yet-played report | design Pieces 5 and 7 |
| 20 | A play-through test for every chapter, built from the pack | new; generalise tests/play.mjs (story.play.P) |
| 21 | Old saves folder: each build must load every kept save | new, small: a folder + one suite test |
| 22 | One design bible: rules, voice, systems every chapter follows | new; gathers docs/CHAPTER-PROCESS.md, the memory rules, ROWAN-VOICE |

## Later

11 Content browser page; 18 Optional rule packs; 23 A chapter-making guide; 24 Ship the tools with the game;
25 Engine as a base for other games.

## No

10 Live preview.

## Next

In the Chapter 1 process session: put the new Yes rows into the layer checklists (the cheap rules 4, 5, 7, 13, 22 first), and
fold 6, 8, 9, 14 and 21 into the systems design's order before Chapter 1's beat sheet is built on them.

## Order (the author, 30 Nov)

"1. Finish prologue. 2. Refactor into packs. 3. Move to chapter 1 when we have all working in the new system."

Packs by kind (proposed 30 Nov, the author: "I agree with you"): weapons and armour, gear and supplies, monsters, people, kinds
(barrel, crate, sign, chest, bookshelf), sounds and music, scenes, screen; plus one pack per chapter (maps, who stands where, talks,
quests, moments, books, encounters, shop stock, keepsakes). A chapter uses shared things by id only; each pack has its own version;
new monsters and weapons always go in the shared packs; something that starts in one chapter moves to a shared pack once a second
chapter needs it. The Prologue becomes the first chapter pack, and its play-through must pass unchanged before Chapter 1 starts.
