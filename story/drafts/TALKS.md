# Deeper talks (DRAFT 28 Nov, wired, to review)

The author, 28 Nov: "[Tell me about my father] > we need more depth. If he asks once he gets that, then that changes to 'I am
curious about the Wardens' and he gives more information. Just like with a real person you can get them out more." And: Orwyn the
tutor is a learned man who turned to books after the watch; Rowan has a slight crush on Pella (a bit older, known each other all
their lives; teasing, flirty, almost platonic); and all of the talk map's proposals approved (board/designs/talk-map/lore.py).

Sources: story/LORE.md (the Wardens of the Greenway, Sergeant Brakenridge, the Hollowhorn Hills taken two winters ago, Highmarrow's
library, the waystation after the Night of Ash), CHAPTERS.md (the letters stopped in the spring; Orwyn his old tutor),
KEEPSAKES.md, MAREN-COTTAGE.md (the rolls: fed 340, buried 41). New names, to review: Rowan's mother **Elin**.

The story compiler reads this file (STAGING "talks" in tools/story/emit_engine.py). Sections:

- `## reply <person> <topic>`: a new answer. `- in:` where it goes: `replies` (every talk of theirs that has answers), or
  `talk <id>` (a talk of this file), or `when <conditions>` (their existing talk with exactly those conditions); several, split by ` ; `. An answer's label is at most 29 letters (the box). `- ask:` the choice. `- when:` conditions, space-separated (optional). `- sets:` the flag it
  sets (default `asked-<topic>`). `- rowan: <mood> | <text>` Rowan's thought after it, with his face (optional). `- gets:` xp/gold.
  `- leave: yes` for the goodbye. Each `> ` line is a page the person says. Every new answer is asked once (no line twice); the
  chain's next answer opens on the flag the last one set.
- `## talk <person> <id>`: a new talk with answers. `- when:` its conditions; `- after:` the existing talk it comes after (its
  conditions, as written in the pack); `> ` its greeting.
- `- in: notice`: not an answer to choose but a remark: when the condition is true (a keepsake in the bag), the person says it
  unprompted the next time Rowan talks to them, once (their quest talk first), and their usual talk comes back after.
- `## mark <person> <topic>`: an existing answer (`- ask:`) also sets a flag (`- sets:`).

---

## mark orwyn father

- ask: Tell me about my father
- sets: asked-father

## reply orwyn wardens

- in: when done:lost-things
- ask: I'm curious about the Wardens
- when: asked-father
> The Wardens of the Greenway? A handful of rangers, lad. No more than that.
> They keep the forest roads open between the towns. No banners, no castles. A green cloak, a good bow and a long walk.
> Villages love them. Cities have never heard of them. Your father liked it that way.

## reply orwyn hills

- in: when done:lost-things
- ask: And the Hollowhorn Hills?
- when: asked-wardens
- rowan: worried | Stopped. Not ended. Stopped.
> Goblins came down off the high moor two winters back and took the sheep farms one by one.
> Sergeant Brakenridge holds what's left, with too few men. The Wardens asked for your father by name. Nobody reads a trail like Daveth.
> His letters came every month. Then, in the spring, they stopped.

## reply orwyn watch

- in: when done:lost-things
- ask: Were you really in the watch?
- when: asked-hills
- sets: asked-orwyn-past
> Twenty years in the Highmarrow watch. That oak shield and I kept the library gate, nights.
> A quiet post. Too quiet for most. I spent it reading by the lamp, every book they'd let me borrow.
> When my knee gave out I came home with a cart full of them. Taught you your letters out of them, didn't I?

## reply orwyn books

- in: when done:lost-things
- ask: All those books of yours?
- when: asked-orwyn-past
- rowan: happy | Orwyn's house always did smell of old paper.
> My house is more shelf than house. Histories, herbals, sea charts, a dwarf's grammar I still can't read.
> The Loremistress of Highmarrow still writes to me, now and then. She says I have the best library south of the hills. She's being kind.
> Come and read whenever you like. A man who reads is never only where he stands.

## reply pella bar

- in: when done:lost-things ; when done:cellar-rats
- ask: Need a hand behind the bar?
- rowan: happy | A proper man. She said a proper man.
> You? Behind my bar? You'd drink the profits.
> Look at you, though. When did you get so tall? You'll be a proper man one of these days, Rowan.
> Don't look so pleased with yourself. It wasn't a compliment. It was a warning to my barrels.

## reply pella small

- in: when done:lost-things ; when done:cellar-rats
- ask: Remember when we were small?
- when: asked-bar
- rowan: worried | She remembers the frog. Of course she remembers the frog.
> You followed me everywhere. Like a duckling.
> You fell in the pond trying to catch me a frog, and Orwyn fished you out by the collar.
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
- rowan: happy | Why did I say that out loud?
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
- rowan: worried | I don't remember her laugh. I wish I did.
> Know her? Elin sat on that step and shelled peas with me every summer.
> She had a laugh you could hear at the pond. You have it too, when you forget yourself.

## reply mabel-fenn greta

- in: talk after-key
- ask: Heard from Greta?
> Not a word since the thaw. Pinewatch is a long way, and Greta never could hold a pen.
> If you're ever up that way, she hunts from the old beacon tower. Tell her to write to her sister.

## reply mabel-fenn horseshoe

- in: notice
- ask: Show her the old horseshoe
- when: has:old-horseshoe
- gets: xp 5
> Is that a horseshoe, dear? Points up, always points up, or the luck runs out of it. Nail it over your door.

## reply mabel-fenn corn-dolly

- in: notice
- ask: Show her the corn dolly
- when: has:corn-dolly
- gets: xp 5
> Oh, a corn dolly! One of Pella's, from the Harvest Home. She plaits the best in the village. Keep it till spring, mind.

## reply mabel-fenn bye

- in: talk after-key
- ask: Bye, Mabel
- leave: yes
> Mind how you go, dear.

## reply elder-maren father

- in: when done:lost-things
- ask: Why did Father have to go?
- rowan: worried | She signed it. Somebody had to.
> The Wardens asked for him by name. The letter came to me, as elder, and I signed it.
> I think of that signature every day, Rowan. And I would sign it again. That is what being elder is.

## reply elder-maren candle

- in: notice
- ask: Show her the candle stub
- when: has:candle-stub
- gets: xp 5
> Is that a dawn candle you're carrying? From the chapel. We light them for travellers, so the road brings them home.
> Keep it. Someone in this village should be lighting one for your father.

## reply elder-maren token

- in: notice
- ask: Show her the waystation token
- when: has:waystation-token
- gets: xp 5
> Rowan, is that... a waystation token? The rolls say the travellers paid with these, a bed and a bowl apiece.
> I have never held one. May I? ...Thank you. Keep it safe.

## reply elder-maren bye

- in: when done:lost-things
- ask: Goodbye, Elder
- leave: yes
> I'm in my cottage most evenings, if you want a cup of something.

## reply old-hollis knight

- in: notice
- ask: Show him the carved knight
- when: has:carved-knight
- gets: xp 5
> What's that in your hand, lad? Let's see. ...Ha! That's Sir Cador! My father carved a dozen of these for the village children.
> Though whoever had this one gave him a lady's face. Children. No respect for history.

## reply old-hollis penny

- in: notice
- ask: Show him the old penny
- when: has:thornreach-penny
- gets: xp 5
> Is that a penny, lad? Give it here. ...A Thornreach penny! Before the Burning, that is. Look, the city's towers, all six of them.
> Three hundred years in the mud and still a better coin than anything Saltmere mints.

## reply orwyn stone

- in: notice
- ask: Show him the smooth stone
- when: has:smooth-stone
- gets: xp 5
> What's that you're turning over in your fingers? Now that is a skimming stone. Your father could make one jump nine times across the pond.
> I never got past four. Don't tell him I told you.

## reply pella feather

- in: notice
- ask: Show her the jay's feather
- when: has:jays-feather
- gets: xp 5
> Is that a jay's feather in your pocket? A blue feather! A letter's coming, then.
> ...Maybe from your father. Wouldn't that be something.
