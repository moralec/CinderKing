# Chapter 1: the steps (the loop's work list, 5 Dec)

The author, 5 Dec: "Let's make a plan of everything that needs to happen in steps and then execute via a loop." The design is
story/CHAPTER-1-PLAN.md; open questions are in story/OPEN-QUESTIONS.md.

**How the loop works.** Each turn takes the first step that is not done, does it, checks it, marks it `done` with a one-line note,
and moves on. It stops and waits at a **GATE** (the author's OK) or a **$** step (paid, price shown first), and at anything that
needs engine code (that goes to Qwen as a card, never patched). No commit or push without the author's go.

**Unsupervised from 5 Dec** (the author: "Continue in a loop unsupervised"): a GATE is no longer a stop. The loop does the work, records
what the author must look at under *For the author* at the bottom, and goes on. A **$** step without an approved price is left `waiting` and the
loop goes on with free stand-ins (listed in PROVENANCE as STAND-IN). It stops only at engine code, and at commit or push. Each turn appends a line to
logs/.

Status: `todo`, `doing`, `done`, `waiting` (on the author), `blocked` (with why).

## A. Maps (layer 3)

| # | Step | Gate | Status |
|---|---|---|---|
| A1 | Hand fixes: hall 3's west passage; the 2-5 passage aligned; the Bell Chamber's stair darkened | - | done 5 Dec: ten passages carved through the double walls (floor patch, shaded edges); hall 2's south gap moved to cols 6-7 under the chapel's arch; daylight faded on the Bell Chamber's stair (crypt-f2/p03/result-fixed.png) and the Catacombs' stair up |
| A2 | Join the nine halls into one `catacombs` picture (60 x 39), as the map machine's run for it | - | done 5 Dec: art/machine/out/catacombs/joined/catacombs.png (960 x 624), from p01 halls 1,2,5,6,7,9 and p02 halls 3,4,8 |
| A3 | Mark `tobin-lodge`: walk grid, door, spots (tobin, table, shrine, shelf, hearth), over layer | - | done 5 Dec: rooms/tobin-lodge.json marks; places file written; door 4,8; spots tobin, ledger, hearth, shelf, spades, cot (the shrine is out of reach above the cot) |
| A4 | Mark `crypt-f1` (the Knight's Hall): walk grid, stairs up and down, spots (knight, niches, offerings, coffins) | - | done 5 Dec: rooms/crypt-f1.json marks (p02); stairs up 9..10,3; stairs down entered from the west at 15,10..11; spots knight, niches, offerings, coffins, entry |
| A5 | Mark `crypt-f2` (the Bell Chamber): walk grid, stairs up, spots (bell, gravecaller, kneeling dead, relief, candles) | - | done 5 Dec: rooms/crypt-f2.json marks (p03, the faded stair); stair foot 11..12,4; spots bell, gravecaller, four kneeling dead, relief, candles, coffins |
| A6 | Mark `catacombs`: walk grid (water solid), stairs up and down, the iron gate as a block, nine encounter zones, spots (captain's tomb, stash, shrine, panel, plaques, loot spots, visible foes) | - | done 5 Dec: rooms/catacombs.json marks; all 1073 floor cells connected; stair down only through the iron-gate block (53,33); six zones; 19 spots, all reachable; export_tmj.py and mark_room.py learnt named zones and one block |
| A7 | Thornwood: the block plan from r01 (road from the west, wood, pond, walled graveyard, lych-gate and yew, Tobin's lodge, crypt house) | **GATE**: plan | done: plan approved by the author 5 Dec ("Approved"); plan drawn 5 Dec, board/designs/ch1-catacombs/thornwood-plan.png (40 x 26) |
| A8 | Paint Thornwood (one or more calls) | **$** about $0.07-0.30 | done 5 Dec: one call, $0.07 (art/machine/paint_area.py, areas/thornwood-plan.json, out/thornwood/p01); in Brindlemere's style; the pond has a brook running south |
| A9 | Mark `thornwood`: walk grid, doors (lodge, crypt, the road west), spots (Hale's yew, open graves, the key, two Risen), over layer | - | done 5 Dec: rooms/thornwood.json marks; road exit `road-west`, arrival spot `west` (the gate's target), doors lodge 11,10 and crypt 31,11; pond and brook water; the lych-gate roof on the over layer; all spots reachable (a grass tongue south of the pond is closed off, nothing on it) |
| A10 | Brindlemere's east road: the exit to `thornwood` (the east gate patch already opens on the quest) | - | done 5 Dec: spot `east-road` (62,3) added to Brindlemere's places file for the way back; note for E2: the east gate is open only at stage 1-5 (P), so Chapter 1 must keep it open after the quest |
| A11 | Export all six maps to .tmj (tools/maps/export_tmj.py), install pictures in cinderking/assets/maps, list them in game.json; each loads in the game | - | done 5 Dec: five new .tmj and pictures installed, listed in game.json; Brindlemere got only the `east-road` spot (tools/maps/add_spots.py, no re-export); export_tmj.py takes a room with only named doors, mark_room.py writes an outdoor area's doors to layers.json; data-check: all 13 maps load, 94 places resolve, all good |
| A12 | The six maps walked in the game, a screenshot of each | **GATE**: maps | done 5 Dec: the author OK'd the maps ("Ok"); screenshots in board/designs/ch1-catacombs/maps-in-game.png |

## B. Cast and foes (layer 4)

| # | Step | Gate | Status |
|---|---|---|---|
| B1 | List every picture needed with its size and source (Tobin, Hale: faces in moods, walking sprites; the Gravecaller and nine foes: battle art and map sprites; the kneeling dead; icons: crypt key, captain's key, lamp, ash-ring token, red rag, Hesk charm, loot; battle backdrops: graveyard, crypt) and what each would cost | - | done 5 Dec: story/CHAPTER-1-ART.md; all ten foes have stats and battle pictures (the Risen and the Gate Warden added free from DCSS tiles, CC0, frames 71-72); sound, music, voices, backdrops and map foes free |
| B2 | The price list to the author | **GATE** **$** | waiting: the price list (story/CHAPTER-1-ART.md, To buy): about $2.40, at most $3, for Tobin, Hale, the Gravecaller and six icons |
| B3 | Generate, pick (the author picks faces), cut into sheets, add to cast.json, battle.json, items, backdrops; PROVENANCE rows | - | done 5 Dec (stand-ins): Tobin, Hale, the Gravecaller in cast.json (recoloured Orwyn, Rowan, the cultist tile), the Gravecaller a named Cult Fanatic (frame 73), five map foes at 16 px; PROVENANCE rows marked STAND-IN; icons and sounds are made in E2; the bought art replaces the stand-ins after B2 |

## C. Words (layer 5)

| # | Step | Gate | Status |
|---|---|---|---|
| C1 | `story/CHAPTER-1-SCRIPT.md`: every beat's talk, Tobin's and Hale's topics, the Gravecaller, Maren's end | - | done 5 Dec: story/CHAPTER-1-SCRIPT.md, scenes 1-10 in the Prologue script's format, with Tobin's and Hale's topics, the Gravecaller, Maren's end |
| C2 | Tale 4, Tobin's sermon (*Why the Dead Go to Thornwood*): one page in the game | - | done 5 Dec: Tale 4 in nine pages, in CHAPTER-1-SCRIPT.md Scene 3 (hides: one family refused Hesk's rites) |
| C3 | Look lines: graves, niches, the stone knight, offerings (look, don't take), relief, plaques, panel, shrine, the ash ring | - | done 5 Dec: looks for Thornwood, the Knight's Hall, the Catacombs, the Bell Chamber (CHAPTER-1-SCRIPT.md) |
| C4 | Battle names and telling lines for the ten foes (the shade's cold, the ooze, the Warden) | - | done 5 Dec: battle names in the script; per-foe telling lines are not in the engine (battle.json has one set), so each visible foe's nature is in Rowan's look before its fight |
| C5 | After-chapter lines for Brindlemere's people (Maren, Orwyn, Pella, Mabel, Hollis), the ash-ring crate's new look, journal lines, item stories | - | done 5 Dec: Brindlemere's after-chapter lines, the cellar crate's ash-ring look, journal lines, five item stories |
| C6 | Read as the story tree; the house rules checked (two paragraphs a page, no repeated line, thoughts never instruct, replies once) | **GATE**: words | done 5 Dec: the compiled pack read; 23 Rowan thoughts, none instructs; page limit and repeats pass the compiler; replies once (the default); the story tree at the scratchpad's c1/story-tree-1.html, 115/115 lines on the page |

## D. Balance (layer 6)

| # | Step | Gate | Status |
|---|---|---|---|
| D1 | XP table: Rowan's level and HP at the chapter's start; the fights per wing (encounter rates); level at the Gate Warden and at the Gravecaller; check a level-2 Rowan survives an Ash Shade | - | done 5 Dec: CHAPTER-1-PLAN.md layer 6: simulated with the engine's rules; level 2 in, level 3 by the Catacombs, about 1,900 XP at the Gravecaller; the Gate Warden (AC 16, 28 HP) and the Gravecaller (30 HP, Bell-hammer +5 2d6) tuned into the boss band; eight named foes added to monsters.json (stats unchanged) so random fights show their names |
| D2 | Loot (in the fights' finds, the stash, the robbers' camp), the reward, Mabel's new stock and prices | - | done 5 Dec: loot table (about 79 gold, studded leather in a bone pile, two potions); Mabel's stock unchanged (no chapter stock in the shop data; the Hesk charm dropped) |
| D3 | The balance sheet to the author | **GATE**: balance | done 5 Dec (unsupervised): the balance is in CHAPTER-1-PLAN.md layer 6, under For the author |

## E. Assemble and test (layer 7)

| # | Step | Gate | Status |
|---|---|---|---|
| E1 | Sheet `story/sheets/1.json`, pack `1` in game.json with its `begins`; the quest record moved to pack 1 (or kept in P if the compiler will not take it) | - | done 5 Dec: story/sheets/1.json, pack 1 in game.json (begins left-for-thornwood), data/story/1.json and items.1.json installed; the quest record stays in pack P (its fight is written by pack 1: quests.json fight `pack`); drafts CH1-THORNWOOD, CH1-CATACOMBS, CH1-BELL-CHAMBER (cellars) and CH1-LOOKS; compiler: cellar may be a list, with finds, figures, a shrine; encounters per zone; a quest fight's boss and pack |
| E2 | Triggers, locks, gates, lights (the crypt tint, lighter with the lamp), sounds (two loops, the bell backwards), scenes (the dead lie down), encounters | - | done 5 Dec: nine triggers (thoughts on entering, Hale's lamp, the crypt door opens the quest's `open` step, the Gravecaller's words with the bell rung backwards, the dead laid down and Tobin at the bell); the crypt door and the iron gate shut by their own map `until`/`shut` (export_tmj.py `ways`); the `crypt` overlay; music per map; encounters in six wings; the east gate stays open after the quest (P's cover `after` is chapter-1); bell-back.ogg reversed from our bell |
| E3 | Compile, schema check, the engine's tests and the story tests pass | - | done 5 Dec: compiler tests 228 OK; strict data check good; game suite (--v2): every failure caused today fixed; left are the three that fail at HEAD too (v2.talk, lift.sample.data, lift.wander: the sample game's layouts.gear.target_ink and Orwyn's voice box, not Chapter 1) |
| E4 | A keys-only play-through from Maren's talk to Maren's talk passes | - | done 5 Dec: tests/chapter1-play.mjs (node tests/chapter1-play.mjs . [--shots DIR]) plays from the kept save at the Chapter 1 cover to Maren's last talk by keys, 32 steps, PASSED; Rowan lost four fights on the way (Warden 1, Gravecaller 2, one on the road) and walked back each time; it writes tests/saves-1/C1-boss.json |

## F. Play and close (layers 8-9)

| # | Step | Gate | Status |
|---|---|---|---|
| F1 | Install on the RG40XXV | - | done 7 Dec: today's build (menu fights; Prologue + Chapter 1) installed at /userdata/roms/ports/cinderking/game, the old one kept as game.bak-7dec; saves untouched |
| F2 | The author plays; the play report lists what was never seen; each change goes back through its layer | **GATE**: play | todo |
| F3 | PROVENANCE rows, the chapter's cover and chronicle checked, the end joined to Chapter 2's opening | - | done 5 Dec: PROVENANCE rows for the six map pictures added (the rest were there: stand-ins, frames 71-73, sounds, voices); the ch1 cover and chronicle agree with the script; the end joined: after chapter-1-done the north road says "The north road to Highmarrow: Chapter 2. It is still being written, so for now Chapter 1 ends here." (Prologue sheet; the Prologue play test plays a road's end only once its earlier gates are open); chapter1-play 33 steps PASSED, story.play.P 48 steps PASSED |
| F4 | Commit; push on the author's go | **GATE**: push | todo |

Sound (two 1-minute loops, the reversed bell, Tobin's and Hale's one- or two-word voices) is listed under B1's price list and E2.

## For the author (gates passed unsupervised, to look at when he is back)

| Step | What to look at |
|---|---|
| A12 | maps OK'd ("Ok") |
| B2 | the price list: story/CHAPTER-1-ART.md, To buy (about $2.40); the stand-ins stay until it is approved |
| C1-C5 | story/CHAPTER-1-SCRIPT.md: every word of the chapter, written unsupervised; the sermon (Tale 4) and the Gravecaller's two lines most of all |
| D1-D3 | story/CHAPTER-1-PLAN.md, Layer 6: the two bosses changed from their SRD numbers (Warden AC 16/28 HP; Gravecaller 30 HP, one +5 2d6 attack); the Hesk charm dropped |
| E1-E2 | the tool changes (tools/story/emit_engine.py, sheet.py; tools/maps/export_tmj.py; art/machine/mark_room.py): ours, not the engine. The Prologue's pack changed twice: the east gate stays open after the quest (chapter-1), and its stand-in end ("The road to Thornwood: Chapter 1. It is still being written...", until chapter-2) is gone now that Chapter 1 is listed |
| C6 | the words of Chapter 1 as a whole: story/CHAPTER-1-SCRIPT.md, or the story tree (compile writes story-tree-1.html) |
| E2 | the voices of Tobin and Hale (story/drafts/SPOKEN-1.md): the recogniser heard Tobin's "Ah, Rowan." as "Rowand"; listen |
| E4 | balance, from playing by keys (story/CHAPTER-1-PLAN.md layer 6 assumed Rowan at level 2 / 600 XP; he comes out of the Prologue at level 1 / 266 XP): the Gate Warden 28 -> 22 HP, the Gravecaller 30 -> 26 HP, the Ash Shade's hit 2d6+2 -> 2d6; the Ash Shade and the Grave Ooze taken out of the random encounters (each still in the data); a healing draught added to the collapsed wing's bone pile; the stash and the flooded wing give the game's healing draught (the SRD potion is not drinkable in a fight). Engine odds at level 3, full HP: Warden 85%, Gravecaller 74% |
| E4 | Tobin's cot heals (story/drafts/CH1-LODGE.md), so Rowan goes down rested; the lodge's floor beside the hearth (3,3) marked walkable, as painted, so the shelf and the cot can be reached (the reachability test found both shut in) |
| E4 | the Gravecaller's token, rag and 20 gold are given in the fight's aftermath with Rowan's line, not lying on the floor: the engine places things on entering a map, so a picture that appears during the aftermath would not show until the next visit. Possible engine cards (not sent): things placed again after a script; the `win` trigger after a story battle too (today: after an encounter only; the compiler folds a `won` trigger into the fight) |
| E3 | tests changed (tests/, not the engine): data.reachable opens a map block that has its own `until` and checks the things of every pack; ui.flee.boss and story.boss.intro re-pointed to Chapter 1's bosses (a new kept save, tests/saves-1/C1-boss.json); ui.battle.names waits for chapter 8 as its card says; tools/story/tests updated for pack 1 |
| E4 | the keys run lost to the Gravecaller twice before winning, even at the retuned 26 HP (it went down at about half HP each time): playing it yourself will say whether he wants a rest spot before the Bell Chamber or a lighter hand |
| F3 | the north road's end of Chapter 1, moved 5 Dec to Thornwood's north road (the world map: Highmarrow is north of Thornwood): "North to Highmarrow, past the old trees: Chapter 2. It is still being written, so for now the story stops here." Brindlemere's north gate now: "The farm road up to Larkspur Fields. Wheat and windmills, and nothing I'm needed for." |
| X1 | Extras (5 Dec, the author's ask): sound design, books, side missions; plan and words in story/CHAPTER-1-EXTRAS.md; side-mission lines in CHAPTER-1-SCRIPT.md's last section |
| X1 | Sound: no loops under the music (the author, 5 Dec: no additional sounds, as in the Prologue); three one-offs: gate (crypt key), stone (the Captain's tomb), bell-back (the Bell Chamber); music picks page board/designs/music-ch1/ waits for the author; battle music in docs/BACKLOG.md section 7 |
| X1 | Books 9-10 (*The Thornwood Register*, *Rites of the Night of Ash*) drafted, not built: say "approved" and the shelf is wired (tested). New facts in them: Elin's winter fever, Daveth cut her stone; forty strokes, a wool-bound clapper |
| X1 | Side missions: Hale's Charm (2 healing draughts, 25 XP), Heather for Elin (Tobin's remark after), The Night Watch Badges (15 gold, 40 XP), Mabel's lantern and Hesk charm (+1 AC, 10 gp). Pictures are stand-ins (corn dolly, Thornreach penny, a hand-drawn heather) |
| X1 | Bug fixed: after the chapter Mabel's new line had replaced her store (no buy or sell); her pack-1 talks now carry the store's answers. Trade-off: while the crypt is open her Prologue answers wait behind the new talk |
| X2 | Thornwood again, 64 x 44 (the author, 5 Dec: outdoor maps at Brindlemere's size; roads meet the neighbours' exits): plan (**GATE**), paint at 4K (**$** price first), re-mark spots, re-export, play-through | **GATE** + **$** | done 5 Dec: painted p04 ($0.46, 3 tries), 12 hand edits, element table approved; marked, exported, play-through PASSED 40 steps; new words (8 looks, 3 closed roads) and the wild's foes wait for the author |
