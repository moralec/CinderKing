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

**Proposed bands (for the author to set):**

| Part | Start | End | Tier | XP to earn in the chapter |
|---|---|---|---|---|
| Prologue | 1 | 1 (about 270 XP) | 1 | ~270 (as played) |
| 1 The Restless Crypt | 1 | 3 (about 2,300 XP) | 1 | ~2,000 (as planned) |
| 2 The Bell's Maker | 3 | 5 | 1 -> 2 | ~4,200 |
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
| Wandering foes (XP each) and the Low budget | 25-50 vs Low 50 (level 1) to 150 (level 3): in budget |
| Named fights | Ash Shade 100 (under Low at level 3); Gate Warden 200 (Moderate at level 3: 225) |
| Boss | Gravecaller 450 vs High 400 at level 3: **a little over**, as a finale may be; simulate 74% |
| Rests | the cot, the shrine; 3 healing draughts |
| Gold | ~79 + Maren's 25 = ~104: at the bottom of the band |
| Magic items | potions of healing only: in the band (Common) |

## Next, if the author agrees

1. The author sets the level bands (Step 1).
2. A check in `engine/test/data-check.mjs`: for each chapter, sum the XP and gold its data gives and compare each fight's foes with
   the budget for the chapter's level band. Out of budget fails, unless the fight is marked as the finale.
3. The credit below goes into `cinderking/data/srd/ATTRIBUTION.md` and the game's credits when the first SRD 5.2.1 number enters the
   game's data or its checks.

## Attribution (required by the SRD 5.2.1, word for word)

This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at
https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available
at https://creativecommons.org/licenses/by/4.0/legalcode.
