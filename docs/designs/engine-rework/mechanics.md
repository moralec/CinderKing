# The mechanics list

Row 1.0.1 of the engine rework (`design.md`, "The mechanics list"; goal G4). 2026-11-30.
Every play mechanic Chapters 1 to 8 need, from `story/CHAPTERS.md`, the chosen outline in `story/STORY-RESEARCH.md` §3
(lines 143-238), `story/LORE.md`, and the old game's quests (`game/data/world.json`), with one mark each, checked against
`game-v2/main.js:60-209`, `game-v2/systems/runner.js:25-38`, `core/effects.js`, `core/cond.js`, `core/story.js:352` (trigger
kinds: enter, wear, win, level, hurt) and the pack's keys (`data/story/P.json`). Nothing here is new content.

| Mechanic | Chapter(s) | Mark | How |
|---|---|---|---|
| Chapter cover and chronicle | 1-8 | Data today | `cover` (`main.js:177`) and an entry in `data/covers.json`, as the Prologue's. `CHAPTERS.md:3` |
| A chapter begins; its pack is loaded | 1-8 | Data today | A pack per chapter in `game.json` `packs` (`core/content.js:52`). **A listed flag begins a later chapter** (design compiler-any-game, 1 Dec): each later pack names one `begins` flag in `packs`, an earlier chapter's content sets it with `set-flag`, and the story compiler adds it to the later pack's entries (the mark), so they are false until then; the engine does not read `begins`. The data checker asks that the first pack has none, each later pack has one, and an earlier pack lists and sets it. Entries may still gate on `chapter-N` (`core/cond.js:26`). `state.chapter` never changes, so `in-chapter:` stays `P` |
| A main quest as a chain of steps | 1-8 | Data today | `quest` (`to: advance`), `note`, `journal` on `stage:`. `STORY-RESEARCH.md:171-238` |
| A person moves the quest on or gives a clue | 1-8 | Data today | `talks` with `when`, and `quest`. E.g. Gibbet Jack, `STORY-RESEARCH.md:178` |
| An item given or taken by a person (bell, ledger, letter, ingot, blade) | 1, 2, 5, 6 | Data today | `give` / `take`. `STORY-RESEARCH.md:204, 211`; `game/data/world.json:161` |
| A named boss, no Run | 1-8 | Data today | `battle` with `boss: true` and `as` (`main.js:199-200`), a foe in `data/srd/monsters.json`, a portrait in `data/battle.json` |
| A boss drops a quest item | 1, 2, 3, 6, 7 | Data today | The battle's `win: [{give: ...}]`. `STORY-RESEARCH.md:179, 213, 228` |
| Two bosses in one chapter; a weaker foe under the same name | 7 | Data today | Two `battle` steps; `as` keeps the name (`vampire-spawn` as Velda). `STORY-RESEARCH.md:321-323` |
| A foe only one weapon can hurt (Vharaxis and Winter's Tooth) | 8 | Needs its own small design | The battle rules have no such foe (the old game had `foe.if_weapon`, `game/data/world.json:212`). `cond` has `armed` and `has:`, nothing for "wields this item". `STORY-RESEARCH.md:160, 236` |
| A foe standing on the map, fought on A ("bump fight") | P; later, any | Data today | A thing with `sprite`, `show` and a `battle` in its `says` (`P.json`, `cellar-rat-a`). `PROLOGUE-THREE-STAGES.md:51`. Not in the later outlines; listed because CUJ 3 names it |
| Random fights per area, harder further from home | 1-8 | Data today | `encounters` (zone, rate, foes, `when`). `STORY-RESEARCH.md:98-99`; `COMPENDIUM.md:66-67` |
| An area goes quiet after its chapter (the crypt on the revisit) | 5 | Data today | The zone's `encounters` with `when: not:done:...`. `LORE.md:130` |
| The crypt gate, opened with a key from a chest | 1 | Data today | A chest thing that gives `crypt-key`; a `locks` or `gates` entry on `has:crypt-key`; `take` as the key crumbles. `game/data/world.json:164-165` |
| A road closed until a pass is carried (Letter of Passage, Stonejaw) | 5 | Data today | A gate with `until: has:letter-of-passage`. `STORY-RESEARCH.md:204`; `LORE.md:44`. The outline does not say the letter opens the toll-fort; it may only be for Brakka |
| A road closed by a side quest (Chief Krug closes the dwarves' road) | 5 (side) | Data today | A gate with `until: done:goblin-toll`. `STORY-RESEARCH.md:275`. Whether it really blocks the road is not stated |
| Open the Cindergate with the Cinder Key | 8 | Data today | A gate or lock on `has:cinder-key`, and `run` of a scene. `STORY-RESEARCH.md:235` |
| A thing that gives an item on A (sealed crate, Moon Stone, star-iron vein, oath-chest) | 3, 4, 5, 7 | Data today | A thing's `says` with `give`, or `open: loot`. `STORY-RESEARCH.md:188, 198, 207, 279` |
| A thing that gives only a note (the bare altar) | 7 | Data today | A thing's `says` and `set-flag`. `STORY-RESEARCH.md:224` |
| Three blade pieces; one freed from the stone knight on a revisit | 5 | Data today | Three items and `has:` on each; the thing's `says` on `when`. `LORE.md:129-130`. Where the other two pieces lie is not in the outlines |
| The blade reforged by the smith | 5, 6 | Data today | `take` the ingot and pieces, `give frost-brand`. `STORY-RESEARCH.md:211-214`. Told by talk only; no crafting screen in the outlines |
| The world changes on the map (ash on the fields and the pond, a lamp relit, a clear sky, the bell in the chapel) | 2, 4, 7, 8, side | Data today | `lights` (an overlay on `when`), `patches`, a new overlay in `data/overlays.json`. `STORY-RESEARCH.md:125, 229, 237, 273` |
| People appear or move by stage (the Last Warden; the father, freed, at home) | 7, 8, side | Data today | `places` with `when`. `STORY-RESEARCH.md:233`; `CHAPTERS.md:15` |
| Travel between distant towns (Brindlemere, Highmarrow, Saltmere, ...) | 2-8 | Data today | `gates` and `travel` between maps; drawing the maps is map work. A world map or fast travel is not in the outlines; it would need its own design |
| The ferry through the Mangrove Maze | side area | Data today | A ride as a scene (`fade`, `travel`). `LORE.md:80`. If the player steers a boat, that is its own design |
| A toll paid in gold (the trolls of the Mangrove Maze) | side area | Data today | `choice`, `if gold:N`, `take` with `gold`, `set-flag`, a gate's `until`. `LORE.md:80`. The old Troll Bridge quest is a fight, not a toll: unclear which is meant |
| Side quests that open in tiers by region | any | Data today | `talks` and `triggers` on `done:` and `chapter-N`. `STORY-RESEARCH.md:126-128` |
| XP and the level cap across eight chapters | 1-8 | Data today | `give` with `xp`; `data/srd/rules.json`. `STORY-RESEARCH.md:324-325` |
| Shops in new towns (Highmarrow's market, Saltmere) | 2-8 | Data today | `data/shops.json` and `open: shop`. `COMPENDIUM.md:9, 14` |
| Books and records read in Highmarrow's library and the ruins | 2+ | Data today | `open: book` and the pack's `texts`. `LORE.md:103` |
| Hale, "helper" in Chapter 1 | 1 | Data today | If he only talks: `talks`. If he follows Rowan or fights beside him, it needs its own design (one hero against one foe; no follower in `systems/actors.js`). `STORY-RESEARCH.md:173` |
| The end of the game: Maren's last talk, the credits, back to the title | 8 | A new command word | `credits`: a handler that calls `openCredits` (`pages/title.js:9`) and returns to the title. No script word ends the game today. `STORY-RESEARCH.md:237-238` |

29 data today, 1 a new command word, 1 needs its own design.
