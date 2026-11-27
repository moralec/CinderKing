# The Cinder King: provenance ledger

Every part of the game, who made it, local or cloud, and the evidence. One row per part; add rows as rounds land, never edit the
history column of an old row (append a new row when a part is replaced). **Local** = produced by a model on the Mac Pro's GPUs.
**Cloud** = produced by a cloud model. **Human** = the operator. **Third party** = existing licensed work.

## The claim
"Every line of the game's code was written by a local model on a home server. Cloud models played the senior developers:
they wrote the plans, reviewed the builds and drafted the story outline and cover." (Hybrid approach, decided by the author on
22 Nov 2026 after blind reviews showed local plans far weaker than a frontier model's; local planning to be revisited with a
bigger GPU.) Rows marked *code* must all be Local.

## Production (what ends up in the game)

| Part | Made by | Local / cloud | When | Evidence |
|---|---|---|---|---|
| Base game, rounds 1-3 (town, house, battle, crypt quest) | Qwen3.6-35B-A3B in Pi, from briefs + plans written by Fable; R3 had an Opus review between passes | Local code; cloud plans and review | 20-21 Nov | bench/coding-semi/runs/R3/qwen3635ba3b (start build of every R4 round) |
| World data: 36 zones, 52 people, quests, campaign skeleton (world.json) | Claude (Fable) with the R4 kit | **Cloud** | 21 Nov | commit a6198d4 (task-r4/) |
| Monsters, items, rules (srd/*.json) | SRD 5.1, Wizards of the Coast | Third party (CC-BY-4.0) | — | task-r4/data/srd/ATTRIBUTION.md (credit shown in the game) |
| Engine | Phaser 3 | Third party (MIT) | — | task/lib/ |
| Tiles and current sprites | Kenney Tiny Dungeon | Third party (CC0) | — | task/assets/dungeon.png, docs/designs/sprite-bakeoff/packs/ |
| Sprites for all monsters and items (chosen) | DawnLike v1.81 (DragonDePlatino, DawnBringer) + Kenney Tiny Dungeon; choice by the operator, blind | Third party (CC-BY-4.0 / CC0); Human choice | 22 Nov | docs/designs/sprite-bakeoff/BAKEOFF.md (17/20 free packs) |
| Sprite matching (which frame for which monster/item) | gemma-4-12B with vision, on the T4 | Local | 22 Nov (pass 1: 13/20 recognisable vs the author's blind picks) | bench/coding-semi/sprite_match.py → docs/designs/sprite-bakeoff/sprites.json |
| Sprite matching pass 2 (fixes the local picks) | Claude vision sub-agent, author's request ("get the sprites out of the way") | **Cloud** (selection among third-party frames) | 22 Nov | docs/designs/sprite-bakeoff/sprites.json entries with rule claude-vision |
| Plan A, one session (18 steps) | Qwen3.6-35B-A3B in Pi + game archetype | Local ($0 cloud) | 22 Nov 11:54-12:37 | plans/r4a-local/, runs/R4L/planner.json |
| Plan B, staged (26 steps + 9 harness gates) | Qwen3.6-35B-A3B in Pi, stage by stage + archetype; gates inserted by the harness | Local ($0 cloud) | 22 Nov 12:37- | plans/r4a-staged/, runs/R4T/planner.json |
| Game code, round 4: the world (36 zones, monsters, items, people, quests, shop, save, menus) | Qwen3.6-35B-A3B in Pi, from a 34-step plan written by Fable | **Code local**, plan cloud | 21 Nov | LocalAI runs/R4C (run 1): 34/34 steps, checker 24/25, visual 5 |
| Game code, feedback round 1 (dialogue paging, battle layout, shop rows) | Qwen3.6-35B-A3B, from 5 fix steps written by Fable ($3.63) | **Code local**, plan cloud | 22 Nov 00:11 | LocalAI runs/R4F: checker 25/25, visual 7; tag v0.4 |
| Game code, feedback round 2 (story text, 170 sprites, biome looks, battle/HUD text, quest page, title screen, credits, Platino in the pond) | Qwen3.6-35B-A3B, from 16 steps written by Fable | **Code local**, plan and story text cloud | 22 Nov 19:46-20:41 | LocalAI runs/R4F2: 16/16 steps (1 needed a 2nd try), checker 25/25, visual 7; tag v0.5 |
| Game code, feedback round 3 (dark foe stage, frog sprite, house floor, clumped zone generation, biome lines, defeat outcomes x3, status bar without drawn buttons) | Qwen3.6-35B-A3B, from 13 steps written by Fable; defeat and bar requested by the author | **Code local**, plan cloud | 22 Nov 22:01-22:26 | LocalAI runs/R4F3: 13/13 first try, checker 25/25, visual 7; tag v0.6 |
| Game code, round 4a (systems: one input router, Items page with drink / wear / take off, battle layout A with Attack / Item / Run, a turn each, Run can fail, a drink costs the turn, inn rest for a fee, fixed hero, boss balance by data, gold from fights, chapter 1 pays once) | Qwen3.6-35B-A3B, from 20 steps written by Fable against the game's own test suite; items from the author's play notes, the senior review and a fresh-eyes critic | **Code local**, plan cloud | 23 Nov 10:40-13:18 | LocalAI runs/R4F4: 20/20 (19 first try), suite gate green, visual 7; tag v0.7 |
| Test suite edits for the author's decisions (waking at home counts as the settlement, traders inside their buildings, the balance simulation checks the fight's end after a drink) | Opus, accepted by the author | Cloud | 23 Nov | tests/data.mjs, ui.mjs, balance.mjs |
| Local planning attempt (two local plans) | Qwen3.6-35B-A3B | Local | 22 Nov | not built: blind review predicted 1-8/25; local planning paused until a bigger GPU |
| Story direction (outline, structure) | Claude research agent, approved by the operator ("story is solid") | **Cloud** (direction, like feedback) | 22 Nov | story/STORY-RESEARCH.md |
| In-game story text (dialogue, quest lines, world.json changes) | written by Claude (Fable) in the round-2 plan, applied by Qwen3.6-35B as data steps; story kept inside the existing quest shapes (the full outline's new steps are parked: the R4 checker pins quest shapes) | **Cloud** text (hybrid), local edits | 22 Nov | LocalAI plans/r4-fix2/assets/world/, runs/R4F2 |
| Fix rounds from the operator's feedback | (planned: feedback by the operator, fix plans and code by Qwen3.6-35B) | Human + Local | — | runs/R4LF<n>/feedback.md, planner.json |
| Box cover art | Gemini 3.1 Flash Image via OpenRouter ($0.07) | **Cloud** | 22 Nov | story/art/ (credit it, or replace with a local image model later) |
| Chapter covers (prologue + 8) | Gemini 3.1 Flash Image via OpenRouter, box cover as style reference ($0.83) | **Cloud** | 24 Nov | art/library/covers/ (full size + 256x192/32-colour game copies; prompts in localAI docs/designs/menus/cover-art/cost.jsonl); approved by the author 25 Nov |
| Rowan bright blonde + blue steel, no helmet (outfit sheet of CK-61) | Claude, recolour of the existing sheet | Cloud | 24 Nov | plans/ck61-outfits/assets/outfits.png (before: localAI docs/designs/outfits/blonde/outfits-before-blonde.png) |
| Cotswold tile recolour + reeds, duck, lily, dry-stone tiles (map mocks) | Claude | Cloud | 24 Nov | design stage: localAI docs/designs/map-redesign/town-cotswold.png (cotswold.py) |
| Cotswold kit: thatched cottages, bell tower, oaks (Brindlemere v3 mock) | Claude, generated from code | Cloud | 24 Nov | design stage: localAI docs/designs/map-redesign/cotswold_kit.py -> kit/ |
| Brindlemere top-down map (generated from the prologue cover + a layout plan) | Gemini 3.1 Flash Image via OpenRouter ($0.56, 3 takes + 5 edits) | **Cloud** | 24 Nov | design stage: localAI docs/designs/map-redesign/topdown/ (gen_topdown.py, cost.jsonl, degrid.py) |
| Rowan and Orwyn walking sheets (painted style, 4 directions x 3 frames; design test) | Gemini 3.1 Flash Image via OpenRouter ($0.14) | **Cloud** | 24 Nov | design stage: localAI docs/designs/sprites/ (gen_sheet.py, cut2.py, cost.jsonl) |
| Pilot: Thornwood, crypt floor 1, Rowan's house (2 takes) painted; Maren, Fenn, Hollis walking sheets | Gemini 3.1 Flash Image via OpenRouter ($0.48) | **Cloud** | 24 Nov | design stage: localAI docs/designs/map-redesign/pilot/, docs/designs/sprites/ |
| Brindlemere final painting (edits v9-v12: Rowan's lane, exits, village life, south path) + Pella's sheet | Gemini 3.1 Flash Image via OpenRouter ($0.28) | **Cloud** | 25 Nov | localAI plans/ck89-brindlemere-painted/assets/ |
| Brindlemere without animals (edit v13) + duck, sheep, hen sheets (CK-90 mock) | Gemini 3.1 Flash Image via OpenRouter ($0.42) | **Cloud** | 25 Nov | design stage: localAI docs/designs/sprites/animals/, map-redesign/animals/ |
| Workshop agents (opencode, DeepSeek V4.1 Flash): Mabel Fenn's sheet ($0.28) and three interiors ($0.89), image calls Gemini 3.1 Flash Image | **Cloud** | 25 Nov | ~/Work/cinder-workshop/tasks/ (design stage) |
| Retro Diffusion API test: map corner, cottage, oak, tileset, Rowan walk | Retro Diffusion (author's account), $0.36 | **Cloud** | 25 Nov | design stage: localAI docs/designs/map-redesign/rd/ (licence of outputs to be read before use) |
| Rowan's house from props: furniture sheet, upright bed, empty room shell; people sheets for CK88 (rowan, orwyn, elder-maren, cut from the pilot sheets) | Gemini 3.1 Flash Image via OpenRouter ($0.42) + Claude (cutting) | **Cloud** | 25 Nov | localAI plans/ck88-painted-engine/assets/people/, docs/designs/map-redesign/pilot/ |
| Back-cover text | Claude (the coordinator session) | **Cloud** | 22 Nov | story/BACK-COVER.md |
| Rowan's outfits (8 frames: no armour, leather, chain shirt, half plate, each with or without a shield) and thin 1 px borders on the characters and objects of the map sheet (assets/outfits.png, assets/dungeon.png) | Claude (the coordinator session), by script from Kenney Tiny Dungeon frames 88 and 97 (recolour, a drawn shield, outline thinning); looks and borders chosen by the author | **Cloud** (art edit of third-party CC0 frames; the author accepted it under the hybrid approach) | 24 Nov | docs/designs/outfits/, LocalAI bench/coding-semi/plans/sp12-outfits/assets/ (copied in by sprint SP12; the code that uses them is local) |
| The intro (meta.story, six sentences: "The old folk always warned that this day would come. ...") and the pond fix (the stand-in River Trout removed) | Text by Claude (the game agent) with the author's lines and approval (24 Nov); written into the game by Qwen3.6-35B in card runs CK66 and CK67 | **Cloud** text, Local code | 24 Nov | data/world.json meta.story; js/data.js ITEMS |

## Tools (not in the game)

| Part | Made by | Local / cloud | Evidence |
|---|---|---|---|
| Game archetype (skeleton, testkit, planning guide) | Fable | Cloud | archetypes/game-phaser/ |
| Harness gates (rounds 1-3 replay, drawing, zone looks) | Opus agent | Cloud | archetypes/game-phaser/testkit/gate.mjs |
| Planners, feeder, feedback tool, coverage script | Claude sessions and agents | Cloud | bench/coding-semi/plan_local.py, plan_staged.py, feed_chunks.py, feedback_local.py, plan_coverage.py |
| Checker (25 checks) | Fable (R4 kit) | Cloud | bench/coding-semi/check_game.mjs |
| The game's own test suite (story, balance simulation, ui keys-only, data, engine, credits; 120 tests) | Fable, from the review and the author's feedback | Cloud | tests/ (replaces the R4 checker as the measure of content, author's decision 22 Nov) |
| Visual grade | Claude Opus, blind, screenshots only | Cloud (measurement) | bench/coding-semi/judge_visual.py |

## Open items before the claim
- world.json (zones, people, campaign skeleton) was written by Fable: replace or rewrite its text locally in the story round, or
  state it in the claim as given data like the SRD.
- Rounds 1-3 code is local but its plans and reviews were cloud: **decided (author, 22 Nov): keep it as the starting kit and say so; no redo from scratch.**
- Cover and back-cover text are cloud: credit, or redo locally.
| Art library pieces (Brindlemere buildings, trees, props, tilesets; people walk sheets; Rowan outfits) | Retro Diffusion v2 (author's account), ~$3.3 so far | **Cloud** | 25 Nov | art/library/ (index.json: prompt, seed, cost per piece) |
| Quest journal pages (127 first-person notes, data/journal.json via card CK-80) | Claude (a session agent), from the quests in data/world.json | **Cloud** | 25 Nov | sprints/cards/ck80-quest-journal/assets/journal.json |
| Aldermoor continent painting (map page drafts; take 1 + 8 label fixes) | Gemini 3.1 Flash Image via OpenRouter (~$1.00) | **Cloud** | 25 Nov | board/designs/map-page/, art/library/covers/aldermoor-continent-v3.png |
| Area paintings, all 36 (inspiration for the map machine) | Gemini 3.1 Flash Image via OpenRouter ($2.26 for 33; world-map cell + chapter cover as references) | **Cloud** | 25 Nov | board/designs/maps/areas/ (prompts in scratch cost.jsonl, copied to board/designs/maps/areas/cost.jsonl) |
| Highmarrow set (11 pieces: towers, walls, gatehouse, keep, library tower, basilica, houses) | Gemini 3.1 Flash Image via OpenRouter, repainted from crops of the Carcassonne painting ($0.75); pixel art by our script (box reduce, shared 40-colour palette, outline) | **Cloud** + script | 25 Nov | art/machine/out/highmarrow/set/ |
| Highmarrow houses (4 pieces: two terraces of three, two pairs, front-facing) | Retro Diffusion rd_plus__topdown_asset ($0.24), shrunk x2 by our script (box reduce, own palette) | **Cloud** + script | 25 Nov | art/machine/out/highmarrow/set/rd/, set/pixel/rd-*.png |
| Highmarrow houses v2 (4 pieces) | Gemini 3.1 Flash Image via OpenRouter, from two references: the Retro Diffusion house + the set's painted wall ($0.27); pixel art by our script with the set palette | **Cloud** + script | 26 Nov | art/machine/out/highmarrow/set/painted/house-*.png, set/pixel/gm-*.png |
| art/machine/out/highmarrow/r15/pieces (8 Highmarrow houses, 26 Nov) | Retro Diffusion (rd_plus__topdown_asset, seed 11) for each house's shape, repainted by Gemini 3.1 Flash Image via OpenRouter with the set wall (art/machine/regions/refs/highmarrow-wall.png) as the style reference (art/machine/restyle.py), pixelated in the wall's palette; prompts in r15/cost.jsonl and pieces/chosen.json |
| art/machine/out/highmarrow/sheets/s1 (38 yard and market pieces, 26 Nov) | one Gemini 3.1 Flash Image picture via OpenRouter (16:9, 2K) with the set wall and a restyled house as style references (art/machine/sheet.py; prompt in sheets/s1/cost.jsonl), cut apart and pixelated by script in the wall palette plus the sheet's colours |
| art/characters/rowan/s1, s2 (Rowan pose sheets, 26 Nov) | Gemini 3.1 Flash Image via OpenRouter (16:9, 2K), refs: Rowan's current walk sheet (Retro Diffusion, art library) and a restyled Highmarrow house; cut, scaled and palettised by art/characters/charsheet.py; prompts in each folder's cost.jsonl ($0.10 each) |
| art/characters/rowan/o1, outfits/*, looks/ (Rowan v2's 8 looks, 26 Nov) | Gemini 3.1 Flash Image via OpenRouter (one design sheet + 10 walk sheets, about $1.10), refs: Rowan v2 frames and a Highmarrow house; cut, reduced (palette first, most common colour per block) and outlined by art/characters/charsheet.py |
| art/characters/portraits/final (dialogue portraits of Orwyn, Elder Maren, Mabel Fenn, Pella: calm, happy, worried; 26 Nov) | Retro Diffusion v2 (rd_plus__default, 64x64, text prompts in art/characters/portraits/gen.sh, seed 11, Mabel seed 12, magenta background cut by art/library/tools/rdgen.py cutbg), background re-cut from the uncut originals by art/characters/portraits/recut.py (corners that are background only, fuzz 6%, no trim); three rounds rd, rd2, rd3 kept for the record (42 pieces, $2.52); RD paid model, author's account |
| data/world.json moonpetal-draught item text (26 Nov) | Claude, for card CK-148 (Prologue Scene 3: Orwyn gives Rowan the draught); in-world, plain |
| art/library/animals/cotswold-*.png, art/library/props/cotswold-*.png (the Cotswold set: 8 animals, 7 props; 27 Nov) | Retro Diffusion v2 (rd_plus__topdown_asset, 64x64, cutbg), text prompts in art/machine/out/cotswold-set; shrunk by whole factors, magenta fringe cleaned; $1.20 | Retro Diffusion output (paid plan) |
| art/machine/vectors/*.svg + *.json (Brindlemere's twelve buildings: layouts and prompts; 27 Nov) | Claude (hand-drawn vectors at game scale, prompts written for each) | project work |
| art/machine/out/vectors-test/*.png (the twelve buildings painted; 27 Nov) | Gemini 3.1 Flash Image via OpenRouter (restyle of each vector with a cut of the Prologue cover as style reference), pixelated; about $0.07 each | cloud-generated; credited in CREDITS.md |
| game-v2/assets/people/rowan-0..7.png (Rowan v2's eight outfit sheets for the engine v2 data tree; 27 Nov) | copied unchanged from art/characters/rowan/game-sheets/ (Rowan v2 looks: Gemini 3.1 Flash Image via OpenRouter, cut by art/characters/charsheet.py; rows above) | **Cloud** (copy) |
| game-v2/assets/people/orwyn.png, elder-maren.png, pella-thrushcombe.png, mabel-fenn.png (people sheets, 48x48 frames; 27 Nov) | copied unchanged from the current build (localAI bench/coding-semi/runs/CK148C/qwen3635ba3b/work/assets/people/; Retro Diffusion four-direction sheets re-cut by art/library/tools/cut48.py, card CK-13) | **Cloud** (copy) |
| game-v2/assets/portraits/{orwyn,elder-maren,pella-thrushcombe,mabel-fenn}-{calm,happy,worried}.png (64x64; 27 Nov) | copied unchanged from art/characters/portraits/final/ (Retro Diffusion v2, row above) | **Cloud** (copy) |
| game-v2/assets/portraits/rowan-{calm,happy,worried}.png (64x64; 27 Nov) | copied unchanged from art/characters/rowan/portraits/final/ (same files as the engine v2 card fixtures) | **Cloud** (copy) |
| game-v2/assets/ui/heart.png, star.png, pin.png, coin.png (the HUD icons, 7x7; 27 Nov) | copied unchanged from the fixture of card v2-walk-b (sprints/cards/v2-walk-b/assets/game/assets/ui/), drawn for the approved HUD of CK-161B (board/designs/screen-320/) | **Cloud** (copy) |
| game-v2/assets/covers/prologue.png, ch1.png (256x192 game copies; 27 Nov) | copied unchanged from art/library/covers/prologue-game.png, ch1-game.png (chapter covers row above) | **Cloud** (copy) |
| game-v2/data/*.json (engine v2 data tree: game, cast, items, shops, texts, layouts, audio, overlays, covers, backdrops, battle, defeat, srd/; 27 Nov) | Claude (a session agent), by script: layouts/overlays/texts from card v2-m4-a's fixture, backdrops/battle/defeat/covers/shop stock from the current build's data, srd/ copied from game/data/srd (SRD 5.1, CC-BY-4.0), chronicles from story/CHAPTERS.md; new words: "Brass Key" desc (from the card fixtures), shop "bought" line | **Cloud** (data) |
| game-v2/assets/ui/{key,shield,potion,bottle,note}.png | DawnLike (DragonDePlatino, CC-BY 4.0): Key, Shield, Potion and Scroll sheets, one 16x16 cell each, cut unchanged | 2026-11-27 |
