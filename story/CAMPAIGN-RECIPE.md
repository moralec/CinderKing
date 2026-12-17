# The campaign recipe: how every chapter is balanced (draft, 11 Dec, for the author)

The author, 11 Dec: "We can think of chapters as campaigns right? ... define locations, monsters of the right level, loot, expected
experience etc. We can follow a known approach to make our life easier."

Each chapter is one adventure. Its numbers follow the rules in the **System Reference Document 5.2.1** (the open 2025 rules, CC-BY 4.0),
read from the official PDF (https://www.dndbeyond.com/srd) on 11 Dec. Where the SRD is silent, this page says so and gives our own
rule. Nothing here changes the game yet; the numbers for Chapters 2-8 are proposals.

## What the SRD 5.2.1 gives us, and what it doesn't

| Need | In the SRD 5.2.1? | Where |
|---|---|---|
| XP needed per level | Yes (the same table as our `rules.json` `level_xp`) | Character Creation, Character Advancement |
| Tiers of play | Yes, as descriptions only ("these tiers don't have any rules associated with them") | Character Creation |
| How hard a fight is: an XP budget by level | **Yes** | Gameplay Toolbox, Combat Encounters |
| How many fights between rests (the "adventuring day") | No (that was the 2014 guide, not open) | - our rule below |
| Gold and treasure tables by monster CR (hoards) | No (only in the full guide, not open) | - our rule below |
| What a hero should own by a level | **Yes**, indirectly: the starting kit for a hero who begins at a higher level | Character Creation, Starting Equipment at Higher Levels |
| Magic item rarity and price | **Yes** | Magic Items, Magic Item Rarities and Values |

## Step 1: the chapter's level band

A chapter has a start level and an end level. Rowan should reach the end level around the chapter's boss, or with its reward.

**The tiers (SRD):** tier 1 = levels 1-4 ("the threats they face usually pose a danger to local farmsteads or villages"); tier 2 =
5-10 ("dangers that threaten cities and kingdoms"); tier 3 = 11-16 ("threats to whole regions"); tier 4 = 17-20 ("the fate of the
world"). Our story climbs the same way: a village crypt, then a city and the coast, then a dragon.

**XP per level (SRD, = our rules.json):** 2: 300, 3: 900, 4: 2,700, 5: 6,500, 6: 14,000, 7: 23,000, 8: 34,000, 9: 48,000,
10: 64,000, 11: 85,000, 12: 100,000.

**The bands (set by the author on 11 Dec 2026, as proposed):**

| Part | Start | End | Tier | XP to earn in the chapter |
|---|---|---|---|---|
| Prologue | 1 | 1 (about 270 XP) | 1 | ~270 (as played) |
| 1 The Restless Crypt | 1 | 3 (about 2,300 XP) | 1 | ~2,000 (as planned) |
| 2 The Ash-Ring Trail | 3 | 5 | 1 -> 2 | ~4,200 |
| 3 Salt and Shadow | 5 | 6 | 2 | ~7,500 |
| 4 The Drowned Shrine | 6 | 7 | 2 | ~9,000 |
| 5 The Dwarven Road | 7 | 8 | 2 | ~11,000 |
| 6 Winter's Tooth | 8 | 9 | 2 | ~14,000 |
| 7 The Ashen Choir | 9 | 10 | 2 | ~16,000 |
| 8 The Cinder King | 10 | 11 | 2 -> 3 | ~21,000 |

One level a chapter keeps each chapter's foes new without leaving Rowan behind. Ending at 10-11 keeps the dragon a tier-3 fight for a
hero who has just reached tier 3.

## Step 2: each fight's budget (SRD, the main tool)

The SRD's method: pick a difficulty, read the **XP Budget per Character** for the hero's level, multiply by the number of heroes, and
add foes until their XP fills the budget without going over. **Rowan fights alone, so the budget is the table's number times one.**
The SRD's own scale: one monster whose CR equals the party's level is a *Low* fight for **four** heroes. For one hero the budget is a
quarter of that, so Rowan's fair foes sit well below his level.

| Level | Low | Moderate | High |
|---|---|---|---|
| 1 | 50 | 75 | 100 |
| 2 | 100 | 150 | 200 |
| 3 | 150 | 225 | 400 |
| 4 | 250 | 375 | 500 |
| 5 | 500 | 750 | 1,100 |
| 6 | 600 | 1,000 | 1,400 |
| 7 | 750 | 1,300 | 1,700 |
| 8 | 1,000 | 1,700 | 2,100 |
| 9 | 1,300 | 2,000 | 2,600 |
| 10 | 1,600 | 2,300 | 3,100 |
| 11 | 1,900 | 2,900 | 4,100 |
| 12 | 2,200 | 3,700 | 4,700 |

The SRD's meaning of each: **Low**, "one or two scary moments ... should emerge victorious", perhaps using a healing resource;
**Moderate**, "absent healing and other resources ... could go badly"; **High**, "could be lethal ... smart tactics, quick
thinking, and maybe even a little luck".

**Our rule for a chapter's fights:**

| Kind of fight | Budget | Checked by |
|---|---|---|
| Wandering (random) fights | at or under **Low** at the chapter's start level | the budget |
| Named fights (a guard, a mini-boss) | **Moderate** at the level Rowan has when he gets there | the budget, then the engine's `simulate` |
| The chapter's boss | **High** at the level Rowan has when he gets there; a little over is allowed for the finale | `simulate`: won in 40-85% of fights without potions (tests/README.md's band) |

The SRD's own warnings we keep: a foe whose CR is above Rowan's level "might deal enough damage with a single action" to kill him;
leave out foes with features he "can't easily overcome" at his level; more than two foes per hero needs fragile ones.

## Step 3: fights between rests (our rule; the SRD is silent)

The SRD 5.2.1 gives no "adventuring day". Ours: a dungeon floor or a wild area between two healing places (a bed, a shrine, a cot)
holds **about 6-10 wandering fights on the route the story asks for**, plus its named fights, and at least **one healing draught**
found on the way. The boss always has a healing place before its door. The engine's `simulate` checks that Rowan reaches the boss
with HP left on that route.

## Step 4: loot and gold (our rule, anchored on the SRD)

The SRD 5.2.1 has no treasure tables. It does say what a hero who *starts* at a higher level should own (Starting Equipment at
Higher Levels): levels 2-4, normal kit and 1 Common magic item; levels 5-10, 500 GP + 1d10 x 25 GP (about 640 GP) and 1 Common +
1 Uncommon; levels 11-16, 5,000 GP + 1d10 x 250 GP (about 6,400 GP) and 2 Common, 3 Uncommon, 1 Rare.

**Our rule:** a chapter that ends at level N leaves Rowan with about the wealth the SRD gives a hero starting at level N: gold he has
earned (spent or not) plus the items he has found.

| By the end of | Gold earned so far (about) | Magic items so far |
|---|---|---|
| The Prologue (level 1) | about 40, and his father's kit | none |
| Chapter 1 (level 3-4) | 100-150 | 1 Common (a potion counts) |
| Chapter 2 (level 5) | 650 | + 1 Uncommon |
| Chapter 4 (level 7) | 2,500 | + 1 Uncommon |
| Chapter 6 (level 9) | 4,500 | + 1 Uncommon, 1 Rare at most |
| Chapter 8 (level 11) | 6,500 | 2 Common, 3 Uncommon, 1 Rare |

**Item prices (SRD):** Common 100 GP, Uncommon 400 GP, Rare 4,000 GP, Very Rare 40,000 GP; a consumable (other than a scroll) is half;
a magic weapon or armour adds the plain item's price. Mabel's and later shops price magic by this. A boss carries the chapter's best
find. About half the chapter's gold comes from the quest reward, half from the dungeon.

## Step 5: the chapter sheet

Every chapter's plan (CHAPTER-N-PLAN.md) gets one table filled in before its maps are built:

| Field | Example: Chapter 1 as planned |
|---|---|
| Level band | 1 -> 3 (about 2,300 XP; level 4 is at 2,700) |
| XP: fights / looks and talks / quests | ~1,650 / ~60 / 300 |
| Wandering foes (XP each) and the Low budget | pop-ups 25-50 (giant rat, crypt leech, tomb spider, Thornreach dead) and Thornwood's wild 10-50, vs Low 50 at level 1: in budget. Foes in sight 25-50 (acolyte, Thornreach dead, Risen) vs Low 100 at level 2: in budget (checked 11 Dec) |
| Named fights | Ash Shade 100 (Low at level 2-3); the Gate Warden 700, 45 HP: **over High** at level 3 (400) by XP, so he is the chapter's first boss and judged by `simulate`: 54%, 62% in studded leather, inside the 40-85% band |
| Boss | Gravecaller 450 vs High 400 at level 3: **a little over**, as a finale may be; simulate 74-79% |
| The sneak road (L7) | a player who slips past every foe he can still meets the two Thornreach dead at the Warden's door (100 XP; the door is one cell wide and they come at him): about 900 XP, level 3, for the Warden (54%) |
| Rests | the cot, the shrine; 3 healing draughts |
| Gold | ~99 + Maren's 25 = ~124: inside the band (100-150); two bone-pile finds in the Catacombs, 10 each, added 11 Dec (L4) |
| Magic items | potions of healing only: in the band (Common) |

**The Prologue's sheet** (measured 11 Dec from cinderking/data/story/P.json and the kept save tests/saves/P-8-end.json):

| Field | The Prologue |
|---|---|
| Level band | 1 -> 1 (266 XP at the end; level 2 is at 300) |
| XP: fights / looks and talks / quests | the wheat field and the cellar rats (10-25 each), the Ham Thief 50; the rest from firsts, talks and the four quests: 266 in all |
| Wandering foes (XP each) and the Low budget | rat 10, fox 10, stray dog 25, at rate 0.11 in the wheat, vs Low 50 at level 1: in budget |
| Named fights | the Ham Thief (a giant rat, 50 XP, 12 HP) in the Kettle's cellar: Low at level 1 (50), under Moderate (75), a gentle first named fight |
| Boss | none (a prologue) |
| Rests | home, the Brass Kettle |
| Gold | 40 at the end, with his father's rapier, leather and the oak shield |
| Magic items | none; healing draughts only |

## The fan methods we borrow (11 Dec)

The SRD's gaps, filled from well-known community writing. **Licences:** Sly Flourish's site is CC BY-NC 4.0 (not for a game that is
sold); the others are copyrighted. So we take the **ideas** and re-derive our own numbers; no fan text goes into the game. The one
table we could reuse word for word is the White Box SRD's (CC BY-SA 4.0), and we don't need it.

| Method | Who, where | What we take |
|---|---|---|
| **The Lazy DM's 8 steps** | Mike Shea (Sly Flourish), slyflourish.com/eight_steps_2023.html | The prep order: the hero, a strong start, possible scenes, secrets and clues, fantastic locations (1-3 features where a set fight happens), people, foes, treasure. It is the spine of the checklist |
| **Ten secrets and clues** | the same | Each chapter hides about ten secrets (lore, a past link, a hint at the next chapter), each one findable in more than one place |
| **The Three Clue Rule** | Justin Alexander (The Alexandrian), thealexandrian.net/wordpress/1118 | Anything Rowan *must* work out has at least three clues: a look, a talk, a book or a find. A missed look never stalls the story |
| **Node-based design** | the same, parts 1 and 3 | Places, people and events are nodes; clues point between them. A chapter opens two or three leads, not one corridor |
| **Jaquaying (loops)** | the same, thealexandrian.net/wordpress/13085 | Dungeons have loops, a second way round and a shortcut back to the rest spot; no long dead-end corridors |
| **The 5 Room Dungeon** | Johnn Four, roleplayingtips.com/5-room-dungeons | A dungeon's five beats: guardian at the entrance; a puzzle or a talk; a setback that drains him; the climax; the reward or a twist. Chapter 1's Catacombs already fit (Gate Warden, the stone knight, the Ash Shade, the Gravecaller, the ash-ring token) |
| **The shape of an adventure** | The Angry GM, theangrygm.com/the-shape-of-adventure | A motivation at the start, an end with at least two possible outcomes (even small: who keeps the token, who is told) |
| **One-on-one combat** | Sly Flourish, slyflourish.com/balancing_combat_for_one_on_one.html | For one hero: at levels 2-4, one foe of CR about a quarter of his level; at 5 and up, one foe of CR about half his level (or two foes of a quarter). Trim a big foe's HP and its hit so it can't drop him in two blows; strip legendary and lair actions; soften "lose your turn" effects; cover his gaps with potions. **This agrees with the SRD budget above** |
| **Encounters per rest** | Sly Flourish, how_many_encounters_per_day and handling_rests | The old "6-8 a day" is what a party *can* take, not a target. Rests are havens set by the story, "like the sparkly save point in a Final Fantasy game": the cot, the shrine, the inn |
| **Treasure parcels** | Sly Flourish, lazy_treasure_parcels.html | Treasure comes in parcels: tier 1 about 400 gp of coin and valuables, two consumables and one uncommon item, for a whole party, every session or two. A sanity check on Step 4, not our table |
| **Wealth by level** | EN World, "Deconstructing 5e: typical wealth by level" (2015) | The 2014 guide's hoards per character, without magic: about 420 gp by level 4, 560 by 5, 4,500 by 6. Our Step 4 table sits close to it |
| **Boss-first pacing** | R. DellaFave, "Balancing turn-based RPGs" (Envato Tuts+, 2013) | Fix each boss's fight length and the expected level at its door first; size the wandering fights to fit; quests and hard foes give more XP than trash so nobody needs to grind |
| **Level curves** | M. Han-Tani, Angeline Era devlog 003 | Fights under level are much harder, over level only a little easier; grinding is "a strategy, but not the strategy" |
| **Shop prices from a curve** | M. Yaney, "Actually build a game economy" part 2 | Price targets by level first, then gold per drop = gold needed in the level / drops in the level. Mabel and later shops follow Step 4 this way |

**Chapter 1 by the one-on-one guide:** wandering foes CR 1/8-1/4 at level 2-3 (in it); the Gate Warden CR 1 at level 3 (a little over
0.75: right for a named fight); the Gravecaller CR 2 (over: the finale, already trimmed to 26 HP on 5 Dec, as the guide advises).

The step-by-step checklist that uses all of this: `story/CHAPTER-CHECKLIST.md`.

## Next, if the author agrees

1. The author sets the level bands (Step 1). Done 11 Dec 2026.
2. A check in `engine/test/data-check.mjs`: for each chapter, sum the XP and gold its data gives and compare each fight's foes with
   the budget for the chapter's level band. Out of budget fails, unless the fight is marked as the finale.
3. The credit below goes into `cinderking/data/srd/ATTRIBUTION.md` and the game's credits when the first SRD 5.2.1 number enters the
   game's data or its checks.

## Attribution (required by the SRD 5.2.1, word for word)

This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at
https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available
at https://creativecommons.org/licenses/by/4.0/legalcode.
