# Board review and a structure for chapters

Board read: `board/board.json` (135 cards, 26 Nov), `board/build.py`, MEMORY.md board rules, story/CHAPTERS.md, story/PROLOGUE-SCRIPT.md, CK-144, CK-145.
Nothing in the project was changed.

---

## 1. What is there now

### Areas (the `area` field)

| Area | Cards | Open (not Built/Closed) | What is mixed in |
|---|---|---|---|
| World & map | 41 | 22 | area maps, per-chapter characters and animals, all four Rowan art cards, the art library and style guide, the engine, world rules (gating, danger, defeat), the Map screen |
| Story & quests | 35 | 26 | 20 quest cards, the Prologue plan and script, the conversation *system* (CK-96), lore, title cards |
| Menus & items | 19 | 3 | clean: menu screens and item rules |
| Presentation & text | 15 | 6 | text rules, plus Rowan art (CK-61, 95, 142), faces (CK-124), music (CK-38), style rules (CK-45, 83) |
| Battle | 10 | 4 | battle system, plus per-chapter encounter tables (CK-126, 127) |
| Economy & balance | 8 | 0 | clean |
| Title, intro & ending | 7 | 1 | clean (the opening's history) |

Status: 70 Built (four flavours: Built, Built v0.7, Built v0.8, Built in sprints), 2 Closed, 63 open
(26 Idea, 15 Under design, 8 Later, 6 Ready, 4 Under review, 2 Designed, 1 In sprint, 1 Approved).

### How the page actually groups

- The page is a kanban by **stage** (Backlog ... Built, plus Closed), derived in `stage()`. Filters: Stage (with Needs you) and Source.
- **Area is not used on the page** except as a label inside the card window. There is no area or chapter filter.
- Chapter pills show on cards, but you cannot filter by them.
- `Later` falls into **Backlog** (stage() has no case for it), so 8 parked cards sit among new ideas.

### Where it is muddled

| Problem | Cards |
|---|---|
| Rowan is spread over 4 areas and 9 cards, three of them rival designs | CK-61, 62, 95 (built); CK-123 (Under design, first take), CK-136 (Gemini v2, Ready + `approved`), CK-137 (idle, parked), CK-138 (Closed), CK-142 (Retro Diffusion v3, Ready). CK-119/138's close notes say Rowan is now CK-142, so CK-123 and CK-136 are superseded but still open. |
| `approved` set while work continued (breaks the 26 Nov rule "Approved column = finished") | CK-136 (first point: "Direction approved, work still going") |
| Parked by the author, still in Under design | CK-137 ("park as a future improvement") |
| Superseded by size rule v2 / 96x72 maps, still open | CK-46 (every area 48x32). CK-73 (Thornwood V2.0, Ready) was approved at 48x32 before the author said "we need to redo the maps anyway": check it is still the card to run. |
| Overlaps | CK-49 (danger rules) vs CK-125 (dungeons dangerous) vs CK-126/127 (encounters); CK-71 (world opens by chapter) vs CK-130 (roadblocks); CK-14 (places look like their names, Later) vs CK-129 (every area painted) and CK-131 (a reason for every place) |
| System cards carrying a chapter (rule: "systems cards have none") | CK-96 (conversations), CK-121 (item card v2), CK-141 (bag/Gear page), CK-142 (Rowan v3) |
| Content cards with no chapter | CK-39, 66, 67 (Prologue); CK-105 (Rats in the Kettle: opens in the Prologue morning per CHAPTERS.md); CK-106..116 (side quests, "chapters to set with CK-71"); CK-65 (Platino) |
| Chapter written two ways: `"Prologue"` instead of `"P"` (pill renders "Ch Prologue") | CK-96, 141, 142, 144, 145 |
| Status not in `statuses` (build.py reports a PROBLEM) | CK-96 status "Approved" |
| `sprint` mixes old batches with chapter slices | SP08B, SP09, SP13, B3 MAPS (old cross-sections) next to S0 SYSTEMS, P PROLOGUE, C1 CHAPTER 1. CK-46, 49, 83, 92 have sprint P PROLOGUE but are not Prologue content. |
| Chapter 2 worked ahead of Chapter 1 (against "Sprints by chapter") | Highmarrow CK-75, 132, 133, 134, 135, 139 (6 cards) while Ch 1's CK-73, 93, 94, 127 are Idea/Ready |
| Per-chapter work exists only as text inside an umbrella card | CK-144 lists 12 build pieces (gates, choice box, scenes 1-7, Hollis, fixes, Rowan, cellar stairs); only some have cards |

---

## 2. Proposed structure

Four groups. The group replaces `area` (same field, new values), so every card has exactly one.

| Group | Sub-area (the `area` value) | Holds |
|---|---|---|
| **A. Systems** (built once) | Battle | battle UI and rules, dungeon danger rule |
| | Menus & items | every menu screen, item rules, the Map screen |
| | Text & dialogue | text box, conversation/choice system, text rules |
| | World rules | gating engine, danger/encounter rules, defeat, rest, fishing |
| | Opening & chapter frame | title, cover/chronicle machinery, chapter cards, ending |
| | Economy & balance rules | rewards, gold, prices, hero stats |
| | Hero (Rowan) | his sheet, outfits, battle sprite, idle |
| | Engine & audio | painted maps/people engine; sound system (later) |
| **B. Chapters** (repeat per chapter) | Prologue, Ch 1 ... Ch 8 | one lane per chapter; every card has a template `slot` |
| **C. Art pipeline & tools** | Art pipeline | style guide, size rule, library, world atlas, map machine |
| | Tools | test start, verifier-facing items |
| **D. Story bible & process** | Story bible | lore, narration voice, back stories, quest-variety rule |

Rule kept: a card with a chapter is in group B; systems, pipeline and bible cards have no chapter.

### The per-chapter template (from what the Prologue needed: CK-144, CK-145)

Build order. "Decision" is what the author must say before the slot can move to Approved.
"Cards" = how many cards the slot makes per chapter. Prologue column = the card that filled it (or *new*).

| # | Slot | Cards | Decision needed from the author | Prologue |
|---|---|---|---|---|
| T0 | Chapter plan (the sequence, the piece list) | 1 | sequence approved in words ("This is solid") | CK-144 |
| T1 | Script, scene by scene | 1 | each scene approved | CK-145 |
| T2 | Cover and chronicle | 1 | cover picture + chronicle lines approved | CK-87, CK-120 (history CK-67, 86) |
| T3 | Gates and roadblocks | 1 | which roads open/close; roadblock look | CK-71 (P slice) + CK-130's P row |
| T4 | Area maps: one Redesign card per area (V2.0 layout, then V3.0 polish) | 1 per area | layout mock approved (Today / References / Suggested), on the size rule | CK-89, 122, 117; CK-66 fix |
| T5 | Interiors | 1 | room mocks approved | CK-91 |
| T6 | Characters, <chapter> (sheets and their menu faces) | 1 | sheets approved; faces approved | CK-13 (+ CK-124 faces, CK-68 Hollis) |
| T7 | Animals and others, <chapter> | 1 | sprites and behaviour approved | CK-90 |
| T8 | Encounters, <chapter> | 1 | monster list and rates approved | CK-126 |
| T9 | Main quest | 1 | none new (built from the script); a mock only for new UI | CK-70 (history CK-39) |
| T10 | Side quests | 1 each | hook and giver approved (immersion checklist) | CK-105 |
| T11 | Scene build cards (one GPU run each, from the script) | 1 per scene group | mock only where a scene shows something new (e.g. the storm) | *new*: CK-144 items 1, 3-8, 12 |
| T12 | Items, rewards and balance pass | 1 | numbers OK after play | *new*: CK-144 item 10 (P5) |
| T13 | Music and sound | 1 | later round (after CK-38's system) | *new* |
| T14 | Playtest and sign-off (the chapter checkpoint) | 1 | author plays end to end; "done" | *new* |

Notes:
- T6 keeps faces inside the Characters card for Ch 1+, as CK-124 itself says ("later chapters' givers come with their 'Characters, Chapter N' cards"). CK-124 stays the Prologue's own faces card.
- New chapter = clone the template's **slots** when the chapter's turn comes (keeps the rule "add the next chapter's pair when its turn comes"). Each clone is written fresh (id, title, issue, sources, proposal.points), never a copied card (MEMORY 26 Nov).
- Ch 1 today fills T4 (CK-73, 118, 74, 128), T6 (CK-93), T7 (CK-94), T8 (CK-127), T9 (CK-97). Missing: T0, T1, T2, T3, T5, T10-T14.

---

## 3. Migration table

Action: keep (move area only), **close** (status Closed with a `closed` note), **merge** (into the named card, keeping sources/shots/mocks), **fix** (data correction).

### A. Systems

| Sub-area | Cards | Action |
|---|---|---|
| Battle | CK-04, 05, 06, 07, 08, 60, 125 | keep |
| Menus & items | CK-15, 16, 17, 18, 19, 20, 42, 44, 52, 53, 54, 55, 56, 57, 58, 59, 64, 76, 77, 80, 81 | keep |
| | CK-121, 141 | keep; **fix** chapters to none |
| Text & dialogue | CK-21, 22, 30, 31, 32, 33, 34, 43, 63 | keep |
| | CK-96 | keep; **fix** chapters to none, status "Approved" -> "Ready" |
| World rules | CK-09, 10, 11, 12, 36, 37, 40, 65 | keep |
| | CK-49 | keep as THE danger rule card (author's answer 24 Nov is in `asks`); move out of Idea |
| | CK-71 | keep as the gating engine; its per-chapter rows go to each chapter's T3 |
| | CK-130 | keep as the roadblock system; per-chapter rows to T3 |
| | CK-46 | **close** (superseded by size rule v2 and 96x72 maps: CK-135, CK-140) |
| Opening & chapter frame | CK-01, 02, 03, 67, 84, 86 | keep (CK-67, 86 are the Prologue's opening history; CK-84 the frame for all chapters) |
| | CK-69 | move to C. Tools |
| Economy & balance rules | CK-25, 26, 27, 28, 29, 41 | keep |
| Hero (Rowan) | CK-61, 62, 95 | keep (built history) |
| | CK-142 | keep: the current Rowan; **fix** chapters to none |
| | CK-123, CK-136 | **close** (superseded by CK-142); remove CK-136's `approved` |
| | CK-137 | status -> Later (parked by the author) |
| | CK-138 | already Closed |
| Engine & audio | CK-88, 38 | keep |

### B. Chapters

| Chapter | Slot | Cards | Action |
|---|---|---|---|
| Prologue | T0 | CK-144 | keep; **fix** "Prologue" -> "P" |
| | T1 | CK-145 | keep; **fix** "P" |
| | T2 | CK-87, 120 | keep |
| | T3 | (CK-71 P slice) | link only |
| | T4 | CK-89, 122, 117, 66 | keep; CK-66 add chapter P |
| | T5 | CK-91 | keep |
| | T6 | CK-13, 124, 68 | keep; CK-119 already Closed |
| | T7 | CK-90 | keep |
| | T8 | CK-126 | keep |
| | T9 | CK-70, 39 | keep; CK-39 add chapter P |
| | T10 | CK-105 | add chapter P (opens in the Prologue morning) |
| | T11, T12, T14 | *new* from CK-144 items | create when CK-144 is approved |
| Ch 1 | T4 | CK-73, 118, 74, 128 | keep; check CK-73 still valid after size rule v2 |
| | T6 | CK-93 | keep |
| | T7 | CK-94 | keep |
| | T8 | CK-127 | keep |
| | T9 | CK-97 | keep |
| Ch 2 | T4 | CK-75, 132, 133, 134, 135, 139 | keep (V2.1-V2.3 are version cards per "one card per screen"; flag ahead of Ch 1) |
| | T9 | CK-98 | keep |
| Ch 3-8 | T9 | CK-99, 100, 101, 102, 103, 104 | keep |
| Unassigned | T10 | CK-106 ... CK-116 | keep in a "Side quests, chapter not set" bucket until CK-130 places them |

### C. Art pipeline & tools

| Sub-area | Cards | Action |
|---|---|---|
| Art pipeline | CK-45, 92, 129, 140 | keep (CK-140: approved per MEMORY 26 Nov but still Under review: check) |
| | CK-14 | **merge** into CK-129 (landmarks per area become a line in each T4 card) |
| Tools | CK-69 | keep |

### D. Story bible & process

| Cards | Action |
|---|---|
| CK-83, 131, 35, 24, 23 | keep (CK-23 is the quest-variety rule every T9/T10 card is checked against) |

Count check: 135 cards placed; 3 closes (CK-46, 123, 136), 1 merge (CK-14), 1 to Later (CK-137).

---

## 4. What build.py would need (minimal)

1. **board.json**: replace `areas` with the new list (sub-areas as above, with a `group` for each); add `template`: the 15 slots, each `{slot, title, decision, multi}`. Cards in group B gain `slot`. Add "Approved" to `statuses` or fix CK-96.
2. **Validation** (main()): chapters must be in `P, 1..8` (catches "Prologue"); a group-B card needs exactly one chapter and a known slot; a non-B card must have no chapters; one card per slot per chapter unless the slot is `multi` (maps, side quests, scene builds).
3. **Filters**: two more segment rows beside Stage and Source: **Group** (Systems / Chapters / Art & tools / Bible) and **Chapter** (Prologue, 1..8). Same `F` object, same localStorage key. Needs you keeps working across them.
4. **Chapter view** (inside the same page, per "one board, never a parallel page"): when a single chapter is picked, show its template as rows in slot order, each with its card(s) and stage pill, or a dashed "new: not started" placeholder for an empty slot. The kanban stays the default view.
5. **Later**: give `stage()` a case so Later cards fold like Built (or show a "Later" tag) instead of mixing into Backlog.
6. Card window: show `group · area · slot` instead of the area label alone.

No change to stages, columns, Needs you, the sprint sections or the run logic.

### Standing rules: kept or changed

| Rule (MEMORY.md) | Effect |
|---|---|
| One board, never a parallel page | kept: the chapter view is a filter state of the same page |
| Board columns / stages are the author's / Approved = finished | kept; CK-136's `approved` removed to obey it |
| One card per screen; version cards | kept; versions sit in the same slot |
| Chapter pills; systems cards have none | kept and now validated (fixes CK-96, 121, 141, 142) |
| "Characters, <chapter>" and "Animals and others, <chapter>" | kept, generalized: they become T6 and T7 of the template |
| Missions and conversations: one card per mission | kept: T9 and T10 |
| Sprints by chapter | kept; the chapter lane makes it the main way to read the board. `sprint` stays for runs only. |
| Review one by one / one card Under review at a time | kept |
| Changed | only the `area` values (no author rule fixes the old seven) |
