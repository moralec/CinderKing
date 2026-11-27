# Engine emit of chapter P

- Sheet: `story/sheets/P.json` (sheet 2); script: `story/PROLOGUE-SCRIPT.md`
- Old build (for kept text, quest names and step kinds, the box measure): `/home/moralec/Work/localAI/bench/coding-semi/runs/CK96A/qwen3635ba3b/work`
- Vocabulary: APPENDIX-A A9 (vocab.json not written yet)
- Map exports: brass-kettle: game-v2/data/maps/brass-kettle.tmj; brindlemere: game-v2/data/maps/brindlemere.tmj; fenn-store: game-v2/data/maps/fenn-store.tmj; kettle-cellar: game-v2/data/maps/kettle-cellar.tmj; rowan-house: game-v2/data/maps/rowan-house.tmj
- Outputs: `P.json` (the pack, A4), `items.P.json` (the chapter's new items, A5), `game-v2/data/books.json` (the books, 3)

**Result: emitted.** flags 4, start 2, places 5, talks 4, things 8, scenes 2, triggers 2, quests 3, journal 11, gates 4, locks 1, doors 1, lights 2, encounters 1, texts 3; books 3, chapters 9; 192 player strings, every one a quote (of the script or story/BOOKS.md, ~/Work/localAI/bench/coding-semi/runs/CK148C/qwen3635ba3b/work/data/world.json, ~/Work/localAI/bench/coding-semi/runs/CK148C/qwen3635ba3b/work/data/journal.json), kept or declared new.

## Errors

(none)

## What each scene became

- **Scene 0**: gates: east until chapter-1, north until chapter-2, south until chapter-2, west until chapter-2; the pack's start script: [{"quest": "lost-things", "to": "on"}, {"cover": "prologue"}]
- **Scene 1**: orwyn's talk at stage:lost-things:0 (advance)
- **Scene 2**: the object oak-shield at brindlemere#reeds (advance, note, count line); the object moonpetal-bottle at brindlemere#north-grass (advance, note, count line); the object brass-key-nest at brindlemere#magpie-nest (advance, note, count line)
- **Scene 3**: orwyn's talk at stage:lost-things:4 (done)
- **Scene 4**: the chest (empty line first; opens with has:brass-key: take the key, give the gear and the note, set chest-opened; the locked line while not:has:brass-key) at rowan-house#chest; the wear trigger p4-fits with the hint "It fits. Almost."; encounters: brindlemere zone wheat, when armed, rate 0.11, foes ['rat'] (stand-in); the journal line when chest-opened
- **Scene 5**: the hearth (Eat: a line and heal full / Not now) on the storm night at rowan-house#hearth; the bookshelf: Which book? a choice of three books, each opening its book in the reader (data/books.json) at rowan-house#bookshelf; the bed: Go to sleep? Yes runs p6-night / Not yet, on the storm night at rowan-house#bed; the trigger p5-storm (enter brindlemere from rowan-house) runs scenes.p5-storm; the pages of scenes.p5-storm (Orwyn at the gate); the journal line when storm-night; the lock on rowan-house#door while ['storm-night', 'not:morning']
- **Scene 6**: scenes.p6-night (fade, rain, the bell three times, Rowan sitting up, three lines, morning) sets morning
- **Scene 7**: elder-maren's talk at stage:the-restless-crypt:0 (advance); pella-thrushcombe's talk at stage:cellar-rats:0 (advance); the object ham-thief at kettle-cellar#rat: A starts the fight with giant-rat (the Ham Thief); winning advances cellar-rats; pella-thrushcombe's talk at stage:cellar-rats:2 (done); the pages of scenes.p6-night (the morning line, by the bed); the cover "ch1" at the end of the hand-over talk; the-restless-crypt turned on in scenes.p6-night; elder-maren hands it over at stage 0; the journal line when morning; the journal line when stage:the-restless-crypt:1

## Assumed (staging until sheet 3; check each)

- the pack title "A Small Place" (story/titles.json; the sheet has no title)
- start: lost-things on at stage 0, then the cover "prologue" (Scene 0: the only mission is Orwyn's; the cover)
- places: Orwyn at brindlemere#pond-bench, off the map on the storm night; Maren at brindlemere#maren-door; Pella at brass-kettle#bar and Mabel at fenn-store#counter (behind the bar and the counter), all facing down
- finds: the shield at brindlemere#reeds, the draught at brindlemere#north-grass, the key at brindlemere#magpie-nest (spots of tools/maps/places/brindlemere.json); ids oak-shield, moonpetal-bottle, brass-key-nest (A7); sprites ui:shield, ui:bottle, ui:key
- gates: the east road leads to thornwood#west (no such map yet) and its drawn gate is the block east-gate; the other roads have no `to` (closed until chapter-2)
- the storm night is [storm-night, not:morning]: used for the hearth, the bed, the house door's lock and the lights
- p5-storm and p6-night: the command lists of DESIGN 4.3 (Orwyn at brindlemere#rowan-gate facing up; Rowan walks up and travels to rowan-house#door; the bell three times with waits of 1800 ms; Rowan sits up at rowan-house#bed; the morning at rowan-house#bedside); the quest the-restless-crypt is turned on in the night (APPENDIX-C C2)
- the wear trigger p4-fits fires on the rapier, leather-armor or shield, once
- encounters: the wheat zone (the places file's fields) of brindlemere, rate from the sheet's "about one in 8-10 steps" (1/9), foes ["rat"] as a stand-in: the Prologue's foe list is not decided
- Maren's hand-over ends with the cover "ch1" (the sheet's cover event, when Rowan takes Maren's mission)
- the bookshelf's three books open the books of the sheet (data/books.json; ids book-aldermoor, book-wardens-greenway, book-hearth) by their titles: {"open": "book", "with": {"text": <id>}}
- the books are in the reader's shape (D30, pages/reader.js) in the pack's `texts` ({id: {title, blurb, chapters: [{title, pages: [text]}]}}, the sheet's note as the blurb, each chapter one page) and in data/books.json ({"books": 1, "ask", "back", "mark", "list": [{id, title, blurb, chapters}]}): the reader reads the pack's; the file keeps them game-wide for later chapters
- items: fathers-note kind note, icon ui:note; moonpetal-draught kind potion, icon ui:bottle
- cellar-rats (Rats in the Kettle): side, chapter P, turned on in p6-night after the crypt; its defeat step is the object ham-thief at kettle-cellar#rat (sprite foes:giant-rat, shown at stage 1); the last talk gives the old reward's gold too
- lost-things: 25 xp on Orwyn's last talk (the old build's reward; the script: "25 XP as today")
- a person's entries: quest-step talks first (later stage first), then talks with a condition (later scene first), then lines with a condition, then a talk with no condition, then plain lines

## Gaps

- quests.lost-things.steps.2.name: an old-build field with no place in the pack (the engine's journal shows notes, not step logs): not written
- quests.lost-things.steps.2.log: an old-build field with no place in the pack (the engine's journal shows notes, not step logs): not written
- Scene 7, event set-dressing: the morning's look (puddles, a fallen branch, two rods by the bench) is art: a second picture of Brindlemere or sprites shown when: morning (APPENDIX-C, Scene 7)
- items.moonpetal-draught.use_note: "Orwyn's moonpetal draught. He says I'll need it more than he will." has no field in A5's item shape: not written
- deferred by the sheet (Scene 0) to CK-144 (the cover, data/covers.json: not this emitter's file): "Every road begins at home."
- deferred by the sheet (Scene 0) to CK-144 (the chronicle's line 3 (story/CHAPTERS.md), data/covers.json; not yet in the build): "Two winters ago the Wardens of the Greenway called your father to the Hollowhorn Hills."
- deferred by the sheet (Scene 0) to CK-68: "Sit, sit. You've the look of a boy who's been told this one wrong. Everybody tells it wrong. I tell it right."
- deferred by the sheet (Scene 0) to CK-68: "Sit and listen?"
- deferred by the sheet (Scene 0) to CK-68: "Is it true? Of course it's true. The dragon part, anyway. The rest I might have improved."
- deferred by the sheet (Scene 0) to CK-68: "Orwyn's been hollering for you, lad. Go on."
- deferred by the sheet (Scene 1) to CK-68: "Orwyn's things? Wind like that, lad, everything ends up where it shouldn't. Look where nobody looks."
- deferred by the sheet (Scene 7) to CK-68: "Bells don't ring themselves, lad. Not that one."
- the chest's give has no `line`, so the engine's standard received line (data/texts.json) follows the chest's pages; the script gives no received line here
- after Maren's hand-over, Maren falls back to her Scene 3 line (done:lost-things): the script gives her no later words
- Rats in the Kettle (Scene 7, "kept as today") is the old game's quest cellar-rats, its words quoted from the old build's data (CK148C data/world.json and journal.json, the sheet's quotable sources): on in the night with the crypt (since commit 6692705 the journal lists a quest only from its first advance, so its stage-0 page "Pella at the Brass Kettle looks worried about something." is never shown); Pella hands it over at stage 0; the Ham Thief (giant-rat) waits in the cellar; Pella pays the old reward (50 XP, 10 gp, a healing draught; potion-of-healing is the healing draught here). Her last page is cut to "Bless you.": "Supper is on the house" must go (author, 24 Nov)
- the four Prologue rooms are the painted rooms the author approved on 27 Nov (board/designs/painted-rooms/; the Kettle's cellar is art/machine/out/kettle-cellar/p01, no longer a placeholder); the Ham Thief's picture is the old build's giant-rat portrait shrunk to 16 px (assets/foes/giant-rat.png)
- The Restless Crypt is on (stage 0) from the night, so the journal's quest list shows it before Maren hands it over, with no text (APPENDIX-C C2 turns it on in the night)
- no morning light: the overlays of A8 have none (the script's "morning light" is an art question, like the set dressing)
- the find spots are Claude's placement (tools/maps/places/brindlemere.json): magpie-nest moved west (5,22, by the trees, as the script and Mabel say); reeds (29,29, the pond's east bank) is still to check against "south-east, by the water"
- the Brass Kettle's cellar stairs (brass-kettle#stairs and #stairs-east, entered only with up) lead to kettle-cellar#door, and its stairs back to brass-kettle#stairs (arriving below them)
- Pella and Mabel stand behind the bar and the counter (brass-kettle#bar, fenn-store#counter): Rowan talks to them across it (A facing a counter cell, APPENDIX-A A2 amendment of 27 Nov)
- rowan-house#bookshelf is the painted bookshelf (4..5, 2); its three books are not singled out among the spines
- the books' chapters are whole texts (data/books.json): the reader splits each into boxes; the box measure is not run on them
- the east gate's open and shut pictures, and the map thornwood, do not exist yet

## Warnings

- scenes[1].people.orwyn.talks[0].replies[2]: the reply "Hollis told me about the dragon" is 31 letters, the box holds 29 (let through: the approved script's label (31 letters) and CK-148's data; it runs past the box edge once hollis-tale is set (CK-68): the author to shorten or keep)
- people.pella-thrushcombe.talk[3](no when).replies[2](Seen anything of Orwyn's?).pages[0]: fits only without the face (the game drops it): "A little bottle? There was something glinting in the grass across the road this morning. North side."
- gates[0].to: thornwood#west: the map thornwood is not exported yet (not checked)

## New text (for the author)

- scenes[2].quests.lost-things.steps.2.name: "Orwyn's moonpetal draught"
- scenes[2].quests.lost-things.steps.2.log: "Find the moonpetal draught, north of the road."
- scenes[2].quests.lost-things.steps.2.journal: "I found the draught."
- scenes[2].quests.lost-things.steps.3.journal: "I found the key."
- scenes[3].items.moonpetal-draught.desc: "A little bottle of Orwyn's moonpetal draught."
- scenes[3].items.moonpetal-draught.use_note: "Orwyn's moonpetal draught. He says I'll need it more than he will."
- scenes[4].items.fathers-note.name: "Father's Note"
- scenes[4].items.fathers-note.desc: "A folded note in my father's hand."
- doors.*.line: "Nobody home."

## Kept from the old build

- scenes[0].people.mabel-fenn.lines[0].lines[1]: "My sister Greta hunts in Pinewatch. Tell her to write."
- scenes[0].people.mabel-fenn.lines[0].lines[2]: "I sell Pella at the Kettle more lamp oil than the rest of the village."
- scenes[7].quests.cellar-rats.steps.0.pages[0]: "Something the size of a dog is in my cellar. It ate a ham. A whole ham!"
- scenes[7].journal.cellar-rats.0: "Pella at the Brass Kettle looks worried about something."
- scenes[7].journal.cellar-rats.1: "Something the size of a dog lives in the cellar of the Brass Kettle. It ate a whole ham. Pella says the stairs are inside the inn."
- scenes[7].journal.cellar-rats.2: "The Ham Thief is dead: a giant rat. Pella will want to know her cellar is safe."
- scenes[7].journal.cellar-rats.3: "Pella's cellar is safe. The rat had nested in a crate that is not hers, stamped with a ring of ash."
- quests.lost-things.name: "Lost Things"
- quests.the-restless-crypt.name: "The Restless Crypt"
- quests.cellar-rats.name: "Rats in the Kettle"
- quests.cellar-rats.steps.1.as: "the Ham Thief"
