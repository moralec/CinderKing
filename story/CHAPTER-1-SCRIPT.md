# Chapter 1, The Restless Crypt, scene by scene (draft 5 Dec, written unsupervised; for the author's review)

Written from the locked beat sheet (story/CHAPTER-1-PLAN.md, layer 1) and the approved dungeon (the Knight's Hall, the Catacombs,
the Bell Chamber). The format is the Prologue's (story/PROLOGUE-SCRIPT.md):

- **[PLAY]** the player has control. **[SCENE]** the game takes over; A only turns a page.
- **Name:** a line someone says (one box = one page). *Italic lines* with no name are Rowan's own thoughts (his face on the right).
- A page is at most two short paragraphs. No line is used twice anywhere in the game. Rowan's thoughts never say which button to press.
- **Journal:** the Quest journal's text from that moment. **Gates:** what is open or shut.
- The quest's stages (story/quests.json): 0 talk Maren, 1 talk Tobin, 2 fetch the crypt key, 3 open the crypt, 4 defeat the
  Gravecaller, 5 talk Maren.

---

## Scene 1. The Thornwood road (beat 1)

[PLAY] Rowan comes through Brindlemere's east gate onto the Thornwood map's west road. First step on the map, once:

*The trees close in fast out here. Quiet, too. No birds.*

Walking east, near the lych-gate (a `reach` on `thornwood#lych-gate`, once): Hale runs up in a panic (Scene 2). Rowan's thought here was taken out 11 Dec and merged into Hale's warning (the author).

**Looks (Rowan's thoughts, once each):**
- **The pond:** *Black water, and not a ripple. Even the frogs are keeping their heads down.*
- **The open graves:** *These weren't dug. They were climbed out of.*
- **The old headstone:** *The writing's worn to nothing. Only a bell is still sharp, cut deep at the top.*
- **The yew** (before Hale is found): *Something up in the yew just sniffed.*
- **The mother's grave:** *Elin. Mother's stone, and the grass still neat around it. Whatever woke last night, it left her alone.*

**Gates:** the road back west to Brindlemere is always open (spot `brindlemere#east-road` on the way back).

---

## Scene 2. Hale up the yew (beat 2)

[PLAY] Hale waits at the graveyard's one entrance, just inside the wall (spot `hale`). As Rowan comes within four steps of the lych-gate he sees him, a "!" over his head, and comes to him in a panic; his talk opens; then he walks out to the path by the wall (`thornwood#hale-out`), where every later talk with him happens, the lamp's included (the author, 17 Dec: "there is only one entrance to the graveyard. Lets put him there to start ... and move to the new location that will be his final one"; before, 11 Dec, he stood in the yew's shadow and went back to it).

Until the key is found (stages 1 and 2; the author, 17 Dec: "a simple clean split, one comment before you kill them and one after"), before the three Risen are beaten:

**Hale:** Don't go in there! They're up. The old ones. Look at the graves, the earth's turned over from underneath.
**Hale:** They're coming this way. I'm getting out of here. I'll wait by the road.

Every later talk before they are beaten (he is by the road now; the author, 17 Dec):
**Hale:** They're still in there. I'm not going back over that wall.

Once all three are beaten:
**Hale:** You beat them! All three of them. I watched it all over the wall.

Replies, the same under both (each asked once; the key is only told when asked: "he would not know you are looking for the key"):
- **[Who are you?]** **Hale:** Hale. I dig for Brother Tobin. Graves, mostly. Well. Only graves.
  **Hale:** I've never had one come back up at me before.
- **[Where's Brother Tobin?]** (only before Rowan has seen him, stage 1) **Hale:** In the lodge. One of them got his arm. He sent me for help and I... climbed a tree instead.
- **[What happened?]** **Hale:** The bell went, under the crypt. Three times. Then the ground by the old stones started heaving.
- **[What about the key?]** (once Rowan has seen Brother Tobin, stage 2) **Hale:** The key's big, black iron. Brother Tobin will skin me for losing it.
  **Hale:** I had it on my belt when I ran. It came off by the old headstone, the one with the bell cut in it, just south of the path.
- **[Stay there, then]** (leaves) **Hale:** I will. I'm good at staying.

After the key, before the crypt is open (stage 3), Hale has come down and stands outside the graveyard wall, beside the path a few steps from the lych-gate (`thornwood#hale-out`; the author, 11 Dec: "Outside the cementary not by the door"):
**Hale:** You got it back!
**Hale:** Here. It's dark under the ground, darker than you'd think. Take my lamp. I'll keep the lodge fire going for when you're back.

Rowan receives Hale's lamp, and thinks: *Hale's lamp. It's still warm from his hands.*

While Rowan is below (stage 4): **Hale** (outside the graveyard wall, the author 11 Dec): I'm staying this side of the wall. If anything comes out that isn't you, I'm off up the road.

After the chapter (stage 5 or done): see Scene 9.

---

## Scene 3. Brother Tobin in his lodge (beat 3)

[PLAY] Tobin sits by the cot (spot `tobin`), his arm bound.

First talk (stage 1, sets stage 2):

**Brother Tobin:** Elin's boy. Rowan. I'd stand, but one of my old parishioners took a bite out of me last night.
**Brother Tobin:** Maren sent you, I expect. Good. The dead are up, and I'm not fit to put them down.
**Brother Tobin:** That bell is the crypt's own. Thornreach's funeral bell. It's rung once a year, on the Night of Ash, by me, and gently.
**Brother Tobin:** Last night was not the Night of Ash. And it was not me.
**Brother Tobin:** Hale dropped the crypt key among the old graves when he ran. Three of them still walk there. Bring me that key, and we'll see who's down there ringing.

**Journal:** *Brother Tobin is hurt. Someone rang Thornreach's funeral bell under the crypt, and the old dead are walking. Hale dropped the crypt key among the old graves, where three of them still wander.*

If Rowan has already put down all three Risen, Tobin's last line is instead:

**Brother Tobin:** Hale dropped the crypt key among the old graves when he ran. Hale says you've put them down already. Bring me that key, and we'll see who's down there ringing.

**Journal:** *Brother Tobin is hurt. Someone rang Thornreach's funeral bell under the crypt, and the old dead are walking. Hale dropped the crypt key among the old graves.*

Tobin again (each topic once; a deeper topic opens after its first):
- **[The bell]** **Brother Tobin:** It came here with Thornreach's dead, three hundred years ago. Hung under the crypt, where they lie.
  **Brother Tobin:** Rung right, it tells them they are remembered. Rung wrong... well. You've seen the graves.
  **Brother Tobin:** Backwards, from the last stroke to the first, it calls them instead of resting them. My order teaches it. I always took it for a tale to frighten novices.
- **[Why are Thornreach's dead here?]** **Brother Tobin:** That's a sermon, lad, and I've a good one. Sit, if you've the time.

  The sermon follows (Tale 4, below; B leaves at any page, as with Hollis's tale), and after its last page: **Brother Tobin:** I tell it better with two good arms.
- **[My mother's grave]** **Brother Tobin:** Quiet as the day we laid her down. I went and looked, first thing, before the arm.
  **Brother Tobin:** The bell has no hold on her. It only knows Thornreach's dead. She's Brindlemere's, and Hesk's, and yours.
- **[Your arm]** **Brother Tobin:** Mother Hesk will mend it, given a fortnight and a good deal of complaining.
- **[I'll find the key]** (leaves) **Brother Tobin:** Hesk walk with you. And mind the hands; they grip.

**Looks in the lodge (once each):** the hearth: *A low fire, and a pot of something that smells like it was soup yesterday.*; the ledger:
*The graveyard ledger, open at today. "Night of the bell. Seven up. Arm bitten." Brother Tobin keeps very short records.*; the shelf:
*Jars of salt, jars of herbs, and three books on Mother Hesk, all falling apart from use.*; the spades: *Spades, worn shiny at the
grip. One of them is half Hale's height.*; the cot: *A narrow cot and a wheat sheaf hung over it. Mother Hesk watches Brother Tobin sleep.*
At Thornwood, the yew once Hale is down: *The oldest yew I've ever seen. Its roots have lifted half the wall.* The bell, once still:
*Thornreach's bell, green with age. Up close it hums, even now it's still.*

Tobin, while the key is out (stage 2): **Brother Tobin:** Among the oldest stones, south of the path. Hale runs like a hare, but never far.

Tobin, once the key is found (stage 3): **Brother Tobin:** That's it, black iron and all. The crypt door's at the east end of the yard. I'll be no use on the stairs; take Hale's lamp, if he'll part with it.

Tobin, while Rowan is below (stage 4), if Rowan comes back up: **Brother Tobin:** Still ringing? I can feel it in my teeth. Go carefully, Rowan.

### Tale 4. *Why the Dead Go to Thornwood* (a sermon of Mother Hesk, as Brother Tobin tells it)

1. When Thornreach burned, the fire took the living first and left the dead for after. There were too many to bury and no one left to bury them.
2. So the priests of Mother Hesk came out of the hills with carts. Grey robes, wheat in their hair. They walked into the ash where no one else would walk.
3. They carried the dead out of the city for forty days. Lords and bakers in the same cart. Hesk does not ask who you were, only that you are laid down.
4. And they brought them here, to Thornwood, the oldest ground Hesk ever blessed, three days down the road from the smoke.
5. Brindlemere fed the carters, and dug beside them, and buried its own beside the strangers. That is why our graveyard is far too big for a village of sixty souls.
6. The priests hung Thornreach's own bell over the crypt, so the dead would hear a sound they knew. Once a year we ring it for them, gently, and they sleep on.
7. Every family let the priests take their dead. Every family but one, and that one we do not name in Hesk's house.
8. To wake the dead that Hesk has laid down is the worst thing my order knows. It says to them: you were forgotten. It says to Hesk: your work was nothing.
9. So when you hear that bell rung wrong, Rowan, know that somebody meant it. Bells don't ring themselves.

(Page 9 echoes Hollis's Prologue line on purpose: Tobin says it about the bell, as a priest; it is not the same line, and the compiler's repeat check compares whole pages.)

---

## Scene 4. The crypt key (beat 4)

[PLAY] Three Risen stand among the open graves (spots `risen-1`, `risen-2`, and since 16 Dec `risen-3` a little further, below the big tomb; picture `foes:risen`), shown at stage 2 until beaten.
Stepping within one cell of either starts its fight (a `reach`); A on it does the same.

- First Risen, before the fight: *It's wearing livery. Rotten through, but there's a thorn on it, and a bell.*
- Battle: **the Risen** (zombie).
- Second Risen, before the fight: *Another. This one still has a ring on its finger bone.*
- Battle: **the Risen**.
- Third Risen (the author, 16 Dec), before the fight: *A third. This one still has its boots on.*
- Battle: **the Risen**.

The key (spot `key`, picture `ui:crypt-key`), shown at stage 2: *Black iron, as long as my hand. Hale's crypt key.* (Rowan receives
**the crypt key**; stage 3.) The key can be picked up before the Risen are beaten; they still stand where they are.

**Journal:** *Hale's crypt key is in my pack, black iron and as long as my hand. The crypt door is at the east end of the graveyard.*

---

## Scene 5. The crypt door (beat 5)

[PLAY] The crypt house's door (`thornwood#crypt`) is locked until Rowan has the crypt key:
*Locked. Iron, and new rust on old rust.* With the key (the `open` step, stage 4): *The key turns hard. Whatever's down there, it can hear me now.*

Hale must have given the lamp first: if Rowan reaches the door with the key but no lamp: *Pitch black past the door. Hale had a lamp...* (the door stays shut until Hale's lamp is in the bag).

**Journal:** *The crypt is open. Hale gave me his lamp. The bell is somewhere below.*

---

## Scene 6. The Knight's Hall (crypt-f1, beat 6)

[PLAY] First step in, once: *Cold. And that sound, under my feet... the bell, slow, one stroke at a time.*
The hall is tinted dark; the lamp makes it lighter (the `crypt` light).

**Looks (once each):**
- **The stone knight:** *A stone knight on her tomb. Someone has set real iron in her hands, a broken blade.*
- **The niches, west:** *Urns, rows of them. Somebody still brings flowers; these are only a week old.*
- **The niches, east:** *Broken open from the inside. Whoever lay here has gone for a walk.*
- **The offerings:** *Coins, a comb, a wooden horse. Gifts for the dead. They stay where they are.*
- **The first coffin:** *The lid's been pushed off. Not prised. Pushed.*
- **The second coffin:** *Empty. Nail marks on the inside of the lid.*

The stairs down (`crypt-f1#stairs-down`) lead to the Catacombs. Fights in the Knight's Hall: none (the quiet before).

---

## Scene 7. The Catacombs (beat 6, grown: the author, 5 Dec)

[PLAY] First step in, once: *Tunnels, all the way down. This was never built for one village. It was built for a city.*

**The wings** (encounter zones; fights come at random while walking, as in the Prologue's wheat):

| Hall | Zone | Foes (battle names) |
|---|---|---|
| 2 Ossuary | `ossuary` | Thornreach Dead, Crypt Leech |
| 3 Galleries north | `galleries-n` | Thornreach Dead, Crypt Leech |
| 4 Flooded Gallery | `flooded` | the Risen, Giant Rat, Grave Ooze (rare) |
| 6 Galleries south | `galleries-s` | Crypt Leech, Ash Shade (rare) |
| 7 Robbed vaults | `vaults` | Choir Acolyte, Tomb Spider |
| 8 Collapsed hall | `collapsed` | Tomb Spider, Crypt Leech |
| 1, 5, 9 | none | (entry, the chapel, the gate) |

**Looks (once each):**
- **The entry niches:** *More of Thornreach. Each little shelf a whole person, and not one name I know.*
- **The Ossuary's wall:** *Skulls, stacked neat as bread loaves. Someone took care over this, once.*
- **The relief by the stair down:** *A bell, carved over the arch. The same bell as on the old headstone.*
- **The pool's edge:** *Something pale is lying under the water. I'll leave it there.*
- **The Galleries' plaques:** *Names and trades: a glover, a bell-founder, a captain of the Night Watch. All of the same year.*
- **The plinth by the gate:** *An empty plinth with two iron feet still bolted to it. Whatever stood here walked off.*

**The Hesk chapel (hall 5, the safe room).** The shrine (spot `shrine`): *A wheat sheaf, carved in stone. Mother Hesk's. It's warmer here.*
A on it: Rowan is healed (the `heal` step; a green pop, no box). Once per visit to the Catacombs.
The panel (spot `panel`): *Carved words: "Laid down, they are not lost." Brother Tobin says that at every burial.*

**The robbers' camp (hall 7).** The camp (spot `camp`): *A cold fire, bedrolls, a stewpot. People have been living down here. Living ones.*
The ash ring (spot `ash-ring`): *A ring of ash poured on the floor, round and careful. Not a fire. A sign.*
The stash (spot `stash`): gold and a healing draught, given once (D2); Rowan's look there is the camp's line above.

**Where the dead fell** (five spots, `loot-ossuary` to `loot-collapsed`, each a bone pile with a find, given once; D2): no Rowan line twice:
1. *A purse, still tied to a belt that has nothing left to hold up.*
2. *Somebody's last supper: a heel of bread gone to stone, and a silver spoon.*
3. *A soldier's kit. The buckles are good brass.*
4. *A little bottle in a bony fist.*
5. *Coins in the mud, as if someone dropped them running.*

**The rope and the dark places** (checklist I8, the author 13 Dec: "Build all three before your play"): optional finds for what Mabel sells; the story's way never needs them.
- The shaft in the collapsed wing (spot `shaft`): without a rope, *Too far down to jump. Something shines at the bottom.* With the rope, *Tie the rope and climb down?* [Yes] [No]; Yes: the sunken room (map `sunken-room`). The rope stays in the bag.
- The sunken room, on the first step down: *Graves under the graves. Nobody's been down here in a long time.* The coffin (spot `coffin`): *Thornreach coins, gone black. Somebody was buried with their fare.* (20 gold and a Thornreach Penny.) Walking up into the rope climbs back.
- Three dark alcoves the lamp does not reach, painted black; with the hooded lantern Rowan's question for it (never used up), else with a torch his question for that (one torch burns away); found, the alcove shows lit.
  1. The flooded wing's arch (`alcove-flooded`): *Black as pitch in there. The lamp doesn't reach.* *Light a torch?* / *Hold the lantern up to it?* Then *A dry shelf above the water. Someone hid a purse up here.* (12 gold)
  2. The vaults' niche (`alcove-vaults`): *This one goes back further than the others. I can't see the end.* *Light a torch and look in?* / *Shine the lantern in?* Then *Old wine jars, and a potion behind them. Still sealed.* (a potion of healing)
  3. The ossuary's gap (`alcove-ossuary`): *A gap in the bones. Nothing but dark behind it.* *Light a torch and reach in?* / *Hold the lantern to the gap?* Then *Someone's hiding place. A purse, and a good candle nobody lit.* (15 gold and a votive candle)

**The Captain's key (hall 3).** An Ash Shade stands before the Captain's tomb (spot `shade-n`, picture `foes:ash-shade`), visible,
until beaten. Before the fight: *The air round that shadow is colder than the stone.* Battle: **Ash Shade**.
The Captain's tomb (spot `captains-tomb`): *A captain's tomb, the lid ajar. A key on a chain round the bones' neck. Sorry, Captain.*
(Rowan receives **the Captain's key**.)

**The Gate Warden (hall 9).** An empty suit of armour stands before the iron gate (spot `warden`, picture `foes:gate-warden`), visible.
- Without the Captain's key: *A suit of armour, and no one inside it. It turned its helm when I moved.* (the fight still comes on A or one step closer)
- Battle: **the Gate Warden** (animated armour, the mini-boss; no running).
- The iron gate (block `iron-gate`), shut until Rowan has the Captain's key and the Warden is beaten: *Locked. A captain's lock, the plaque says.* Then it opens.

---

## Scene 8. The Bell Chamber (crypt-f2, beats 7 and 8)

[SCENE] First step in: the bell rings backwards, close and loud. Four dead kneel round the bell (spots `dead-1`..`dead-4`,
picture `foes:kneeling-dead`). The Gravecaller stands at the bell (spot `gravecaller`, picture `foes:gravecaller`).

*There. A man in a black hood, ringing it from the last stroke to the first. The dead are kneeling to him.*

[PLAY] A on the Gravecaller (or one step closer):

**The Gravecaller:** A village boy. The Choir sends its regards to Thornwood.
**The Gravecaller:** They are not yours to bury. They never were. Kneel with them, or lie down.

Battle: **the Gravecaller** (a named Cult Fanatic; the boss; no running; backdrop `crypt`). Defeat (stage 5):

[SCENE] The fade. The bell stops. The kneeling dead are gone; the Gravecaller is gone.
*The bell's stopped. They've lain down, all of them, as if someone had finally said goodnight.*
On the floor where he stood (given once, as gains over Rowan): an **ash-ring token**, a **red rag** and 20 gold. Then the token through Rowan's eyes (vista `ash-ring-token`, the author 12 Dec: "a picture when an important thing is found"), and over it: *A copper token with a ring of ash. Same as on Pella's crate. And a red rag, tied like a band.* (Every player has seen Pella's crate: the cellar fight starts only from it.)

**Journal:** *The Gravecaller is dead and the bell is still. He carried an ash-ring token and a red rag. I should tell Brother Tobin, then Elder Maren.*

**Looks (once each):**
- **The relief:** *A city of towers, and over it a dragon with its wings wide. The towers are on fire.*
- **The black candles:** *Black wax. Nobody lights black candles for Mother Hesk.*
- **The west coffin:** *Smashed from inside.*
- **The east coffin:** *This one held two. Both gone up.*

---

## Scene 9. Tobin sees the token (beat 9)

[PLAY] After the token, a short fade: Tobin and Hale have come down the stairs (Tobin at `candles`, Hale at `relief`; flag
`tobin-came-down`). The order and the token in place of the bell's founder's mark: the author, 12 Dec ("This is the right new order";
"super approved"; page LGB58M5eejce97xbvXfL5F).

**Brother Tobin:** It stopped, and I came down as fast as an old man with one arm can. Hesk be thanked. And you, Rowan.
Rowan shows him the token.
**Brother Tobin:** He had this in his fist when he fell. A ring of ash, on Hesk's own ground.
**Brother Tobin:** I don't know it, and I don't like it. Maren might, or someone with more books than sense.
**Brother Tobin:** I'll ring it right on the Night of Ash, gently, the way it's meant. Go home, lad. Tell Maren the dead are sleeping.

Hale (once): **Hale:** You were down there the whole time with him? I'm never climbing a tree again. Well. Not this week.

After this, at Thornwood: Tobin back in his lodge, Hale outside the graveyard wall.
- **Hale's lamp back** (as Rowan comes up out of the crypt with the lamp still in his bag; checklist I8, the author 13 Dec: the hooded lantern is the light that lasts): Hale comes to him. **Hale:** Can I have my lamp? The lodge is dark without it. (Hale's lamp leaves the bag.)
- **Brother Tobin** (any time after): **Brother Tobin:** Come back for the Night of Ash, Rowan. You can hold the rope.
- **Hale** (any time after): **Hale:** I filled in three graves this morning. They stayed filled. Best day's work I've ever done.

**Journal** (the stage-5 paragraph, updated): *The Gravecaller is dead and the bell is still. Brother Tobin didn't know the ash-ring token, and it troubled him. I should go home and show it to Elder Maren, with the red rag.*

---

## Scene 10. Back to Maren (beat 10)

[PLAY] Elder Maren, at her door or her desk.

**Elder Maren:** Rowan! Half the village has been at my door asking after you. Is it done?
**Elder Maren:** Laid down again. Hesk be thanked, and Tobin, and you. Here. The village owes you, and the village pays.
(Reward: 300 XP, 25 gold; the quest is done.)
**Elder Maren:** He was carrying these? Let me see.
**Elder Maren:** A ring of ash, and a red rag. No, I don't know either of them. And I've read every roll in Brindlemere twice.
**Elder Maren:** The Loremistress of Highmarrow knows most things. If anyone knows who carries these, it's Ilsabet Quill.

**Journal:** *The dead of Thornwood sleep again. Nobody here knows the ash-ring token or the red rag. Elder Maren says the Loremistress of Highmarrow, Ilsabet Quill, knows most things.*

The chapter's end flag is set (`chapter-1-done`); Chapter 2's opening joins here (F3).

---

## After the chapter: Brindlemere's new lines

- **Orwyn:** **Orwyn:** Tobin's bell, rung backwards? Highmarrow's Night Watch used to hang men for less, in my day.
- **Pella:** **Pella:** Look at you, coming home from a crypt with all your fingers. I'll pour you something. Small.
- **Mabel Fenn:** **Mabel Fenn:** Back in one piece? Then you'll be wanting more rope. Everybody always wants more rope.
- **Old Hollis:** **Old Hollis:** A man ringing a dead city's bell. Told you, lad. Bells don't ring themselves. Somebody always pulls the rope.
- **The Kettle cellar's crate:** dropped for now: a later pack may not put a thing on a cell the Prologue's crate stands on (design compiler-any-game D11).

---

## Items (cards: Story in the world's voice; no Rowan, no price)

| Item | Story |
|---|---|
| **The crypt key** | A key of black iron as long as a hand, its bow cast as a wheat sheaf. The crypt at Thornwood has had one lock and one key since the carts came from Thornreach, and the keepers of Mother Hesk have worn it on their belts, one after another, for three hundred years. |
| **Hale's lamp** | A tin lamp with a horn window, dented and soot-black at the top. A gravedigger's lamp: it hangs from a spade's handle, and it burns badly but long. |
| **The Captain's key** | A heavy brass key on a rotten chain, stamped with a tower and a bell. The captains of Thornreach's Night Watch carried the keys of the city's gates; this one was buried with its keeper, who never gave it up. |
| **Ash-ring token** | A disc of copper the size of a thumbnail, stamped on one side with a ring of ash and on the other with nothing at all. It is too light to be a coin and too plain to be a charm. |
| **Red rag** | A strip of wool dyed a hard red, knotted as an armband. Highwaymen on the north road wear such rags, and so do the men who pay them. |
| **Wild heather** | Ling heather, the small purple kind that grows where nothing else will bother: on walls, on old graves, on the roofs of houses nobody mends. In the villages of the Thornreach road it is the flower for the dead who came from far away. |

---

## Notes for assembly (E1, E2)

- **Battle lines per foe:** battle.json's telling lines are one set for every foe; only the foe's name (`as`) changes. The shade's
  cold and the Warden's emptiness are told in Rowan's look before each visible fight, not in the battle. No engine change.
- **The quest's monster:** quests.json says `cult-fanatic`; the boss is now the named `gravecaller` (stats unchanged).
- **The east gate:** must stay open after stage 5 (today `stage:the-restless-crypt:1-5` only).
- **Spoken (SPOKEN.md):** Tobin: "Elin's boy." / "Hesk walk with you."; Hale: "Up here!" / "Is it gone?".
- **Music:** Thornwood: `a-meeting-in-the-forest`; the crypt maps: `the-cloister` (to swap when Chapter 1's own loops are made).

---

## Side missions and the grave (draft 5 Dec, unsupervised, after the author's picks; story/CHAPTER-1-EXTRAS.md)

### Heather for Elin

- **The heather (the graveyard's far corner):** *Heather, growing wild against the wall. Mother liked it better than roses. She said roses gave themselves airs.*
- **The mother's grave, with heather in the bag:** *I lay the heather on her stone, where the grass is neatest.* / *There. Better than roses, Mother.*
- **The mother's grave, after:** *The heather's still on her stone. Nobody has moved it, not even the wind.*
- **Brother Tobin, the next time Rowan talks to him (once):** Did you, now. She'd have liked that. She picked it on the way up, and left half of it on strangers' graves. / Said nobody should lie under bare grass just because their people were far away.

### Hale's Charm

Hale turns it on when he hands over his lamp; his next talk asks.

- **Hale:** Rowan? If you see a little sheaf of plaited straw down there, on a red thread... it's mine. / Brother Tobin made it for me the day I started digging. I had it on when I ran. I didn't have it when I stopped.
- **The charm (the Knight's Hall, east end):** *A little sheaf of plaited straw on a red thread, trodden flat. Hale's. He must have come up those stairs at a gallop.*
- **Hale, given it:** My charm! You went in there, with them, and you found it. / Brother Tobin keeps draughts for the bad days. He won't miss two. Well, he will. But he'll know where they went. *(Rowan received [two Healing Draughts].)*
- Journal: Hale lost his charm, a little Hesk sheaf on a red thread, when he ran from the crypt. It must still be down there. / I have Hale's charm, trodden flat on the Knight's Hall floor. He'll be glad of it. / I gave Hale his charm back. Tobin made it for him the day he started digging.

### The Night Watch Badges

On from Rowan's first step into the Catacombs; "Quest added" with the first badge found (any order).

- **A badge (the north galleries):** *A bronze badge, green with age: a tower and a bell. Thornreach's Night Watch. Orwyn would know it.*
- **A badge (the flooded hall):** *A watchman's badge in the silt, the tower and the bell nearly worn away. Somebody stood a cold night in this.*
- **A badge (under the fallen stones):** *Under the fallen stones, a bronze badge still on its strip of leather. They buried their watchmen with them.*
- **All three:** *That's three. Orwyn will want to see these.*
- **Orwyn, given them:** Thornreach's Night Watch. Lad, where did you... no. I can guess where. / Highmarrow's watch was made from what was left of theirs. The oldest pages of our roll are in their hand, and nobody can read them now. / I'll send these up to the watch house. The roll draws a lamp beside every name that's gone. These men have waited long enough for theirs. *(Rowan received [15 gold].)*
- Journal: A bronze badge of Thornreach's Night Watch, a tower and a bell, out of the Catacombs. There may be more down there. Orwyn kept a gate for the Highmarrow watch; he should see them. / Two Night Watch badges now, a tower and a bell on each. One more would make three, and Orwyn should see them. / I have three of the Night Watch badges. Orwyn is by the pond in Brindlemere. / I gave Orwyn the three badges. The Highmarrow watch will draw a lamp for each of them.

### Mabel's new stock

- **Mabel Fenn (the crypt open):** Going down into Tobin's crypt, are you? Then you'll want a lantern that won't blow out, and Mother Hesk's sheaf round your neck. I've put out both.
- **[Let me see your wares]** / **[I've things to sell]** / **[Bye, Mabel]** **Mabel Fenn:** Bring my lantern back in one piece, dear. And yourself.

### The east bridge toll (the author, 16 Dec; page https://claude.ai/artifact/WpBGCDYzXX6BHMnBJo9DQC)

A bandit with a red rag on his arm waits on the east bridge (`thornwood#bandit`); a thug sits by a fire past it, by the ruined
chapel (`thornwood#camp-thug`). Once only: they do not come back. The bandit comes to Rowan and talks; the thug only shouts.

- **Bandit:** Bridge toll, lad. Half your purse.
- **[Here. Take it.]** (half his gold) **Bandit:** Smart lad. Off you go.
- **[Half? I'm poorer than you.]** (a Charisma check: 15 passes, 20 or more also gives a healing potion)
  - under 15: **Bandit:** Now you've made me cross. (the fight)
  - 15 to 19: **Bandit:** Ha! Go on, then. Before I change my mind.
  - 20 or more: **Bandit:** I like you, lad. Here. You need this more than me. *(Rowan received [a Potion of Healing].)*
- **[No.]** **Bandit:** Wrong answer. (the fight)
- The fight won: a few gold on him. Lost: Rowan is robbed (data/defeat.json's robbed).
- The thug, once the bandit is beaten and Rowan comes near the fire: one shouted line, no answers (story/drafts/CH1-THORNWOOD.md `- says:`), then the fight. Won: a few gold.
