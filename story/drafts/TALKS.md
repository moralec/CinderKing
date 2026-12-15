# Deeper talks (approved 28 Nov, prologue review; wired)

The author, 28 Nov: "[Tell me about my father] > we need more depth. If he asks once he gets that, then that changes to 'I am
curious about the Wardens' and he gives more information. Just like with a real person you can get them out more." And: Orwyn the
tutor is a learned man who turned to books after the watch; Rowan has a slight crush on Pella (a bit older, known each other all
their lives; teasing, flirty, almost platonic); and all of the talk map's proposals approved (board/designs/talk-map/lore.py).

Sources: story/LORE.md (the Wardens of the Greenway, Sergeant Brakenridge, the Hollowhorn Hills taken two winters ago, Highmarrow's
library, the waystation after the Night of Ash), CHAPTERS.md (the letters stopped in the spring; Orwyn his old tutor),
KEEPSAKES.md, MAREN-COTTAGE.md (the rolls: fed 340, buried 41). Since 29 Nov (KEEPSAKES-V2, approved): the cut keepsakes' remarks and Hollis's knight are gone; the penny is Hollis's answer and the knight Pella's (Pella's Knight). New names, to review: Rowan's mother **Elin**.

The story compiler reads this file (STAGING "talks" in tools/story/emit_engine.py). Sections:

- `## reply <person> <topic>`: a new answer. `- in:` where it goes: `replies` (every talk of theirs that has answers), or
  `all` (every talk of theirs), `talk <id>` (a talk of this file), or `when <conditions>` (their existing talk with exactly those conditions); several, split by ` ; `. An answer's label is at most 29 letters (the box). `- ask:` the choice. `- when:` conditions, space-separated (optional). `- sets:` the flag it
  sets (default `asked-<topic>`). `- hero: <mood> | <text>` Rowan's thought after it (until 1 Dec the field was `- rowan:`; a field this file does not have stops the compile), with his face (optional). `- gets:` xp/gold.
  `- leave: yes` for the goodbye. `- opens: shop <shop> buy|sell` opens the store (asked any number of times). Each `> ` line is a page the person says. Every new answer is asked once (no line twice); the
  chain's next answer opens on the flag the last one set.
- `## talk <person> <id>`: a new talk with answers. `- when:` its conditions; `- after:` the existing talk it comes after (its
  conditions, as written in the pack); `> ` its greeting.
- `- in: notice`: not an answer to choose but a remark: when the condition is true (a keepsake in the bag), the person says it
  unprompted the next time Rowan talks to them, once (their quest talk first), and their usual talk comes back after.
- `## mark <person> <topic>`: existing answers also set a flag (`- sets:`). `- attach: <reply id> [<reply id> ...]` names them by
  their ids, as the save's `asked` holds them (an id of this file's `## reply` sections, `<person>.<topic>`, or an `- id:` of
  story/drafts/FOLLOW-UPS.md); an id that no answer has stops the compile. (Until 1 Dec this was `- ask:`, a match by the answer's words.)

---

## mark orwyn father

- attach: orwyn.tell-me-about-my-father.done-lost-things orwyn.tell-me-about-my-father.active-lost-things
- sets: asked-father

## reply orwyn wardens

- in: when done:lost-things
- ask: I'm curious about the Wardens
- when: asked-father
> The Wardens of the Greenway? A handful of rangers, lad. No more than that. They keep the forest roads open between the towns. No banners, no castles. A green cloak, a good bow and a long walk.
> Villages love them. Cities have never heard of them. Your father liked it that way.

## reply orwyn hills

- in: when done:lost-things
- ask: And the Hollowhorn Hills?
- when: asked-wardens
- hero: worried | Stopped. Not ended. Stopped.
> Goblins came down off the high moor two winters back and took the sheep farms one by one. Sergeant Brakenridge holds what's left, with too few men.
> The Wardens asked for your father by name. Nobody reads a trail like Daveth. His letters came every month. Then, in the spring, they stopped.

## reply orwyn watch

- in: when done:lost-things
- ask: Were you really in the watch?
- when: asked-hills
- sets: asked-orwyn-past
> Twenty years in the Highmarrow watch. That oak shield and I kept the library gate, nights. A quiet post. Too quiet for most. I spent it reading by the lamp, every book they'd let me borrow.
> When my knee gave out I came home with a cart full of them. Taught you your letters out of them, didn't I?

## reply orwyn books

- in: when done:lost-things
- ask: All those books of yours?
- when: asked-orwyn-past
- hero: happy | Orwyn's house always did smell of old paper.
> My house is more shelf than house. Histories, herbals, sea charts, a dwarf's grammar I still can't read. The Loremistress of Highmarrow still writes to me, now and then. She says I have the best library south of the hills. She's being kind.
> Come and read whenever you like. A man who reads is never only where he stands.

## reply pella bar

- in: when done:lost-things ; when done:cellar-rats
- ask: Need a hand behind the bar?
- when: not:has:carved-knight
- hero: happy | A proper man. She said a proper man.
> You? Behind my bar? You'd drink the profits. Look at you, though. When did you get so tall? You'll be a proper man one of these days, Rowan.
> Don't look so pleased with yourself. It wasn't a compliment. It was a warning to my barrels.

## reply pella small

- in: when done:lost-things ; when done:cellar-rats
- ask: Remember when we were small?
- when: asked-bar not:has:carved-knight
- hero: worried | She remembers the frog. Of course she remembers the frog.
> You followed me everywhere. Like a duckling. You fell in the pond trying to catch me a frog, and Orwyn fished you out by the collar.
> You did catch it, though. I kept it a whole week. Don't you dare tell anyone.

## reply pella crate

- in: when done:cellar-rats
- ask: Who brought that crate in?
> A carter, about a month back. One night, paid in Saltmere silver, gone before dawn.
> I remember his boots better than his face. Good boots. Too good for a carter.

## reply pella anything

- in: when done:cellar-rats
- ask: Anything for you, Pella
- when: asked-crate
- hero: happy | Why did I say that out loud?
> Careful. Say things like that, and the whole village will talk.
> ...Thank you, Rowan. Truly.

## reply pella bye-after-rats

- in: when done:cellar-rats
- ask: Bye, Pella
- leave: yes
> Mind the step on your way out, hero of the cellar. And don't let it go to your head.

## talk mabel-fenn after-key

- when: done:lost-things
- after: morning
> Back again, dear? You've got your father's walk, you know.

## reply mabel-fenn mother

- in: talk after-key
- ask: Did you know my mother?
- when: not:has:carved-knight
- hero: worried | I don't remember her laugh. I wish I did.
> Know her? Elin sat on that step and shelled peas with me every summer.
> She had a laugh you could hear at the pond. You have it too, when you forget yourself.

## reply mabel-fenn greta

- in: talk after-key
- ask: Heard from Greta?
- when: asked-mother not:has:carved-knight
> Not a word since the thaw. Pinewatch is a long way, and Greta never could hold a pen.
> If you're ever up that way, she hunts from the old beacon tower. Tell her to write to her sister.

## reply pella cider-1

The author, 30 Nov: "During the ham eater mission, the character may need to run and go upstairs. If he approaches Pella with
< full HP she should offer a cider or something and then that heals him. Some encouragement." Three offers, each said once (no
line twice), each heals in full; the condition `hurt` comes with card V2HC.

- in: notice
- ask: Pella's cider
- when: stage:cellar-rats:1 hurt
- gets: heal full
> Look at you, all scratched up. Sit. Drink this, it's the good cider, not the stuff I give Hollis.
> Go on, back down there. You've got them on the run, I can hear it.

## reply pella cider-2

- in: notice
- ask: Pella's second cider
- when: stage:cellar-rats:1 hurt asked-cider-1
- gets: heal full
> Bitten again? Here. Gran swore by cider for everything from toothache to heartbreak.
> One more go. I'd come with you, but somebody has to mind the bar and be brave from a distance.

## reply pella cider-3

- in: notice
- ask: Pella's last cider
- when: stage:cellar-rats:1 hurt asked-cider-2
- gets: heal full
> Last of the cask, and it's yours. If that ham thief eats this too, I'm moving to Highmarrow.
> You're doing better than you think, Rowan. Go finish it.

## reply mabel-fenn horseshoe

- in: notice
- ask: Show her the old horseshoe
- when: has:old-horseshoe
- gets: xp 5
> Is that a horseshoe, dear? Points up, always points up, or the luck runs out of it. Nail it over your door.

## reply mabel-fenn buy

The store (the author, 29 Nov: "for the buy and sell we can have different entries in the conversation to buy or sell"): on every
talk of Mabel's, any number of times; it opens the item screen (card V2OP).

- in: all
- ask: I'd like to buy
- opens: shop fenn-store buy

## reply mabel-fenn sell

- in: all
- ask: I'd like to sell
- opens: shop fenn-store sell

## reply mabel-fenn bye

On every talk with answers (29 Nov: the morning talk has the store now, and B takes the last answer, so it must be the goodbye).

- in: all
- ask: Bye, Mabel
- leave: yes
> Mind how you go, dear.

## reply elder-maren father

- in: when done:lost-things ; when stage:the-restless-crypt:1 ; when stage:the-restless-crypt:2-4
- ask: Why did Father have to go?
- hero: worried | She signed it. Somebody had to.
> The Wardens asked for him by name. The letter came to me, as elder, and I signed it.
> I think of that signature every day, Rowan. And I would sign it again. That is what being elder is.

## reply elder-maren candle

- in: notice
- ask: Show her the candle stub
- when: has:candle-stub
- gets: xp 5
> Is that a dawn candle you're carrying? From the chapel. We light them for travellers, so the road brings them home.
> Keep it. Someone in this village should be lighting one for your father.

## reply elder-maren bye

- in: when done:lost-things ; when stage:the-restless-crypt:1 ; when stage:the-restless-crypt:2-4
- ask: Goodbye, Elder
- leave: yes
> I'm in my cottage most evenings, if you want a cup of something.

## reply old-hollis penny

- in: replies
- ask: Whose face is on this?
- when: has:thornreach-penny
- mood: happy
- gets: xp 10
> Give it here. Ha! A Thornreach penny. See the three towers on the back? That's the old capital. Burned the night the sky went black, three hundred years gone. The ones who got out came down this road.
> Paid for their bread with pennies like this one. Some of that bread was never paid for at all, mind. Keep it. Mabel will give you a couple of coins for it, the old magpie.

## reply mabel-fenn knight

Asking around (the author, 29 Nov: "he finds it random ... and then asking around"): the first to answer points to Pella (stage 2).

- in: talk after-key
- ask: Whose knight is this?
- when: has:carved-knight stage:pellas-knight:1
- quest: pellas-knight advance
> Not one of mine, dear. Toys don't sell. That's old carving, though. Pella's gran did work like that.

## reply old-hollis knight

- in: replies
- ask: Know who carved this?
- when: has:carved-knight stage:pellas-knight:1
- mood: worried
- quest: pellas-knight advance
> Let's see. A lady knight, braid and all. Only one woman in this village carved like that, and she's gone now. Ask her granddaughter at the Kettle.

## reply orwyn note

The author, 30 Nov: "after getting the note it says I need to show Orwyn but there is not an interaction there" (the journal at
chest-opened says "I should show Orwyn"; since the storm moved after the cellar he no longer meets Rowan at the door).

- in: when done:lost-things
- ask: Father left a note
- when: chest-opened
> "For the road, when it calls you." That's him, all right. Never one for long letters, your father.
> Keep it close, lad. And keep that gear oiled. He'd want it looked after.

## reply orwyn knight

- in: replies
- ask: Ever seen this knight?
- when: has:carved-knight stage:pellas-knight:1
- quest: pellas-knight advance
> That's her gran's work, Pella's. I'd know those little faces anywhere. Try the Kettle.

## reply pella knight

- in: replies
- ask: I found something of yours
- when: has:carved-knight not:stage:lost-things:1-4
- takes: carved-knight
- gives: healing-draught
- gets: xp 25
- quest: pellas-knight done
- hero-if: hollis-tale | calm | A lady knight? Hollis said the champion was a man.
- hero: calm | A lady knight slept here? I never heard that.
> Is that... my knight! I lost her behind the barn when I was seven. I cried for a week. Gran carved her. She said a lady knight slept at the old waystation once, on her way south, the year of the fire.
> Gran always carved her with a braid down her back. "So nobody forgets she was a woman," she said. She's going on the shelf behind the bar. Here. For bringing her home.

## talk elder-maren crypt-go

The Restless Crypt given, Tobin not yet seen (the author, 11 Dec: "talking to the elder during her mission is not giving anything
relevant. She should remind of the mission"). In this file, not CH1-TALKS.md, so it is said before Rowan has left for Thornwood.

- when: stage:the-restless-crypt:1
> Still here? Thornwood is east, through the gate. Brother Tobin will be at the lodge by the graves.
> Go on, Rowan. I'd sooner know tonight than tomorrow.

## talk elder-maren crypt-under-way

Tobin seen, the bell not yet quiet.

- when: stage:the-restless-crypt:2-4
> You've seen Tobin, then. How bad is it?
> No, don't tell me. Come back when that bell is quiet.

## reply mabel-fenn gleaning

Her memory of gleaning with Greta, once the night of the bell is over (the author, 11 Dec: the wheat fields lose their looks, they
are only for fights; "Greta talk stays"). It was opened by looking at the north wheat (OBSERVATIONS.md, 28 Nov).

- in: notice
- when: morning
- gets: xp 5
> Greta and I gleaned the north wheat as girls. She always found more than me, and let me carry it home so I'd look the clever one.
> That's sisters.
