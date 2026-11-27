# Appendix C: the Prologue as data, scene by scene

Part of `DESIGN.md` (engine v2, draft 2, 27 Nov 2026). The Prologue is the engine's first full customer. This table takes each scene
of the approved script (`story/PROLOGUE-SCRIPT.md`) and its sheet (`story/sheets/P.json`) and says which data carries it, which
system plays it, and what is still missing. "No code" in the last column means: once the engine's packages are done, this scene is
only data.

## C1. Scene by scene

| Scene | What the player meets | Carried by (pack sections) | Systems | Missing today |
|---|---|---|---|---|
| **0. The opening** | Title, New game; the cover (PROLOGUE, *A Small Place*) and the chronicle; Rowan outside his door. Maren, Mabel and Pella with their first words; Pella's three replies. The four roads closed with Rowan's lines. No fights. | `game.json` start; the pack's `start` script; `covers.json`; `places`; `talks`; `gates`; `doors` (houses with no room); `encounters` with `when: armed` | title page, runner (`cover`), map, conversations, story state | The chronicle's line 3 and the cover are deferred to card CK-144 in the sheet. Old Hollis and his tale are deferred to card CK-68 (his look, his bench, the tale as a long text). |
| **1. Orwyn by the pond** | Orwyn gives the mission; while it is on, Orwyn, Maren, Mabel and Pella each have a new line or reply. The journal's first entry. | `talks` (the hand-over with `do: quest advance`), `quests`, `journal` | conversations, story state, Journal page | Nothing. Already in the sheet (Scenes 0 to 3 were the compiler's proof). |
| **2. Finding the three things** | The shield in the reeds, the bottle north of the road, the key in the magpie's nest, in any order; a count line after each; the journal follows. | `things` (three, with `once`, `quest advance`, a `note` each and the `if` count lines), `journal` (the notes show in the order found) | objects, runner, story state | The three places as named spots on the new Brindlemere map (r04 is a new layout; the old coordinates do not apply). |
| **3. The key** | Orwyn takes the things, gives the brass key and the draught, sends Rowan to the chest. New lines for Maren and Pella. | `talks` (with `give`, `quest done`), `items` | conversations, story state | Nothing. |
| **4. The chest** | The chest at the foot of the bed: with the key it gives the rapier, the jerkin, the shield, a draught and the note. "It fits. Almost." the first time gear is worn. From now on, fights in the wheat. | `things` (the chest), `items` (the note, readable), `triggers` (`wear`, once, `hint`), `journal`, `encounters` | objects, Gear page, battle, story state | Sheet 3: `at` is prose ("rowan's house: the chest at the foot of the bed") and becomes `rowan-house#chest`; the `wear-line` and `encounters` events are prose and become a trigger and an encounter entry. The Prologue's foe list is not decided (its Encounters piece). |
| **5. The storm, and the night at home** | Leaving the house after the chest: storm light, rain, thunder; Orwyn at the gate, four lines; Rowan walks back in by himself. Inside until morning: the door refuses, the hearth (Eat / Not now), the bookshelf (three books, three chapters each), the bed (Go to sleep?). | `triggers` (`enter` from the house), `scenes.p5-storm`, `locks`, `things` (hearth, bookshelf, bed), `texts` (the books), `journal`, `places` | runner, overlays, audio, objects, book page | Sheet 3: the storm's `when` and `does`, Orwyn's `place` and the scene's `after` are prose and become the trigger and the steps shown in `DESIGN.md` section 4.3. The books' text as data (`story/BOOKS.md`, card CK-151). The storm's look is not mocked up yet (card CK-150). |
| **6. The night and the bell** | Yes at the bed: fade to black, rain; the bell three times; the room at night, Rowan sitting up; three lines; fade; the room in the morning, birdsong. | `scenes.p6-night` | runner (`fade`, `wait`, `sound`, `loop`, `overlay`, `place`, `say`, `set-flag`, `quest`) | Sheet 3: `does` is one prose sentence and becomes the step list. A sitting-up frame for Rowan (`pose: sit`). The four sounds (card CK-155). |
| **7. The morning** | A line by the bed; the journal; outside in morning light with puddles and a fallen branch; Orwyn by the pond with two rods; Maren gives *The Restless Crypt* and a draught; Mabel's new line; the east road opens; the Chapter 1 cover and chronicle; the Prologue ends. | the end of `scenes.p6-night`; `journal`; `places`; `talks` (Orwyn's morning talk; Maren's hand-over, whose `do` gives the draught, advances the quest and shows the Chapter 1 cover); `gates` (`until: chapter-1`, with the drawn gate as its `block`); `lights` | conversations, story state, runner (`cover`) | Sheet 3: `gives_quest` and the `cover` event become a talk and a trigger. The morning's set dressing (puddles, a branch, the rods) is a second picture of Brindlemere or a few sprites shown `when: morning`: an art question, not an engine one. Pella's *Rats in the Kettle* "kept as today" needs the cellar made by the map machine, the rat as a `battle` command and its lines in the sheet (job T-40; open question 10 asks whether it stays in the Prologue). An open and a shut picture of the east gate. |

## C2. What sheet 3 changes

The compiler's sheet (`"sheet": 2`) was designed to patch the current build, and where the build could do nothing the sheet could only
describe. Sheet 3 replaces the descriptions with data the engine runs. The words do not change and stay checked against the script.

| In sheet 2 (Scenes 4 to 7) | In sheet 3 |
|---|---|
| `"at": "rowan's house: the chest at the foot of the bed"` | `"at": "rowan-house#chest"` (a spot that must exist in the map file) |
| `"needs": "brass-key"` | `"when": [..., "has:brass-key"]` |
| `"effect": {"give": [...], "take": [...], "set-flag": "..."}` | `"do": [{"take": [...]}, {"give": [...]}, {"set-flag": "..."}]` |
| `"effect": {"heal": "full"}`, `"effect": {"event": "night"}` | `"do": [{"heal": "full"}]`, `"do": [{"run": "p6-night"}]` |
| `events: {"event": "storm", "when": "the first time Rowan steps out ...", "does": "the map darkens ..."}` | a trigger and a scene with steps |
| `events: {"event": "scene", "who": "orwyn", "place": "at the gate, two tiles below ...", "after": "Rowan turns and walks back in ..."}` | `place`, `say`, `face`, `travel` steps |
| `events: {"event": "journal", "when": "storm-night", "text": "..."}` | a `journal` entry with `when` |
| `events: {"event": "encounters", "when": "Rowan holds a weapon", "where": "the wheat fields", "rate": "about one in 8-10 steps"}` | `encounters: [{"zone": "wheat", "when": "armed", "rate": 0.11}]` |
| `events: {"event": "wear-line", ...}` | a `wear` trigger with a `hint` step |
| `locks: [{"door": "rowan's house: the front door", "until": "morning", ...}]` | `{"door": "rowan-house#door", "when": ["storm-night", "not:morning"], ...}` |
| `gives_quest: {"the-restless-crypt": {"giver": "elder-maren", "when": "morning"}}` | the night scene turns the quest on; Maren's talk `when: "stage:the-restless-crypt:0"` with `do: [{"give": ...}, {"quest": ..., "to": "advance"}, {"cover": "ch1"}]` |
| `events: {"event": "cover", "when": "Rowan takes Maren's mission", ...}` | the `cover` command at the end of Maren's hand-over talk |
| `generated: [{"text": "Two more to find.", "by": "fetch-counter-words"}]` | ordinary quoted pages inside `if` commands |
| `people.<id>.lines` | a talk with no replies and `"turn": true` |
| `steps.<n>.journal` ("I found the shield.") | a `note` command on the find |
| a quest's `reward` | a `give` in the talk that ends the quest |

Two things the sheet gains because the engine now has them: **the order of entries inside one object** (the chest's "empty" entry must
come before its "opens" entry, or be written with `not:chest-opened`; the compiler warns when an entry can never be reached, as it
does for talks), and **spots**, checked against the installed map files.

## C3. What the Prologue needs that is not engine or story data

| Need | For | Where it is tracked |
|---|---|---|
| Brindlemere r04 installed as a map file, with the story's spots named | every scene | Prologue / Maps; Tools / Map machine |
| Three rooms from the map machine's runs (Rowan's house r03, the Brass Kettle r02, Fenn's Store r02), with spots named; the Kettle's cellar still to make | Scenes 0, 4, 5, 6, 7 | Prologue / Interiors |
| People sheets and portraits in three moods for Rowan, Orwyn, Maren, Mabel and Pella (made: `data/people.json` and `data/portraits.json` of the current build list them) | every talk | Prologue / Characters |
| Rowan's eight outfit sheets (in the current build), a sitting-up pose | Scenes 4 and 6, battle | Look & world / Rowan |
| HUD icons (heart, star, pin, coin), item icons, the cursor | HUD, Items, shop | Game systems / Screen & HUD |
| The bitmap font | everything | Game systems / Screen & HUD |
| Thunder, rain, the bell, birdsong, a door | Scenes 5 to 7 | Prologue / Music & sound |
| The storm, night and morning looks, mocked up and approved | Scenes 5 to 7 | Prologue / Scene builds |
| The Prologue's foes and their rates | Scene 4 on | Prologue / Encounters |
| The books' chapters as text | Scene 5 | Story bible / Books |
| The father's name in the note | Scene 4 | settled in the sheet: "Daveth, author 27 Nov; he signs with his initial" |

## C4. The test that says the Prologue is done

`story.play.P`, generated from the compiler's `expect.json`, plays with real keys, in order: New game; the cover; each person's first
words; each road's line; Orwyn's hand-over; the three finds in two different orders; every reply of every talk at every stage where it
should and should not show; the key; the chest; wearing the gear; one fight in the wheat; the storm scene; the door's refusal; the
hearth; one book; the bed; the night; the morning line; Orwyn and Mabel in the morning; Maren's hand-over; the Chapter 1 cover. After
each step it compares the words on the screen (`window.__game.drawn()`) with the script's words and the journal with the script's
journal line. Then it saves in the middle of the storm night, reloads, and finishes from there.
