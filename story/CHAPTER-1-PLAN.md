# Chapter 1, The Restless Crypt: the plan (draft, 4 Dec)

The author, 4 Dec: "Let's start with chapter 1. Let's make a plan. No expected engine changes. Just the content to make the chapter
playable." Follows docs/CHAPTER-PROCESS.md (layers 1-9) and the whole-story straw man, story/SAGA-STRAWMAN.md. Chapter 1 is the
pilot of the layered process.

**Content only.** Chapter 1 is pack `1` (`data/story/1.json`, `begins` on the Prologue's last flag), as R5 proved with the sample
game's second chapter. If any step needs engine code, it stops and the need goes to layer 2 as a card; it is not patched here.

## Where it starts (already in the Prologue)

Maren gives **The Restless Crypt** the morning after the storm; the flash and chronicle play; "the road east to Thornwood opens".
`quests.json` has the quest in pack `P` with six steps: talk Maren, talk Tobin, fetch, open, defeat `cult-fanatic`, talk Maren.
Its defeat step has no name yet: this chapter writes "the Gravecaller". Map runs exist for `thornwood` (r01) and `crypt-f1` (r02),
not installed.

## Layer 1: the beat sheet (locked by the author, 4 Dec)

| # | Beat | Where | Who | What changes in the world |
|---|---|---|---|---|
| 1 | The road east: wood closes in, a broken lych-gate, earth turned **from below** on the old graves | Thornwood road, graveyard | - | The graveyard map opens |
| 2 | **Hale** up the yew by the lych-gate, too scared to come down; ran when the dead rose and dropped the crypt key | graveyard | Hale | - |
| 3 | **Brother Tobin** at his lodge, hurt in the arm. The bell is the crypt's own: Thornreach's funeral bell, rung once a year on the Night of Ash, and last night was not that night. His talk topics: the bell, the dead of the Burning (Tale 4, his sermon), Rowan's mother (her grave is quiet; the bell wakes only the old dead) | Tobin's lodge | Tobin | quest step 2 |
| 4 | **Fetch: the crypt key**, in the grass among the old graves, where two risen dead still walk (the first fights) | graveyard | risen dead | quest step 3; Hale comes down |
| 5 | **Open: the crypt gate** with the key. Tobin stays (his arm); Hale gives Rowan a lamp | crypt gate | Tobin, Hale | quest step 4; the crypt opens |
| 6 | **Crypt, floor 1:** niches of Thornreach's dead, some empty; burial offerings (look, don't take: Hesk's rule); loot from the fights, some hidden where the dead fell; fights; **the stone knight** in passing: *A stone knight. Someone has set real iron in her hands.* | crypt-f1 | risen dead | - |
| 7 | **Crypt, floor 2, the bell chamber:** the Gravecaller ringing the bell backwards, the dead knelt round him | crypt-f2 | the Gravecaller | - |
| 8 | **Defeat the Gravecaller.** The bell stops; the dead lie down. On him: an **ash-ring token** and a **Redcap's red rag** | crypt-f2 | - | quest step 5; crypt quiet |
| 9 | Rowan finds the token (a picture through his eyes); Tobin and Hale come down; Tobin does not know the token (12 Dec, in place of a founder's mark on the bell). He will ring it right on the Night of Ash | graveyard | Tobin, Hale | Thornwood's people change their lines |
| 10 | **Back to Maren:** reward; she does not know the token or the rag either. "The Loremistress of Highmarrow knows most things." Sets the chapter's end flag | Brindlemere | Maren | quest step 6; Chapter 2's hook; the village says new things |

**Side threads in this chapter (small, optional):** Pella's crate in the Kettle cellar bears the same ash-ring (one look line, once
the token is in the bag); Hollis has a new line after the crypt; Mabel sells a lamp and a Hesk charm. No new side quest unless the
author wants one.

## The content list, by layer (what makes it playable)

| Layer | Pieces |
|---|---|
| 2 Engine gaps | Check, before any art: several foes in one fight or one at a time; foes that walk (the two in the graveyard) or stand; dark rooms and the lamp; a scripted moment where the dead lie down (or a fade and a changed map). Each answer is "already there" or a card; the plan bends to "already there" first |
| 3 World | maps: `thornwood-road` (or the road as part of `thornwood`), `thornwood` (graveyard + lych-gate + yew), `tobin-lodge` (small), `crypt-f1`, `crypt-f2` (the bell chamber, small); Brindlemere's east gate `until` the crypt flag; spots, doors, the stone knight as a prop |
| 4 Cast | Tobin, Hale (faces in their moods, sprites); the Gravecaller (foe art, hooded); the risen dead (SRD skeleton and zombie, named variants in old Thornreach livery); icons: crypt key, ash-ring token, red rag, lamp, Hesk charm; backdrops: graveyard, crypt; cover already in vistas (`storm-crypt`)? to confirm. Paid generation only with the author's OK |
| 5 Words | `story/CHAPTER-1-SCRIPT.md` and sheet `story/sheets/1.json`; Tobin's sermon (Tale 4, written with the author); look lines for graves, niches, the stone knight, offerings; the Brindlemere and Thornwood people's new lines; journal lines; item stories. House rules: two paragraphs a page, no repeated line, thoughts never instruct, replies once |
| 6 Balance | XP table: level at the crypt gate and at the Gravecaller; the fights' count; reward (300 XP, 25 gold in quests.json, to check); loot in containers; Mabel's prices |
| 7 Assemble | move the quest's record to pack `1`; flags; compile; install; a keys-only play-through from Maren's talk to Maren's talk |
| 8 Play and polish | the author plays on the PC and the RG40XXV; the play report lists what was never seen |
| 9 Close | provenance rows; the chapter's end joined to Chapter 2's flash (written then); commit, push on the author's go |
| Sound | two 1-minute loops (graveyard, crypt), the bell rung backwards, one or two-word voices for Tobin and Hale |

## Layer 2: the engine check (4 Dec): nothing needs engine code

| Need | What the engine already does | How Chapter 1 uses it |
|---|---|---|
| Several dead at once | One foe per battle (battle.js) | Fights come one at a time: each risen dead is its own fight, as the Ham Thief was |
| Dead that come at Rowan | `reach` triggers (Orwyn's and Pella's approach) fire within N steps of a spot; a thing with a `fight` starts a battle on A | The graveyard's two dead stand among the graves; stepping near one starts its fight |
| The dark crypt and the lamp | `lights`: a tint overlay per map, on conditions, `has:<item>` among them (storm, night, morning) | A new `crypt` tint in overlays.json, darker before the lamp. No circle of light (not in the engine; not needed) |
| Loot hidden where the dead fell | A battle's `win` script gives items and sets flags; things show on conditions | After a fight, a find appears where the foe stood (a bone pile, a dropped purse) |
| The dead lying down | `scenes` and fades; places and things shown on flags; `patches` (the east gate already uses one) | On the Gravecaller's defeat: a fade, the kneeling dead gone, the bell still |
| The bell rung backwards | sounds per map on conditions; the Prologue's bell sound | A reversed bell sound file, on crypt-f2 while the fight is pending |
| Two floors, the gate shut until the key | doors, `locks` and `gates` on conditions | crypt gate locked until the `open` step; stairs f1 to f2 |
| The ash-ring crate | Already there: the Ham Thief's crate is "stamped with a ring of ash" | Pella's cellar gets a look line once the Gravecaller's token is in the bag |

**To confirm at assembly (compiler, not engine):** the quest's record moves from pack `P` to pack `1` while Maren still gives it in
the Prologue; R5's `begins` covered a chapter that starts on a flag, not a quest that crosses packs. If the compiler does not take
it, the record stays in `P` and the chapter's people, things and maps go in pack `1`.

## Layer 3: the maps (briefs, 4 Dec; nothing painted yet)

Made the way the Prologue's were: a block plan, then one Gemini 3.1 Flash Image call repaints it (art/machine/paint_room.py, about
$0.07 a call), reduced to game size, then the walk grid, doors, spots and over layer marked from the painting. Specs in
art/machine/rooms/<id>.json. The style picture: Rowan's house p03 for the lodge, the Kettle's cellar p01 for the crypt.

| Map | Size | What is on it |
|---|---|---|
| `thornwood` | about 40 x 26 (the 25 Nov run r01 was 48 x 32, in the old tile style: its layout is the start, repainted whole like Brindlemere) | the road in from Brindlemere's east gate (west edge); the wood; the pond; a walled graveyard with old graves, some dug open from below; the lych-gate in its wall with the big yew beside it (Hale); Tobin's lodge (r01's chapel); the crypt house with its iron gate (r01's mausoleum). Dropped from r01: the woodcutter's cottage, the second crypt house, the fields and the roads north and east that lead nowhere |
| `tobin-lodge` | 10 x 9 | hearth, shelf of jars and books, the shrine of Mother Hesk (a wheat sheaf), cot, table with the open graveyard ledger, stool, spades |
| `crypt-f1` | 20 x 13 | stairs up (top), niches with urns and offerings (west, look only), niches broken open (east), torches, **the stone knight's tomb**, four pillars, two coffins pushed open from inside, an offering ledge, stairs down (bottom right) |
| `crypt-f2` | 14 x 11 | stairs up (top right), a relief of a towered city under a dragon (lore), black candles, **the bell in its oak frame** (centre), two broken coffins. The kneeling dead and the Gravecaller are sprites, not painted |

## The foes (proposed 5 Dec, for a level-2 Rowan; the author asked for "a variety of appropriate dungeon monsters")

All in the game's SRD list; each a named variant. Battles use to-hit and damage only (no drain, corrosion or resistances in the
engine): a foe's nature is told in the battle lines. Battle art: only the rat family is the game's own; the rest are CC0 stand-ins
until layer 4 (paid, priced first).

| SRD | Named | CR / XP | Where |
|---|---|---|---|
| zombie | the Risen | 1/4 / 50 | graveyard (two), Flooded Gallery |
| skeleton | Thornreach Dead | 1/4 / 50 | Ossuary, Galleries |
| giant-rat | giant rat | 1/8 / 25 | Flooded Gallery |
| stirge | Crypt Leech | 1/8 / 25 | everywhere, dark corners |
| giant-wolf-spider | Tomb Spider | 1/4 / 50 | robbed vaults |
| cultist | Choir Acolyte | 1/8 / 25 | robbed vaults |
| gray-ooze | Grave Ooze | 1/2 / 100 | Flooded Gallery (rare) |
| shadow | Ash Shade | 1/2 / 100 | Galleries of the Burning's dead (rare) |
| animated-armor | the Gate Warden | 1 / 200 | the iron gate (mini-boss, once) |
| cult-fanatic | the Gravecaller | 2 / 450 | the Bell Chamber (boss) |

**The dungeon (proposed 5 Dec, the author: "a larger dungeon, the size of a regular map. Diablo style ... lots of fights"):** three
levels: the Knight's Hall (crypt-f1, painted) -> the Catacombs (new, about 60 x 40, wings with encounter zones) -> the Bell Chamber
(crypt-f2, painted). Beat 6 grows into the Knight's Hall and the Catacombs; the order is unchanged. **Approved by the author, 5 Dec ("Yes to all"), with the wings and the foes.**

## The Catacombs: the plan (5 Dec, for the author's check)

60 x 39 cells: nine halls of 20 x 13 in a 3 x 3 grid, joined by two-cell openings (picture: board/designs/ch1-catacombs/catacombs-plan.png,
local). Each hall is painted as one room, the way the three rooms were; the seams fall in the thick walls between halls.

| # | Hall | Fights (encounter zone) | Special |
|---|---|---|---|
| 1 | Entry | - | the stair up to the Knight's Hall |
| 2 | Ossuary | Thornreach Dead | walls of bones |
| 3 | Galleries, north | Thornreach Dead | **the gate key in the Captain's tomb**, an Ash Shade guarding it (visible foe) |
| 4 | Flooded Gallery | the Risen, giant rats, Grave Ooze (rare) | loot in the water |
| 5 | Old Hesk chapel | none | safe room: heals (the `heal` script step); a sermon carved in the wall |
| 6 | Galleries, south | Ash Shades (rare), Crypt Leeches | tomb inscriptions (lore) |
| 7 | Robbed vaults | Choir Acolytes, Tomb Spiders | the acolytes' stash |
| 8 | Collapsed hall | Tomb Spiders, Crypt Leeches | - |
| 9 | Iron gate | - | **the Gate Warden** (mini-boss, visible) before the locked gate; the stair down to the Bell Chamber |

**The route:** hall 9 is reached only by the west and south (1-4-7-8-9); its gate is locked, and the key is in hall 3, on the other side
(1-2-3, or back through 5-6). So the player crosses the whole map once, Diablo style, and the chapel in the middle is the rest stop.

**One tool change (art machine, not engine):** paint_room.py draws only a doorway in the bottom wall; the halls need openings in any
wall. An optional `openings` list in the room spec (drawn in the plan and named in the prompt); the existing rooms do not use it.

## Layer 3 status (5 Dec)

Painted, $1.24 in all (18 Gemini calls): `tobin-lodge` p01, `crypt-f1` p02 (the Knight's Hall), `crypt-f2` p03 (the Bell Chamber, painted
with the Knight's Hall as its style picture), the nine Catacombs halls (`out/catacombs/cat-*`: p01, halls 3, 4, 8 p02). Previews,
local: board/designs/ch1-catacombs/. Hand touch-ups before marking: hall 3's west passage (painted as solid wall), the 2-5 passage (off
by a cell), daylight at the top of the Bell Chamber's stair. Next: the touch-ups; walk grid, doors, spots, zones and over layer marked
from each painting; the Thornwood plan for the author.

## Checkpoints for the author

Layer 1 (this beat sheet), layer 3 (each map), layer 5 (the words), layer 6 (balance), layer 8 (play). Layers 3-6 run side by side
once layer 1 is locked.

## Secrets and clues (A5, written 11 Dec from what was built)

Checklist step A5: about ten things to find; each one the story needs has three clues in three places. The chapter was built
before this list, so this is a record of what is in the game now, checked line by line against the compiled pack
(`cinderking/data/story/1.json`, and the Prologue's `P.json` for clues planted there); nothing here is new. A clue is a line the
player can actually see. Places are `map#spot` (or a person and where they stand); sources, shortened: LOOKS, CAT, TALKS, THORN =
`story/drafts/CH1-LOOKS.md`, `CH1-CATACOMBS.md`, `CH1-TALKS.md`, `CH1-THORNWOOD.md`; SCRIPT = `story/CHAPTER-1-SCRIPT.md`; Book 1,
2, 3, 8 = the Prologue's books (`story/BOOKS.md`); Book 10 = *Rites of the Night of Ash* on Tobin's shelf (`tobin-lodge#shelf`,
`story/drafts/BOOK-10-rites-of-the-night-of-ash.md`). Book 9, *The Thornwood Register*, is drafted but not on the shelf, so it
counts for nothing.

**Secrets (what the player can work out)**

| # | Secret | Clues in the game (where; source) | Count | Verdict |
|---|---|---|---|---|
| S1 | Somebody rang the bell on purpose, backwards, to wake the dead | Hollis after the night: "Bells don't ring themselves, lad. Not that one." (Brindlemere, Hollis; P.json); Hale: "The bell went, under the crypt. Three times." (`thornwood#hale`; SCRIPT sc. 2); Tobin: "Last night was not the Night of Ash. And it was not me." and his reply *The bell*: backwards "calls them instead of resting them" (`tobin-lodge#tobin`; SCRIPT sc. 3); Book 10 ch. 3, "never rung from the last stroke back to the first" (`tobin-lodge#shelf`); entering the Knight's Hall: "the bell, slow, one stroke at a time" (`crypt-f1`, trigger `ch1-knights-hall`; SCRIPT sc. 6). Paid off on entering the Bell Chamber (trigger `ch1-bell-chamber`) | 6 | 3+ clues |
| S2 | The dead climbed out by themselves; nobody dug them up | The lych-gate: "the earth's been turned. From underneath." (`thornwood`, trigger `ch1-lych-gate`); `thornwood#open-graves` "These weren't dug. They were climbed out of."; Hale: "the ground by the old stones started heaving" (`thornwood#hale`); `crypt-f1#coffin-1` "Not prised. Pushed.", `crypt-f1#coffin-2` "Nail marks on the inside of the lid", `crypt-f1#niches-e` "Broken open from the inside"; `crypt-f2#coffin-w`, `crypt-f2#coffin-e` (LOOKS) | 8 | 3+ clues |
| S3 | The Ashen Choir is behind it, and the ash-ring is its sign | Pella's crate "stamped with a ring of ash" (Prologue, `kettle-cellar#crates`, and its journal line; P.json); `catacombs#ash-ring` "Not a fire. A sign." (robbed vaults; LOOKS); `catacombs#stash` "People have been living down here. Living ones." (CAT); the acolytes: "The Choir is singing", "He hears every step you take" (`catacombs#aco-1`, `#aco-2`; CAT); `crypt-f2#candles` "Nobody lights black candles for Mother Hesk." (LOOKS); the Gravecaller: "The Choir sends its regards" (trigger `ch1-bell-chamber`); the ash-ring token on him, Rowan's line tying it to Pella's crate or the vaults' floor, and its item card (`crypt-f2#gravecaller`; SCRIPT sc. 8, `items.1.json`) | 8 | 3+ clues |
| S4 | The red rag points to the Redcaps of Gallows Heath (Chapter 2) | The red rag on the Gravecaller, "knotted like a band" (`crypt-f2#gravecaller`; SCRIPT sc. 8); its item card: "Highwaymen on the north road wear such rags, and so do the men who pay them." (`items.1.json`); Book 1 ch. 11 names the Redcaps of Gallows Heath, but says nothing of red (Prologue, `rowan-house#bookshelf`) | 2 | short: 2 (both in one place; Book 1 is a link by name only) |
| S5 | (dropped 12 Dec: the token is the lead) The founder's mark on the bell: its maker is unknown, and Highmarrow may know | `catacombs#plaques` "a glover, a bell-founder, a captain of the Night Watch" (LOOKS); Book 10 ch. 4: "Who cast it is not known" (`tobin-lodge#shelf`); Tobin at the bell after the fight: "A founder's mark" (`crypt-f2`, the Gravecaller's win; SCRIPT sc. 9); Maren: "If anyone can read that mark, it's Ilsabet Quill." (Brindlemere, Maren; SCRIPT sc. 10); two journal lines; Orwyn in the Prologue: the Loremistress of Highmarrow writes to him (P.json) | 6 | 3+ clues |
| S6 | The stone knight is the champion, a woman, with a piece of Winter's Tooth in her hands | Hollis's *Sir Cador*, the blade "snapped clean in three", and Rowan's thought "I wonder if those three pieces really exist" (Prologue, Hollis; P.json); Orwyn: "the champion was a woman" (Prologue, Orwyn); Pella's gran's carved knight "with a braid down her back" (Prologue, the Kettle); Maren's painting of the Waystation, a woman in armour on the well (Prologue, `maren-cottage#painting`); Book 1 ch. 6-7, the champion carried the sword out and it broke in three (`rowan-house#bookshelf`); Book 8 ch. 2, "a woman in armour rested three days" (`maren-cottage#bookshelf`); `crypt-f1#knight` "real iron in her hands, a broken blade", or, once the carving is known, "She has a braid, like Pella's carving." (LOOKS) | 8 | 3+ clues (all but the last planted in the Prologue) |
| S7 | Why Thornreach's dead lie at Thornwood: Hesk's carts, forty days; Brindlemere fed the survivors | Tobin's sermon, Tale 4, reply *Why are Thornreach's dead here?* (`tobin-lodge#tobin`; SCRIPT sc. 3, `story/TALES.md`); Book 1 ch. 8 and Book 2 ch. 10, the priests carried the dead to Thornwood (`rowan-house#bookshelf`); Book 8 ch. 2, "Fed at the village's doors: three hundred and forty" (`maren-cottage#bookshelf`); Book 10 ch. 2, forty strokes "once for each day the carts came" (`tobin-lodge#shelf`); entering the Catacombs: "It was built for a city." (trigger `ch1-catacombs`); `catacombs#niches-entry` "More of Thornreach", `catacombs#plaques` "All of the same year" (LOOKS) | 8 | 3+ clues |
| S8 | The bell, and the thorn-and-bell mark, are Thornreach's | `thornwood#old-headstone` "Only a bell is still sharp" and `catacombs#relief-bell` "The same bell as on the old headstone" (LOOKS); the first Risen's livery, "a thorn on it, and a bell" (`thornwood#risen-1`; THORN); the badges' "a tower and a bell" (`catacombs#badge-1..3`) and the Captain's Key card; Tobin: "Thornreach's funeral bell" (`tobin-lodge#tobin`); Book 10 ch. 4: "The bell came from Thornreach with the dead"; Book 3 ch. 3, *The Bell of Thornwood* (Prologue, `rowan-house#bookshelf`); `crypt-f2#bell` "Thornreach's bell, green with age" | 8 | 3+ clues |
| S9 | One family refused Hesk's rites (planted for Chapter 7, the Pale Lady's house) | Tobin's sermon: "Every family but one, and that one we do not name in Hesk's house." (`tobin-lodge#tobin`; SCRIPT sc. 3) | 1 | short: 1 |
| S10 | The Gravecaller woke the dead to reach the champion's tomb (story/LORE.md; Chapter 5 tells it) | Nothing in the game says so. The knight's tomb is on his road (`crypt-f1#knight`), and his "They are not yours to bury. They never were." (trigger `ch1-bell-chamber`) does not point at it | 0 | short: 0 |
| S11 | Rowan's father's wardens walked this road: their marks are still on it | `thornwood#notch-west` "Father cuts them just like that", `thornwood#notch-two`, `thornwood#three-stones` "Father's sign for water close by", `thornwood#road-grave` (one notch, head to the sunrise), `thornwood#waystone` (an eight) (LOOKS); Book 2 ch. 3, *Marks on the Road* (Prologue, `rowan-house#bookshelf`) | 6 | 3+ clues |
| S12 | Rowan's mother lies here, and the bell has no hold on her | `thornwood#mother-grave` "Whatever woke last night, it left her alone."; Tobin's reply *My mother's grave* (`tobin-lodge#tobin`; SCRIPT sc. 3); `tobin-lodge#ledger` "Elin, of Brindlemere. A fever." (LOOKS); the heather (`thornwood#heather`; THORN) and Tobin's word on it (TALKS) | 4 | 3+ clues |

**Things to find**

| # | Find | Clues in the game (where; source) | Count | Verdict |
|---|---|---|---|---|
| F1 | The crypt key (`thornwood#key`) | Hale: "It's down there in the grass somewhere, with them." (`thornwood#hale`); Tobin: "Hale dropped the crypt key among the old graves" and "Among the oldest stones, south of the path." (`tobin-lodge#tobin`); the journal line for stage 2 | 4 | 3+ clues |
| F2 | Hale's charm (`crypt-f1#charm`) | Hale's ask after the lamp and his follow-on "Did you see it down there?" (Hale; SCRIPT, TALKS); the journal line for stage 1 | 3 | 3+ clues (two places: Hale and the journal) |
| F3 | The Captain's Key (`catacombs#captains-tomb`, behind the Ash Shade at `#shade-n`) | The iron gate: "Locked. A captain's lock, the plaque says." (`catacombs` block `iron-gate`; `data/texts.json`); `catacombs#plaques` "a captain of the Night Watch"; the Ash Shade guarding the tomb, "colder than the stone" (CAT) | 3 | 3+ clues |
| F4 | The three Night Watch badges (`catacombs#badge-1`, `#badge-2`, `#badge-3`) | Orwyn: "The watch walked in threes" and "There's one more of that patrol somewhere" (Brindlemere, Orwyn; TALKS); the journal lines for stages 1-3. All come after the first badge; nothing points to the first | 4 | 3+ clues (none before the first) |
| F5 | The acolytes' stash (`catacombs#stash`: 15 gold, a draught) | The third acolyte: "Get away from our things!" (`catacombs#aco-3`; CAT) | 1 | short: 1 |
| F6 | Catacombs loot: `#loot-ossuary` (8 gold), `#loot-galleries` (5), `#loot-vaults` (studded leather), `#loot-flooded` (a draught), `#loot-collapsed` (6 gold, a draught) | None point to them | 0 | short: 0 |
| F7 | Bone-pile coins: `catacombs#bones-entry`, `#bones-ossuary` (10 gold each) | None point to them | 0 | short: 0 |

**Summary.** Twelve secrets, nine with three clues or more; short: S4 the red rag (2), S9 the family that refused (1), S10
why the Gravecaller came (0). Seven finds, four with three clues or more; short: F5 the stash (1), F6 the loot and F7 the
bone-pile coins (0); these are suggestions for the author, not changes made here.

## Open questions

Kept in one place: story/OPEN-QUESTIONS.md.

## Layer 6: balance (5 Dec, unsupervised; for the author's check)

Simulated with the engine's own battle rules (core/battle-rules.js: the hero strikes first, one attack each a round, a natural 20
doubles the dice), 4,000-6,000 fights per row, no potions. Rowan at the chapter's start: level 2, about 600 XP (the Prologue's
375 from looks and talks, 75 from quests, its fights), 20 HP, his father's rapier (+5, 1d8+3), leather and the oak shield (AC 15).
HP per level: 12, 20, 28, 36 (d10 average 6, CON +2).

| Foe | XP | Win at L2 | L3 | HP lost (L3) | Note |
|---|---|---|---|---|---|
| Risen (zombie) | 50 | 98% | 100% | 6 | |
| Thornreach Dead (skeleton) | 50 | 95% | 99% | 7 | |
| Giant Rat | 25 | 100% | 100% | 2 | |
| Crypt Leech (stirge) | 25 | 99% | 100% | 2 | |
| Tomb Spider | 50 | 99% | 100% | 4 | |
| Choir Acolyte (cultist) | 25 | 100% | 100% | 3 | |
| Grave Ooze | 100 | 99% | 100% | 6 | |
| Ash Shade (shadow) | 100 | 76% | 89% | 10 | rare, and the one before the Captain's tomb |
| **Gate Warden** | 200 | 52% | **75%** | 17 | SRD animated armour was 27% / 49% (AC 18, 33 HP): ours is AC 16, 28 HP |
| **Gravecaller** | 450 | 44% | **66%** | - | SRD cult fanatic was 91% / 98% (one dagger, 1d4+2): ours has 30 HP and one Bell-hammer, +5, 2d6; 82% at L4 |

Bosses sit in the game's band (won in 40-85% of fights without potions, tests/README.md); with the chapel's heal, the healing
draughts and the stash, a careful player wins both.

**The XP road:** the graveyard (two Risen, 100) and the chapter's looks and talks (about 60) -> level 3 (900) by the Catacombs; the
Ash Shade 100, the Gate Warden 200; random fights at about 0.07 a step in the six wings, about 20 fights on the one crossing the
route asks for (about 40 XP each, about 800) -> about 1,900 XP before the Gravecaller: level 3, 28 HP. After him (450) and Maren's
reward (300): about 2,650, level 4 at 2,700 within a few fights of Chapter 2.

**Encounters** (the Prologue's form: `map`, `zone`, `rate`, `foes` (repeats weight the draw), `backdrop`):

| Zone | Rate | Foes |
|---|---|---|
| ossuary | 0.07 | thornreach-dead x3, crypt-leech x2 |
| galleries-n | 0.07 | thornreach-dead x3, crypt-leech |
| flooded | 0.08 | risen x2, giant-rat x3, grave-ooze |
| galleries-s | 0.06 | crypt-leech x3, ash-shade |
| vaults | 0.07 | choir-acolyte x3, tomb-spider x2 |
| collapsed | 0.07 | tomb-spider x2, crypt-leech x2 |

All with backdrop `crypt` (new in data/backdrops.json); the graveyard's two Risen use `graveyard`.

**Loot (D2):**

| Where | What |
|---|---|
| The second Risen | a Thornreach penny (the Prologue's keepsake kind: a look, a sale) |
| The five bone piles (`loot-1`..`5`) | 8 gold; 5 gold; **studded leather armour** (AC 12 + DEX, one better than leather); a potion of healing; 6 gold |
| The acolytes' stash | 15 gold, a potion of healing |
| The Gravecaller | the ash-ring token, the red rag, 20 gold |
| Maren | 300 XP, 25 gold (quests.json, unchanged) |

About 79 gold in the chapter. Mabel's stock is unchanged: the shop has no "after a chapter" stock in its data, and nothing in
Chapter 1 needs a new ware (Hale's lamp is given; the Hesk charm is dropped: no effect to give it in the engine).

### Retuned after the keys play-through (5 Dec, E4)

Rowan comes out of the Prologue at level 1 with 266 XP, not level 2: the two Risen bring him to level 2, the Catacombs to level 3.
The encounter walks between the shrine and the Warden wear him down, and a lost fight sends him home to Brindlemere. Odds from the
engine's own `simulate` (core/battle-rules.js), Rowan +5 to hit, 1d8+3, AC 15:

| Foe | Change | Level 3, full HP | Level 3, 20 HP | Level 2, full HP |
|---|---|---|---|---|
| Gate Warden | HP 28 -> 22 | 85% | 67% | 67% |
| Gravecaller | HP 30 -> 26 | 74% | 54% | 54% |
| Ash Shade (the named fight before the Captain's key) | hit 2d6+2 -> 2d6 | 95% | 86% | 86% |

The Ash Shade and the Grave Ooze (1d6+1 and 2d6 acid) no longer come as random encounters; the galleries-s and flooded wings draw crypt
leeches and Thornreach dead instead. Healing: Tobin's cot (heals whole, every visit), Mother Hesk's shrine, and three healing
draughts found (the stash, the flooded wing, the collapsed wing).
