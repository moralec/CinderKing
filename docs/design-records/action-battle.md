---
design: action-battle
status: approved
review: docs/designs/action-battle/rereview_report.md
opened-on: 2026-12-06
approved-by: operator
approved-on: 2026-12-06
approval-quote: Approved.
needs-design-because: 1. new modules (an arena battle system, a fight dice stream and fixed clock, a pure strike()) and 2. new data shapes the engine reads (arena fields in battle.json and backdrops.json, the "battle" switch in game.json)
---

# Action battles: a one-against-one arena

Replaces the menu battle with a Zelda-style arena where Rowan walks freely and fights one foe; the dice settle every
attack that reaches. Brief with the review and the author's eleven decisions (6 Dec, "Let's go with your recommendation
for all 11 in the battle"): docs/designs/action-battle/concepts_brief.md. Full draft: docs/designs/action-battle/design_draft.md
(Overview, Technical Plan approved section by section by the author on 6 Dec). Card C0: sprints/cards/v2-fight-dice/ (written and
proved on a scratch copy, not queued).

Settled: A attacks, B opens Item and Run (no Run against bosses); no dodge; strikes committed when the tell starts; one
walled screen, foes turn bold after about 4 s without a blow; B pauses but not during a tell, a drink costs a round;
hidden round clock 1.2-1.5 s; `"battle": "menu"|"arena"` switch until the arena is green; full 2D arena; bobbing still
picture for foes without frames; blink and knockback as looks only; die face, word, damage and HP bars shown, AC hidden;
Run is a chance roll; foe art about $4.50 (at most $6), bought after approval (card C9 in the revised order).

Settled after the review (6 Dec): **shared reach** — both sides use the longer of their two reaches, so hitting from a
longer reach and stepping back does not work. The author's answer to the B1 question, verbatim: "A".

The review (docs/designs/action-battle/consolidated_review_report.md) found 5 blockers, 21 majors and 19 nits; the draft was
revised the same day. Cards C0 and C1 were updated to match (C1: shared reach, `Math.sqrt` for distances, a hit-and-step-back
test; C0: the garbled comment in chunk-951). Both re-proved fail-then-pass on a scratch copy.

## Review findings

| # | Finding | Outcome | Note |
|---|---|---|---|
| B1 | Hit-and-step-back beats anti-kiting | fixed | author chose (a) shared reach; C1 step 952 sets it, step 953 tests a poke-and-retreat policy (fails without it: 248 vs 120 rolls) |
| B2 | Core rules undecided | fixed | rules table of 11 rows; two Stage 8 proposals not taken: a short swing uses the round (mashing A out of reach is not free), and lunge and knockback move real positions (reach at least 24 px keeps it harmless) |
| B3 | Card order cannot be built step by step | fixed | new order: core, looks dice, data, battle.js split, screen with fixture data, B menu/switch/hook, tuning gate, tests, bosses, art, removal |
| B4 | Fixed step and test clock do not match the engine | fixed | frame list in main.js (step 962), frame time from clock.now(); clock.js unchanged; arenaStep takes over a fight's stepping; one painted picture via draw.image; CUJ 5 split |
| B5 | Balance goal describes tests/balance.mjs wrongly | fixed | balance.mjs keeps its browser walk and 40-85 % band, fights through autofight and arenaStep |
| M1 | Failed Run free; B-menu edges open | fixed | failed Run costs a round (C1 already); B-menu table; heal rolled from fight dice; flee from battle.json |
| M2 | fx and gains draw world dice during a fight | fixed | card C2 v2-looks-dice (step 955) |
| M3 | No single home for the new data | fixed | battle.json arena + moves, backdrops.json arenas; field table; hand-written content.js checks |
| M4 | Hook and end-of-fight contract unspecified | fixed | duties table; winNow; HP write-back at the end; log and lastRoll; one arenaStep signature |
| M5 | Gains placement contradictory | fixed | today's order: gains on the map after the arena closes |
| M6 | (i) popup has no owner | fixed | talk.say with help rows, seen id help:arena, first arena fight; re-review found no owning step, now step 963 |
| M7 | Interface shapes missing | fixed | signature list under The pieces; cards' reference diffs fix the rest |
| M8 | Pass conditions per card, not per step | fixed | one test condition per step in the table |
| M9 | Wrong paths | fixed | paths relative to engine/; test/data-check.mjs; repo tests and game.json on the Claude side |
| M10 | No Risks section | fixed | five rows with owners |
| M11 | Tuning after tests move | fixed | gate G1 before C7 |
| M12 | C6 bosses as a card row | fixed | C8 is a gated addendum; C10 steps numbered when written |
| M13 | Handheld check has no pass mark | fixed | G1: p95 frame time at most 16.7 ms on a scripted 60 s worst case; re-run at C9 |
| M14 | Hero looks have no art | fixed | walk frames, drawn slash, tints; no new hero art |
| M15 | Text and layout keys unnamed; {"new"} would crash | fixed | keys named; plain strings shown to the author for review |
| M16 | Input handling unspecified | fixed | input.down per step, A/B edge presses, mode 'battle', diagonals allowed |
| M17 | C0 rows do not match the card | fixed | rows copied from the card; after-landing duties added |
| M18 | C10 does not list what it breaks | fixed | superseded steps, r7-battle rewrite, suites named, act/simulate removed unless used |
| M19 | Words readable two ways | fixed | committed, rolls, settled defined; reach a distance only; result label |
| M20 | Decisions 9 and 11 partly carried | fixed | die face shown, AC not shown; art bought only after approval |
| M21 | Alternatives miss new mechanisms | fixed | B1 remedies and time-scaled steps/replay added; side-on line given a player reason |
| N1 | Name herd/animals as the template | fixed |  |
| N2 | Write the hero in engine pieces | fixed |  |
| N3 | Garbled comment in chunk-951 | fixed | diff and scratch source fixed; C0 rebuilt exactly and step-951 passes |
| N4 | Exact-rounded distances | fixed | C1 uses Math.sqrt; step-952 rejects Math.hypot |
| N5 | Diagram | fixed |  |
| N6 | Header status and link | fixed |  |
| N7 | One fight() form | fixed |  |
| N8 | Run and short swing in CUJs | fixed |  |
| N9 | the A button | fixed |  |
| N10 | Two dice names | fixed | world dice, fight dice (and looks dice for C2) |
| N11 | Problem as fact; paraphrase | fixed |  |
| N12 | running total | fixed |  |
| N13 | Remove hedges | fixed | 16 foes by today's story packs; 4 seconds |
| N14 | fight() keeps its arguments | fixed |  |
| N15 | CUJ 2 heal order | fixed |  |
| N16 | Define terms | fixed | landed and Claude side defined; golden tests and option 3 removed; draught used throughout |
| N17 | C7 paid, no backdrop without arena | fixed | now C9 |
| N18 | Closing paragraph per file with units | fixed |  |
| N19 | Offer C0 approval alone | rejected | the whole design is ready for approval now; a separate record for C0 adds a gate without saving time |
| D1 | Rename the battle switch (R9-20, K9-20, part of C6-14, S7-2) | rejected | decision 5 fixes "battle": "menu"|"arena" |
| D2 | Move Open Questions (S7-6) | rejected | the house format puts them before the Technical Plan |
| D3 | Risks for reduced motion and quitting mid-fight (D7-9) | rejected | no reduced-motion setting exists; quitting mid-fight behaves as in the menu battle |
| R1 | Shared round has no path into newArena | fixed | piece 5 and step 960: open() builds the input, round on both sides, moves over default, picture by boss/biome/default |
| R2 | Rule 11 did not match C1 (foe waits during enter) | fixed | rule 11 now says it waits on its spot; data check keeps the hero from reaching an entering foe |
| R3 | Frame-outside-sheet check impossible in content.js | fixed | moved to test/data-check.mjs (step 957), which reads PNG sizes |
| R4 | arenaStep keys and drinking undefined | fixed | dx/dy for all n, a/drink/run first step only; drink is an item id, removed from the bag; refused unless canPause (steps 963, 965) |
| R5 | HP write-back 'as today' false | fixed | duties table corrected; HP read from view().arena during a fight |
| R6 | Press timing and running-total unit | fixed | press kept until the next step that runs; total in whole microseconds; test presses on even steps |
| R7 | Popup steps while open; autofight; data shape | fixed | open awaits say before the first step; nothing steps until it closes; pages + help rows; autofight presses A in talk |
| R8 | Goals said main.js unchanged | fixed |  |
| R9 | Looks dice seed unnamed | fixed | seeded from Math.random at boot |
| R10 | Bold count starts at 1 after a roll | fixed | rule 7 says so |
| R11 | Old suites expect win/lose and old lastRoll; band without potions | fixed | C7 maps them; autofight never-drink setting |
| R12 | C1 overview card numbers | fixed | C5/C6 and G1; wolf 94/100 |
| R13 | Room placement on screen | fixed | picture drawn at (0, 0), room.w x room.h |

## Addendum A: the narrow strip (approved)

Opened 2026-12-07 after the author played the arena preview: a 320 x 64 strip at 2x, both HP panels on top, foes animated and
mirrored to face Rowan. Rules unchanged; `moves.default.enter` 0.6 s keeps rule 11. Addendum: `docs/designs/action-battle/addendum-strip.md`.

- approved-by: operator
- approved-on: 2026-12-07
- approval-quote: This is approved

## Addendum B: lunges, keeping apart, hits on the HP bar, pace by speed (approved)

Opened 2026-12-07 after the author played the arena build on the handheld (play notes 10-13): strikes are lunges (the picture
slides forward and back; no slash bar), the foe walks back after its strike, the two keep `arena.space` apart, hits show on the HP
bar (no damage float), and a foe's pace is Rowan's round scaled by 30 / its fastest SRD speed (simulated: wolf 74->63%, spider
94->84%). Addendum: `docs/designs/action-battle/addendum-b-lunge.md`.

- approved-by: operator
- approved-on: 2026-12-07
- approval-quote: approved

## Addendum C: fight frames for Rowan and every foe (approved)

Opened 2026-12-07 after the author saw the Gemini frame mock-ups ("wow this is perfect!"): every foe gets 7 frames (walk, wind-up,
attack, recoil) and its own lunge shape (`arc`, `lift`); Rowan gets fight frames (walk, ready, wind-up, slash, hurt, drink). The rules
do not change. Open point: the roll frames have no use while B opens the menu. Addendum: `docs/designs/action-battle/addendum-c-frames.md`.

- approved-by: operator
- approved-on: 2026-12-07
- approval-quote: approved

## Addendum D: the warning, sounds, big words, the dice in full, a pause and a reward at the win (approved)

Opened 2026-12-07 after play notes 14-19 and the mock-up (https://claude.ai/artifact/3PQWmpf6hCav1BFDzkqV5i; the author: "This is
GREAT> Approved"): a flash and warning sound before the arena, the roll shown in full (d20, bonus, total, AC) over a 1.1 s hold, big
Hit!/Miss!/Critical!, eleven synthesized sounds, and at a win a pause, a fanfare and the gains over Rowan in the arena. The odds do
not change. The roll display: Sum, the hold 1.1 s (the author's approval below covers both, as recommended). Addendum: `docs/designs/action-battle/addendum-d-feel.md`.

- approved-by: operator
- approved-on: 2026-12-07
- approval-quote: approved

## Addendum E: the B menu in a cream box, and a bar of things to use (approved)

Opened 2026-12-08 after play note 20 ("Action menu in fights is not white and difficult to navigate (I suggest items and run, and
items opens a visual bar with things you can use)") and the mock-up (https://claude.ai/artifact/9VUngEEtUP5KvRh3TRJskq; the author:
"Visually both look great."): B opens a cream box (Items, Run), the fight dimmed; Items opens a bar of slots under the health panels,
each thing's icon and count, its name and what it does; left/right, A uses, B back. What B offers and the rules do not change.
Addendum: `docs/designs/action-battle/addendum-e-menu.md`. Review: `docs/designs/action-battle/addendum-e-review.md`.

- approved-by: operator
- approved-on: 2026-12-08
- approval-quote: approved

Review findings (21: 10 major, 11 nits), all fixed in the revised addendum the same day:

| # | Finding | Outcome | Note |
|---|---|---|---|
| 1 | see review | fixed | arrows placed in data; slots/name moved |
| 2 | see review | fixed | icons with itemscreen's draw number; closeMenu removes all |
| 3 | see review | fixed | no bar: today's list stays |
| 4 | see review | fixed | battle.items falls back to battle.item; heals required with bar |
| 5 | see review | fixed | cursor over things only, stops at ends |
| 6 | see review | fixed | name/what places, textfit rows(), 16 letters; none at name |
| 7 | see review | fixed | count right-aligned, shown above 1 |
| 8 | see review | fixed | three slot looks in data |
| 9 | see review | fixed | step-963 superseded for CinderKing data, kept on its fixture; 964/965 checked |
| 10 | see review | fixed | view().bar {index, ids} |
| 11 | see review | fixed | style lookup written out, checked |
| 12 | see review | fixed | cursor added to the moments |
| 13 | see review | fixed | panel/list/gap checked |
| 14 | see review | fixed | dim rect order and coverage stated |
| 15 | see review | fixed | destroyed and rebuilt, cursor on Items |
| 16 | see review | fixed | other keys ignored |
| 17 | see review | fixed | boss box one gap shorter |
| 18 | see review | fixed | 'moved slightly' said |
| 19 | see review | fixed | facts call corrected |
| 20 | see review | fixed | potionList exactly |
| 21 | see review | fixed | paths added |
