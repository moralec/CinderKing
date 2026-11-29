# Looking and asking (approved 28 Nov, prologue review; wired)

The author, 28 Nov: "I would like some observations on the town (e.g. looking at the apples or at the water) to unlock certain
conversations. For example you can look at the apples, think 'those look delicious' and then ask the lady and get one for free. Or
open a conversation about the pond after looking at the pond. ... ways to get stuff done that is not just battles (and get little
items and little xp this way)."

How it works (the story compiler reads this file, STAGING "observations" in tools/story/emit_engine.py): A on the thing `look` shows its
words (story/drafts/SCENERY.md), then Rowan's thought with his face (`thinks`). From then on, the next time Rowan talks to `talk`, that
person says `says` (pages split by ` | `), then `then` (narration, if any), and Rowan gets `gets` (any of: `heal <dice>`, `xp <n>`,
`item <id>`, `gold <n>`), once. Their usual talk comes back after.

Since 29 Nov (story/drafts/PROLOGUE-THREE-STAGES.md, the author's "three stages"): each gives 5 XP (it was 5 to 15), so talk is no
longer most of the Prologue's XP; the cellar fights carry it.

## apples

- look: fenn-barrow
- thinks: Those apples look delicious.
- talk: mabel-fenn
- says: You've been eyeing my apples, dear. I saw you. | Go on, take one. Greta would never forgive me for letting a boy go hungry.
- then: Crisp and sweet. I eat it right there on the step.
- gets: heal 3, xp 5

## pond

- look: pond
- thinks: Something big lives in that pond. Everyone says so.
- talk: orwyn
- says: You've been staring at the pond. Old Pike, is it? | He was old when I was your age. Took a duck clean off the water the summer you were born. | Leave him be, lad. Some things here are older than the rest of us.
- gets: xp 5

## waystation

- look: waystation-ruin
- thinks: A house that fed travellers. Old Hollis would know whose.
- talk: old-hollis
- says: The old stone house? That was the waystation, when the road was busy. | Every cart from Thornreach to the sea stopped there for bread and a bed. | My grandmother poured the soup there, after the Night of Ash. For the ones who came walking out of the smoke.
- gets: xp 5

## honey

- look: honey-jars
- thinks: I could eat a whole jar of that.
- talk: pella-thrushcombe
- says: You smell of the beekeeper's yard. Been at the honey jars? | Here. A spoonful on bread, on the house. Don't tell Mabel.
- then: Best thing I've eaten all week.
- gets: heal 1, xp 5

---

**Open points for you:** these four, or others (the well rope and Mabel, the mill wheel and the miller, the scythe and its owner)?
The rewards are small on purpose: 5 to 15 XP (the first level is 300), a little healing.

## well

The talk map's proposal (approved 28 Nov): Maren tells the well's story from the village rolls.

- look: well
- thinks: The old well. The stones at the bottom look older than the ones at the top.
- talk: elder-maren
- says: Admiring my well? The rolls say it was dug the year the survivors came, after the Night of Ash. | Three hundred and forty fed at this village's doors, and forty-one buried by the road. | The village has forgotten. The rolls have not.
- gets: xp 5

## wheat

The talk map's proposal (approved 28 Nov): the wheat opens Mabel's memory of her sister Greta.

- look: wheat-north
- thinks: Good wheat this year. Somebody will be busy come harvest.
- talk: mabel-fenn
- says: Been out by the north wheat? Greta and I gleaned those fields as girls. | She always found more than me, and let me carry it home so I'd look the clever one. That's sisters.
- gets: xp 5

## barrels

The talk map's proposal (approved 28 Nov): the kettle cart, and a barrel nobody ordered (the crate thread).

- look: kettle-cart
- thinks: Barrels for the Kettle. Pella must be expecting a thirsty week.
- talk: pella-thrushcombe
- says: Counting my barrels, are you? Two of ale, one of cider. | And one I never ordered, that came with a carter last month. I've not dared open it.
- gets: xp 5

## mill

The talk map's proposal (approved 28 Nov): the mill wheel, and Rowan's father.

- look: mill-wheel
- thinks: The mill wheel. One paddle is newer than all the rest.
- talk: orwyn
- says: The mill wheel? Your father mended that paddle the summer before he left. | Stood up to his waist in the race all afternoon, swearing at it. I never saw him happier.
- gets: xp 5
