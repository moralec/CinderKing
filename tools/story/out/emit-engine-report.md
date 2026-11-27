# Engine emit of chapter P

- Sheet: `story/sheets/P.json` (sheet 2); script: `story/PROLOGUE-SCRIPT.md`
- Old build (for kept text, quest names and step kinds, the box measure): `~/Work/localAI/bench/coding-semi/runs/CK96A/qwen3635ba3b/work`
- Vocabulary: APPENDIX-A A9 (vocab.json not written yet)
- Map exports: brindlemere: sprints/cards/v2-walk-b/assets/game/data/maps/brindlemere.tmj; rowan-house: sprints/cards/v2-walk-b/assets/game/data/maps/rowan-house.tmj
- Outputs: `P.json` (the pack, A4), `items.P.json` (the chapter's new items, A5)

**Result: emitted.** flags 4, start 2, places 5, talks 4, things 7, scenes 2, triggers 2, quests 2, journal 7, gates 4, locks 1, doors 1, lights 2, encounters 1, texts 0; 127 player strings, every one a quote, kept or declared new.

## Errors

(none)

## What each scene became

- **Scene 0**: gates: east until chapter-1, north until chapter-2, south until chapter-2, west until chapter-2; the pack's start script: [{"quest": "lost-things", "to": "on"}, {"cover": "prologue"}]
- **Scene 1**: orwyn's talk at stage:lost-things:0 (advance)
- **Scene 2**: the object oak-shield at brindlemere#reeds (advance, note, count line); the object moonpetal-bottle at brindlemere#north-grass (advance, note, count line); the object brass-key-nest at brindlemere#magpie-nest (advance, note, count line)
- **Scene 3**: orwyn's talk at stage:lost-things:4 (done)
- **Scene 4**: the chest (empty line first; opens with has:brass-key: take the key, give the gear and the note, set chest-opened) at rowan-house#chest; the wear trigger p4-fits with the hint "It fits. Almost."; encounters: brindlemere zone wheat, when armed, rate 0.11, foes ['rat'] (stand-in); the journal line when chest-opened
- **Scene 5**: the hearth (Eat: a line and heal full / Not now) on the storm night at rowan-house#hearth; the bookshelf: a choice of three books, each opening a book text at rowan-house#bookshelf; the bed: Go to sleep? Yes runs p6-night / Not yet, on the storm night at rowan-house#bed; the trigger p5-storm (enter brindlemere from rowan-house) runs scenes.p5-storm; the pages of scenes.p5-storm (Orwyn at the gate); the journal line when storm-night; the lock on rowan-house#door while ['storm-night', 'not:morning']
- **Scene 6**: scenes.p6-night (fade, rain, the bell three times, Rowan sitting up, three lines, morning) sets morning
- **Scene 7**: elder-maren's talk at stage:the-restless-crypt:0 (advance); the pages of scenes.p6-night (the morning line, by the bed); the cover "ch1" at the end of the hand-over talk; the-restless-crypt turned on in scenes.p6-night; elder-maren hands it over at stage 0; the journal line when morning; the journal line when stage:the-restless-crypt:1

## Assumed (staging until sheet 3; check each)

- the pack title "A Small Place" (story/titles.json; the sheet has no title)
- start: lost-things on at stage 0, then the cover "prologue" (Scene 0: the only mission is Orwyn's; the cover)
- places: Orwyn at brindlemere#pond-bench, off the map on the storm night; Maren at brindlemere#maren-door; Pella at brass-kettle#bar and Mabel at fenn-store#counter (those two rooms are not exported yet), all facing down
- finds: the shield at brindlemere#reeds, the draught at brindlemere#north-grass, the key at brindlemere#magpie-nest (spots of tools/maps/places/brindlemere.json); ids oak-shield, moonpetal-bottle, brass-key-nest (A7); sprites ui:shield, ui:bottle, ui:key
- gates: the east road leads to thornwood#west (no such map yet) and its drawn gate is the block east-gate; the other roads have no `to` (closed until chapter-2)
- the storm night is [storm-night, not:morning]: used for the hearth, the bed, the house door's lock and the lights
- p5-storm and p6-night: the command lists of DESIGN 4.3 (Orwyn at brindlemere#rowan-gate facing up; Rowan walks up and travels to rowan-house#door; the bell three times with waits of 1800 ms; Rowan sits up at rowan-house#bed; the morning at rowan-house#bedside); the quest the-restless-crypt is turned on in the night (APPENDIX-C C2)
- the wear trigger p4-fits fires on the rapier, leather-armor or shield, once
- encounters: the wheat zone (the places file's fields) of brindlemere, rate from the sheet's "about one in 8-10 steps" (1/9), foes ["rat"] as a stand-in: the Prologue's foe list is not decided
- Maren's hand-over ends with the cover "ch1" (the sheet's cover event, when Rowan takes Maren's mission)
- the bookshelf's three books open texts book-aldermoor, book-wardens-greenway, book-hearth (their chapters are CK-151)
- items: fathers-note kind note, icon ui:note; moonpetal-draught kind potion, icon ui:bottle
- lost-things: 25 xp on Orwyn's last talk (the old build's reward; the script: "25 XP as today")
- a person's entries: quest-step talks first (later stage first), then talks with a condition (later scene first), then lines with a condition, then a talk with no condition, then plain lines

## Gaps

- quests.lost-things.steps.2.name: an old-build field with no place in the pack (the engine's journal shows notes, not step logs): not written
- quests.lost-things.steps.2.log: an old-build field with no place in the pack (the engine's journal shows notes, not step logs): not written
- scenes[5].things.bookshelf.at: "rowan's house: the bookshelf" -> rowan-house#bookshelf, a spot the map export does not have yet (add it to tools/maps/places/rowan-house.json)
- Scene 7, event set-dressing: the morning's look (puddles, a fallen branch, two rods by the bench) is art: a second picture of Brindlemere or sprites shown when: morning (APPENDIX-C, Scene 7)
- places: pella-thrushcombe stands at brass-kettle#bar, a room the map machine has not exported yet
- places: mabel-fenn stands at fenn-store#counter, a room the map machine has not exported yet
- items.moonpetal-draught.use_note: "Orwyn's moonpetal draught. He says I'll need it more than he will." has no field in A5's item shape: not written
- deferred by the sheet (Scene 0) to CK-144 (the cover, data/covers.json: not this emitter's file): "Every road begins at home."
- deferred by the sheet (Scene 0) to CK-144 (the chronicle's line 3 (story/CHAPTERS.md), data/covers.json; not yet in the build): "Two winters ago the Wardens of the Greenway called your father to the Hollowhorn Hills."
- deferred by the sheet (Scene 0) to CK-68: "Sit, sit. You've the look of a boy who's been told this one wrong. Everybody tells it wrong. I tell it right."
- deferred by the sheet (Scene 0) to CK-68: "Sit and listen?"
- deferred by the sheet (Scene 0) to CK-68: "Is it true? Of course it's true. The dragon part, anyway. The rest I might have improved."
- deferred by the sheet (Scene 0) to CK-68: "Orwyn's been hollering for you, lad. Go on."
- deferred by the sheet (Scene 0) to CK-149: "Your father's chest. Locked, as it has been for two winters."
- deferred by the sheet (Scene 1) to CK-68: "Orwyn's things? Wind like that, lad, everything ends up where it shouldn't. Look where nobody looks."
- deferred by the sheet (Scene 5) to CK-151 (the books' chapters: story/BOOKS.md, the reader's own card): "A Child's History of Aldermoor"
- deferred by the sheet (Scene 7) to CK-68: "Bells don't ring themselves, lad. Not that one."
- the chest before the key is silent: its line "Your father's chest. Locked, as it has been for two winters." is deferred by the sheet to CK-149
- the chest's give has no `line`, so the engine's standard received line (data/texts.json) follows the chest's pages; the script gives no received line here
- after Maren's hand-over, Maren falls back to her Scene 3 line (done:lost-things) and Pella keeps her Scene 3 talk in the morning: the script gives them no later words, and Pella's Rats in the Kettle ("kept as today") is job T-40, not in the sheet
- The Restless Crypt is on (stage 0) from the night, so the journal's quest list shows it before Maren hands it over, with no text (APPENDIX-C C2 turns it on in the night)
- no morning light: the overlays of A8 have none (the script's "morning light" is an art question, like the set dressing)
- the find spots are Claude's first placement (tools/maps/places/brindlemere.json): magpie-nest is at x 43 of 64, while the script and Mabel put the key on the west side; check reeds ("south-east, by the water") too
- Pella and Mabel stand in rooms not exported yet (brass-kettle, fenn-store); until then the Kettle's and the store's doors answer "Nobody home." and the two cannot be reached
- the east gate's open and shut pictures, and the map thornwood, do not exist yet

## Warnings

- scenes[1].people.orwyn.talks[0].replies[2]: the reply "Hollis told me about the dragon" is 31 letters, the box holds 29 (let through: the approved script's label (31 letters) and CK-148's data; it runs past the box edge once hollis-tale is set (CK-68): the author to shorten or keep)
- people.pella-thrushcombe.talk[1](no when).replies[2](Seen anything of Orwyn's?).pages[0]: fits only without the face (the game drops it): "A little bottle? There was something glinting in the grass across the road this morning. North side."
- places[3].at: brass-kettle#bar: the map brass-kettle is not exported yet (not checked)
- places[4].at: fenn-store#counter: the map fenn-store is not exported yet (not checked)
- things[5].at: rowan-house#bookshelf: no spot or door "bookshelf" in sprints/cards/v2-walk-b/assets/game/data/maps/rowan-house.tmj
- things[5].says[0].choice[0].do[0]: the book text "book-aldermoor" is not in the pack's texts yet
- things[5].says[0].choice[1].do[0]: the book text "book-wardens-greenway" is not in the pack's texts yet
- things[5].says[0].choice[2].do[0]: the book text "book-hearth" is not in the pack's texts yet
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
- quests.lost-things.name: "Lost Things"
- quests.the-restless-crypt.name: "The Restless Crypt"
