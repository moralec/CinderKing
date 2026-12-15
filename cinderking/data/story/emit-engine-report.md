# Engine emit of chapter 1

- Sheet: `story/sheets/1.json` (sheet 3); script: `story/CHAPTER-1-SCRIPT.md`
- Game folder (the cast, items, monsters, covers; the packs listed): `/home/moralec/Work/CinderKing/cinderking`; quests: `story/quests.json` (6 declared)
- Schema (what the engine understands): `engine/core/schema.json`
- Map exports: beekeeper-cottage: data/maps/beekeeper-cottage.tmj; brass-kettle: data/maps/brass-kettle.tmj; brindlemere: data/maps/brindlemere.tmj; catacombs: data/maps/catacombs.tmj; chapel: data/maps/chapel.tmj; crypt-f1: data/maps/crypt-f1.tmj; crypt-f2: data/maps/crypt-f2.tmj; fenn-store: data/maps/fenn-store.tmj; hale-hut: data/maps/hale-hut.tmj; kettle-cellar: data/maps/kettle-cellar.tmj; maren-cottage: data/maps/maren-cottage.tmj; old-hollis-hut: data/maps/old-hollis-hut.tmj; orwyn-house: data/maps/orwyn-house.tmj; rowan-house: data/maps/rowan-house.tmj; sunken-room: data/maps/sunken-room.tmj; thornwood: data/maps/thornwood.tmj; tobin-lodge: data/maps/tobin-lodge.tmj
- Outputs: `1.json` (the pack, A4), `items.1.json` (the chapter's new items, A5)

**Result: emitted.** flags 57, start 0, places 19, talks 20, things 73, scenes 0, triggers 23, quests 2, journal 14, gates 5, locks 0, doors 0, lights 4, sounds 11, spoken 2, patches 3, encounters 10, texts 1; books 1, chapters 4; 300 player strings, every one a quote (of the script or story/PROLOGUE-SCRIPT.md, story/drafts/BOOK-10-rites-of-the-night-of-ash.md) or declared new.

## Errors

(none)

## What each scene became

- **Scene 0**: the object lodge-cot at tobin-lodge#cot: heals (full) while chapter-1; the person tw-risen-1 at thornwood#risen-1: wanders risen-graves-1, comes at the hero within 3 steps, the fight with risen; won, beaten-tw-risen-1; the person tw-risen-2 at thornwood#risen-2: wanders risen-graves-2, comes at the hero within 3 steps, the fight with risen; won, beaten-tw-risen-2; the object tw-heather at thornwood#heather: a find (0 gold, heather), once; the object cat-shade-n at catacombs#shade-n: in plain sight, the fight with ash-shade; won, beaten-cat-shade-n; the object cat-captains-tomb at catacombs#captains-tomb: a find (0 gold, captains-key), once; the object cat-warden at catacombs#warden: in plain sight, the fight with gate-warden; won, beaten-cat-warden; the object cat-stash at catacombs#stash: a find (15 gold, healing-draught, votive-candle), once; the object cat-loot-ossuary at catacombs#loot-ossuary: a find (8 gold, no items), once; the object cat-loot-galleries at catacombs#loot-galleries: a find (5 gold, no items), once; the object cat-loot-vaults at catacombs#loot-vaults: a find (0 gold, studded-leather-armor), once; the object cat-loot-flooded at catacombs#loot-flooded: a find (0 gold, healing-draught), once; the object cat-loot-collapsed at catacombs#loot-collapsed: a find (6 gold, healing-draught), once; the object cat-bones-entry at catacombs#bones-entry: a find (10 gold, no items), once; the object cat-bones-ossuary at catacombs#bones-ossuary: a find (10 gold, no items), once; the person cat-dead-oss-w at catacombs#dead-oss-w: wanders walk-oss-w, comes at the hero within 3 steps, the fight with thornreach-dead; won, beaten-cat-dead-oss-w; the person cat-dead-oss-e at catacombs#dead-oss-e: wanders walk-oss-e, comes at the hero within 3 steps, the fight with thornreach-dead; won, beaten-cat-dead-oss-e; the person cat-dead-gn at catacombs#dead-gn: wanders walk-gn, comes at the hero within 3 steps, the fight with thornreach-dead; won, beaten-cat-dead-gn; the person cat-dead-gs-e at catacombs#dead-gs-e: wanders walk-gs-e, comes at the hero within 3 steps, the fight with thornreach-dead; won, beaten-cat-dead-gs-e; the person cat-dead-gs-w at catacombs#dead-gs-w: wanders walk-gs-w, comes at the hero within 3 steps, the fight with thornreach-dead; won, beaten-cat-dead-gs-w; the person cat-risen-col at catacombs#risen-col: wanders walk-col, comes at the hero within 3 steps, the fight with risen; won, beaten-cat-risen-col; the person cat-aco-1 at catacombs#aco-1: wanders walk-camp, comes at the hero within 3 steps, the fight with choir-acolyte; won, beaten-cat-aco-1; the person cat-aco-2 at catacombs#aco-2: wanders walk-camp, comes at the hero within 3 steps, the fight with choir-acolyte; won, beaten-cat-aco-2; the person cat-aco-3 at catacombs#aco-3: wanders walk-stash, comes at the hero within 3 steps, the fight with choir-acolyte; won, beaten-cat-aco-3; the person cat-dead-hall at catacombs#dead-hall: wanders walk-hall, comes at the hero within 3 steps, the fight with thornreach-dead; won, beaten-cat-dead-hall; the person cat-dead-hall-2 at catacombs#dead-hall-2: wanders walk-hall, comes at the hero within 3 steps, the fight with thornreach-dead; won, beaten-cat-dead-hall-2; the object cat-shaft at catacombs#shaft: climbs to sunken-room#foot with rope-hempen-50-feet; the object cat-alcove-flooded at catacombs#alcove-flooded: a find in the dark (12 gold, no items), with the lantern or a torch; the object cat-alcove-vaults at catacombs#alcove-vaults: a find in the dark (0 gold, potion-of-healing), with the lantern or a torch; the object cat-alcove-ossuary at catacombs#alcove-ossuary: a find in the dark (15 gold, votive-candle), with the lantern or a torch; the object bell-dead-1 at crypt-f2#dead-1: the picture foes:kneeling-dead while stage:the-restless-crypt:4; the object bell-dead-2 at crypt-f2#dead-2: the picture foes:kneeling-dead while stage:the-restless-crypt:4; the object bell-dead-3 at crypt-f2#dead-3: the picture foes:kneeling-dead while stage:the-restless-crypt:4; the object bell-dead-4 at crypt-f2#dead-4: the picture foes:kneeling-dead while stage:the-restless-crypt:4; the trigger sunk-enter: the hero's thought on entering sunken-room from catacombs while chapter-1; the object sunk-coffin at sunken-room#coffin: a find (20 gold, thornreach-penny), once; the shelf lodge-shelf at tobin-lodge#shelf: book-rites-of-the-night-of-ash; the trigger ch1-thornwood (enter thornwood from None, when chapter-1); the trigger approach-hale (reach thornwood from None, when stage:the-restless-crypt:1-2); the trigger ch1-hale-lamp (reach thornwood from None, when ['stage:the-restless-crypt:3', 'not:hale-lamp']); the trigger ch1-crypt-dark (reach thornwood from None, when ['stage:the-restless-crypt:3', 'not:hale-lamp']); the trigger ch1-crypt-open (reach thornwood from None, when ['stage:the-restless-crypt:3', 'hale-lamp']); the trigger ch1-knights-hall (enter crypt-f1 from None, when chapter-1); the trigger ch1-catacombs (enter catacombs from None, when chapter-1); the trigger ch1-bell-chamber (enter crypt-f2 from None, when stage:the-restless-crypt:4); the trigger ch1-dead-laid (won None from None, when None); the trigger ch1-hale-lamp-back (reach thornwood from None, when ['tobin-at-bell', 'has:hales-lamp']); gates: road-west until chapter-1, road-north until chapter-1-done, road-north until chapter-2, road-east until chapter-2, road-south until chapter-2; mabel-fenn: the answer [Let me see your wares]; mabel-fenn: the answer [I've things to sell]; mabel-fenn: the answer [Bye, Mabel]; brother-tobin: notices laid-heather; orwyn: notices stage:watch-badges:1; orwyn: notices stage:watch-badges:2; the patch alcove-flooded-lit on catacombs shows while found-cat-alcove-flooded; the patch alcove-vaults-lit on catacombs shows while found-cat-alcove-vaults; the patch alcove-ossuary-lit on catacombs shows while found-cat-alcove-ossuary; the pack's start script: []
- **Scene 2**: the object tw-mother-grave (3 states; it needs heather) at thornwood#mother-grave
- **Scene 3**: brother-tobin's talk at stage:the-restless-crypt:1 (advance); the object gravecaller at crypt-f2#gravecaller: A starts the fight with gravecaller ({'new': 'the Gravecaller'}); winning advances the-restless-crypt
- **Scene 4**: the object crypt-key at thornwood#key (advance, note, count line)
- **Scene 5**: hale's talk at stage:hales-charm:0 (advance); hale's talk at stage:hales-charm:2 (done); the object hales-charm at crypt-f1#charm (advance, note, count line)
- **Scene 7**: the object watch-badge-1 at catacombs#badge-1 (advance, note, count line); the object watch-badge-2 at catacombs#badge-2 (advance, note, count line); the object watch-badge-3 at catacombs#badge-3 (advance, note, count line); encounters: catacombs zone pop-bones-entry, when armed, rate 0.12, foes ['giant-rat']; encounters: catacombs zone pop-bones-ossuary, when armed, rate 0.12, foes ['giant-rat']; encounters: catacombs zone pop-hole, when armed, rate 0.12, foes ['giant-rat']; encounters: catacombs zone pop-water, when armed, rate 0.12, foes ['crypt-leech']; encounters: catacombs zone pop-grave-flooded, when armed, rate 0.12, foes ['thornreach-dead']; encounters: catacombs zone pop-grave-vaults, when armed, rate 0.12, foes ['thornreach-dead']; encounters: catacombs zone pop-grave-gs, when armed, rate 0.12, foes ['thornreach-dead']; encounters: catacombs zone pop-web-sw, when armed, rate 0.12, foes ['tomb-spider']; encounters: catacombs zone pop-web-ne, when armed, rate 0.12, foes ['tomb-spider']; encounters: thornwood zone wild, when armed, rate 0.05, foes ['wolf', 'wolf', 'giant-wolf-spider', 'stirge', 'fox']
- **Scene 8**: the journal line when ['stage:the-restless-crypt:5', 'tobin-at-bell']
- **Scene 10**: elder-maren's talk at stage:the-restless-crypt:5 (done); orwyn's talk at stage:watch-badges:3 (done)

## Notes (the sheet's `notes`: what its setup assumes, and what the pack cannot carry yet)

- Written unsupervised on 5 Dec (the author: "Continue in a loop unsupervised"): every word is for his review (story/CHAPTER-1-STEPS.md, For the author).

## Kept saves (the lost-id check)

- 8 kept save(s) of /home/moralec/Work/CinderKing/tests/saves checked against the packs 1 (this compile), P (data/story/P.json): 199 ids, 0 lost

## Gaps

(none)

## Warnings

- library: story/drafts/CH1-LOOKS.md has a sign `tw-pond` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `tw-open-graves` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `tw-old-headstone` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `tw-yew` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `tw-waystone` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `tw-road-grave` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `tw-three-stones` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `tw-notch-west` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `tw-notch-two` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `tw-lych-sheaf` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `tw-crypt-sheaf` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `tw-ruined-chapel` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `tw-chapel-window` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `tw-chapel-side-window` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `tw-chapel-stone` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `lodge-hearth` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `lodge-ledger` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `lodge-shelf` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `lodge-spades` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `f1-knight` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `f1-niches-w` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `f1-niches-e` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `f1-offerings` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `f1-coffin-1` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `f1-coffin-2` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `cat-niches-entry` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `cat-ossuary-wall` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `cat-relief-bell` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `cat-pool-edge` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `cat-plaques` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `cat-plinth` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `cat-panel` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `cat-ash-ring` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `f2-relief` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `f2-candles` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `f2-coffin-w` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `f2-coffin-e` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `f2-bell` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `hale-hearth` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `hale-pegs` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `hale-table` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `hale-bed` the setup places nowhere: not written
- library: story/drafts/CH1-LOOKS.md has a sign `hale-axe` the setup places nowhere: not written
- looks: story/drafts/CH1-LOOKS.md has a sign `lodge-shelf` the setup places nowhere: not written

## By the old game's box (warnings only: the engine's box is wider; design compiler-any-game, RD4)

- scenes[1].people.brother-tobin.talks[3].replies[1]: by the old game's box the reply "Why are Thornreach's dead here?" is too long (31 letters, it holds 29)
- people.hale.talk[0](stage:the-restless-crypt:1).replies[1](Where's Brother Tobin?).pages[0]: by the old game's box it fits only without the face: "In the lodge. One of them got his arm. He sent me for help and I... climbed a tree instead."
- people.hale.talk[0](stage:the-restless-crypt:1).replies[2](What happened?).pages[1]: by the old game's box it fits only without the face: "I ran. I had the crypt key on my belt, and now I haven't. It's down there in the grass somewhere, with them."
- people.brother-tobin.talk[3](stage:the-restless-crypt:2).greet[0]: by the old game's box it is too tall even without the face (5 rows, 5 replies): "Among the oldest stones, south of the path. Hale runs like a hare, but never far."; split: ['Among the oldest stones, south of the path.', 'Hale runs like a hare, but never far.']
- people.brother-tobin.talk[3](stage:the-restless-crypt:2).replies[0](The bell).pages[2]: by the old game's box it is too tall even without the face (8 rows, 5 replies): "Backwards, from the last stroke to the first, it calls them instead of resting them. My order teaches it. I always took it for a tale to frighten novices."; split: ['Backwards, from the last stroke to the first, it calls them instead of resting them. My order teaches it.', 'I always took it for a tale to frighten novices.']
- people.brother-tobin.talk[3](stage:the-restless-crypt:2).replies[2](My mother's grave).pages[1]: by the old game's box it is too tall even without the face (6 rows, 5 replies): "The bell has no hold on her. It only knows Thornreach's dead. She's Brindlemere's, and Hesk's, and yours."; split: ["The bell has no hold on her. It only knows Thornreach's dead.", "She's Brindlemere's, and Hesk's, and yours."]
- people.brother-tobin.talk[3](stage:the-restless-crypt:2).replies[3](Your arm).pages[0]: by the old game's box it fits only without the face: "Mother Hesk will mend it, given a fortnight and a good deal of complaining."

## New text (for the author)

- scenes[0].items.heather.name: "Wild Heather"
- scenes[0].gates[0].exits.road-west: "The road home. Not yet."
- scenes[0].gates[1].exits.road-north: "Highmarrow is days up that road. Not with the dead walking behind me."
- scenes[0].gates[2].exits.road-north: "North to Highmarrow, past the old trees: Chapter 2. It is still being written, so for now the story stops here."
- scenes[0].gates[2].exits.road-east: "The old road runs on east, out to the open downs. Too far for one day."
- scenes[0].gates[2].exits.road-south: "Down there the leaves are already turning. Autumn Hollow. Another day."
- scenes[3].items.hales-lamp.name: "Hale's Lamp"
- scenes[4].items.captains-key.name: "The Captain's Key"
- scenes[5].items.ash-ring-token.name: "Ash-ring Token"
- scenes[5].items.red-rag.name: "Red Rag"
- story/quests.json: hales-charm.name: "Hale's Charm"
- story/quests.json: watch-badges.name: "The Night Watch Badges"
- things.lodge-cot.look[0]: "A narrow cot and a wheat sheaf hung over it. Mother Hesk watches Brother Tobin sleep."
- things.tw-risen-1.look[0]: "It's wearing livery. Rotten through, but there's a thorn on it, and a bell."
- things.tw-risen-2.look[0]: "Another. This one still has a ring on its finger bone."
- things.tw-heather.look[0]: "Heather, growing wild against the wall. Mother liked it better than roses. She said roses gave themselves airs."
- things.cat-shade-n.look[0]: "The air round that shadow is colder than the stone."
- things.cat-captains-tomb.look[0]: "A captain's tomb, the lid ajar. A key on a chain round the bones' neck. Sorry, Captain."
- things.cat-warden.look[0]: "A suit of armour, and no one inside it. It turned its helm when I moved."
- things.cat-stash.look[0]: "A cold fire, bedrolls, a stewpot. People have been living down here. Living ones."
- things.cat-loot-ossuary.look[0]: "A purse, still tied to a belt that has nothing left to hold up."
- things.cat-loot-galleries.look[0]: "Somebody's last supper: a heel of bread gone to stone, and a silver spoon."
- things.cat-loot-vaults.look[0]: "A soldier's kit. The buckles are good brass."
- things.cat-loot-flooded.look[0]: "A little bottle in a bony fist."
- things.cat-loot-collapsed.look[0]: "Coins in the mud, as if someone dropped them running."
- things.cat-bones-entry.look[0]: "Something shines in the bone pile. Old coins. Nobody's coming back for them."
- things.cat-bones-ossuary.look[0]: "A rats' nest in the skulls. There's money in it, all chewed round the edges."
- things.cat-dead-oss-w.look[0]: "Bones, walking. There's Thornreach red on the rags."
- things.cat-dead-oss-e.look[0]: "Another one. It drags its foot like it still hurts."
- things.cat-dead-gn.look[0]: "This one still has a soldier's belt on."
- things.cat-dead-gs-e.look[0]: "Its jaw keeps moving. Nothing comes out."
- things.cat-dead-gs-w.look[0]: "They don't stop, do they."
- things.cat-risen-col.look[0]: "A Risen, down here too. It smells of wet earth."
- talks.cat-aco-1.says: "You've no business down here, boy. The Choir is singing."
- talks.cat-aco-2.says: "He hears every step you take. So do we."
- talks.cat-aco-3.says: "Get away from our things!"
- things.cat-dead-hall.look[0]: "One more, right by the door. Like it's keeping watch."
- things.cat-dead-hall-2.look[0]: "Two of them. Whatever's in there, they're guarding it."
- things.cat-shaft.ask: "Tie the rope and climb down?"
- things.cat-shaft.dark: "Too far down to jump. Something shines at the bottom."
- things.cat-alcove-flooded.look[0]: "A dry shelf above the water. Someone hid a purse up here."
- things.cat-alcove-flooded.dark: "Black as pitch in there. The lamp doesn't reach."
- things.cat-alcove-flooded.torch: "Light a torch?"
- things.cat-alcove-flooded.lantern: "Hold the lantern up to it?"
- things.cat-alcove-vaults.look[0]: "Old wine jars, and a potion behind them. Still sealed."
- things.cat-alcove-vaults.dark: "This one goes back further than the others. I can't see the end."
- things.cat-alcove-vaults.torch: "Light a torch and look in?"
- things.cat-alcove-vaults.lantern: "Shine the lantern in?"
- things.cat-alcove-ossuary.look[0]: "Someone's hiding place. A purse, and a good candle nobody lit."
- things.cat-alcove-ossuary.dark: "A gap in the bones. Nothing but dark behind it."
- things.cat-alcove-ossuary.torch: "Light a torch and reach in?"
- things.cat-alcove-ossuary.lantern: "Hold the lantern to the gap?"
- things.bell-dead-1.look[0]: "Kneeling, with its skull bowed to the bell."
- triggers.sunk-enter[0]: "Graves under the graves. Nobody's been down here in a long time."
- things.sunk-coffin.look[0]: "Thornreach coins, gone black. Somebody was buried with their fare."
- things.cat-shrine.before[0]: "A wheat sheaf, carved in stone. Mother Hesk's."
- things.cat-shrine.before[1]: "There's a little stone cup in front of it, black with old smoke. Nothing in it now."
- things.cat-shrine.light[0]: "I set the candle in Mother Hesk's cup and light it."
- things.cat-shrine.light[1]: "It's warmer here. My legs stop shaking."
- things.cat-shrine.after[0]: "My candle, still burning under the wheat sheaf."
- things.tw-pond.says[0].pages[0]: "Black water, and not a ripple. Even the frogs are keeping their heads down."
- things.tw-open-graves.says[0].pages[0]: "These weren't dug. They were climbed out of."
- things.tw-old-headstone.says[0].pages[0]: "The writing's worn to nothing. Only a bell is still sharp, cut deep at the top."
- things.tw-yew.says[0].pages[0]: "The oldest yew I've ever seen. Its roots have lifted half the wall."
- things.lodge-hearth.says[0].pages[0]: "A low fire, and a pot of something that smells like it was soup yesterday."
- things.lodge-ledger.says[0].pages[0]: "The graveyard ledger, open at today. "Night of the bell. Seven up. Arm bitten." Brother Tobin keeps very short records."
- things.lodge-ledger.says[0].pages[1]: "I turned back a few years. Mum's in here too. "Elin, of Brindlemere. A fever.""
- things.lodge-spades.says[0].pages[0]: "Spades, worn shiny at the grip. One of them is half Hale's height."
- things.f1-knight.says[0].pages[0]: "She has a braid, like Pella's carving. And a broken sword in her hands."
- things.f1-knight.says[1].pages[0]: "A stone knight on her tomb. Someone has set real iron in her hands, a broken blade."
- things.f1-niches-w.says[0].pages[0]: "Urns, rows of them. Somebody still brings flowers; these are only a week old."
- things.f1-niches-e.says[0].pages[0]: "Broken open from the inside. Whoever lay here has gone for a walk."
- things.f1-offerings.says[0].pages[0]: "Coins, a comb, a wooden horse. Gifts for the dead. They stay where they are."
- things.f1-coffin-1.says[0].pages[0]: "The lid's been pushed off. Not prised. Pushed."
- things.f1-coffin-2.says[0].pages[0]: "Empty. Nail marks on the inside of the lid."
- things.cat-niches-entry.says[0].pages[0]: "More of Thornreach. Each little shelf a whole person, and not one name I know."
- things.cat-ossuary-wall.says[0].pages[0]: "Skulls, stacked neat as bread loaves. Someone took care over this, once."
- things.cat-relief-bell.says[0].pages[0]: "A bell, carved over the arch. The same bell as on the old headstone."
- things.cat-pool-edge.says[0].pages[0]: "Something pale is lying under the water. I'll leave it there."
- things.cat-plaques.says[0].pages[0]: "Names and trades: a glover, a bell-founder, a captain of the Night Watch. All of the same year."
- things.cat-plinth.says[0].pages[0]: "An empty plinth with two iron feet still bolted to it. Whatever stood here walked off."
- things.cat-panel.says[0].pages[0]: "Carved words: "Laid down, they are not lost." Brother Tobin says that at every burial."
- things.cat-ash-ring.says[0].pages[0]: "A ring of ash poured on the floor, round and careful. Not a fire. A sign."
- things.f2-relief.says[0].pages[0]: "A city of towers, and over it a dragon with its wings wide. The towers are on fire."
- things.f2-candles.says[0].pages[0]: "Black wax. Nobody lights black candles for Mother Hesk."
- things.f2-coffin-w.says[0].pages[0]: "Smashed from inside."
- things.f2-coffin-e.says[0].pages[0]: "This one held two. Both gone up."
- things.f2-bell.says[0].pages[0]: "Thornreach's bell, green with age. Up close it hums, even now it's still."
- things.tw-waystone.says[0].pages[0]: "A square grey stone, fallen on its side in the grass. Worn smooth, but my fingers find a number cut in it: an eight."
- things.tw-road-grave.says[0].pages[0]: "A little stone at the roadside, one notch cut in its top. Whoever lies here was laid with their head to the sunrise."
- things.tw-three-stones.says[0].pages[0]: "Three stones in a heap, set there on purpose. Father's sign for water close by."
- things.tw-notch-west.says[0].pages[0]: "A notch in the bark, about as high as my shoulder. Father cuts them just like that."
- things.tw-notch-two.says[0].pages[0]: "Two notches in this one, one above the other."
- things.tw-lych-sheaf.says[0].pages[0]: "A sheaf of wheat carved over the gate, worn soft as a loaf. Mother Hesk's."
- things.tw-crypt-sheaf.says[0].pages[0]: "The sheaf again, cut bigger and deeper above the iron gate."
- things.tw-ruined-chapel.says[0].pages[0]: "A chapel with no roof and no name. The ivy holds up what the masons can't any more."
- things.tw-chapel-window.says[0].pages[0]: "Half the glass is gone. The wheat sheaf is still there."
- things.tw-chapel-side-window.says[0].pages[0]: "This stone's far more worn than the graveyard wall. Folk were praying out here long before Thornwood buried anyone, I'd guess."
- things.tw-chapel-stone.says[0].pages[0]: "A chip of carved stone, lying in the grass. Whatever it showed once, the rain has worn it smooth."
- things.hale-hearth.says[0].pages[0]: "A small hearth, swept clean. The kettle hangs ready on its hook."
- things.hale-pegs.says[0].pages[0]: "A work coat on the peg, patched at both elbows, and a cap beside it."
- things.hale-table.says[0].pages[0]: "One bowl, one spoon, one cup. Somebody lives here on his own."
- things.hale-bed.says[0].pages[0]: "A straw bed, made up neat, a stone's throw from the graves."
- things.hale-axe.says[0].pages[0]: "The axe is sharp and the logs are split neat. Somebody here takes care of his tools."
- talks.mabel-fenn.crypt.greet[0]: "Going down into Tobin's crypt, are you? Then you'll want a lantern that won't blow out, and Mother Hesk's sheaf round your neck. I've put out both."
- talks.hale.key-found.greet[0]: "You found the key? In there? Then you'll want a light for the stairs."
- talks.hale.key-found.greet[1]: "Wait on the path. I'll come down for that. Not for much else."
- talks.hale.charm-still.greet[0]: "Did you see it down there? The straw sheaf, on a red thread."
- talks.hale.charm-still.greet[1]: "I'm not going back for it. Not ever. But I'd like it back."
- talks.mabel-fenn.buy.say: "Let me see your wares"
- talks.mabel-fenn.sell.say: "I've things to sell"
- talks.mabel-fenn.bye.say: "Bye, Mabel"
- talks.mabel-fenn.bye[0]: "Bring my lantern back in one piece, dear. And yourself."
- talks.brother-tobin.heather[0]: "Did you, now. She'd have liked that. She picked it on the way up, and left half of it on strangers' graves."
- talks.brother-tobin.heather[1]: "Said nobody should lie under bare grass just because their people were far away."
- talks.orwyn.badge-one[0]: "A badge with a lamp on it. I wore one like that, once. Not that one. That one is far older."
- talks.orwyn.badge-one[1]: "The watch walked in threes, lad. Where you found one, the other two won't be far."
- talks.orwyn.badge-two[0]: "Two of them now. There's one more of that patrol somewhere, lad."
