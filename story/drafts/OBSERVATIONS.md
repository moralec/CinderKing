# Looking and asking (DRAFT 28 Nov, wired 28 Nov, to review)

The author, 28 Nov: "I would like some observations on the town (e.g. looking at the apples or at the water) to unlock certain
conversations. For example you can look at the apples, think 'those look delicious' and then ask the lady and get one for free. Or
open a conversation about the pond after looking at the pond. ... ways to get stuff done that is not just battles (and get little
items and little xp this way)."

How it works (the story compiler reads this file, STAGING "observations" in tools/story/emit_engine.py): A on the thing `look` shows its
words (story/drafts/SCENERY.md), then Rowan's thought with his face (`thinks`). From then on, the next time Rowan talks to `talk`, that
person says `says` (pages split by ` | `), then `then` (narration, if any), and Rowan gets `gets` (any of: `heal <dice>`, `xp <n>`,
`item <id>`, `gold <n>`), once. Their usual talk comes back after.

## apples

- look: fenn-barrow
- thinks: Those apples look delicious.
- talk: mabel-fenn
- says: You've been eyeing my apples, dear. I saw you. | Go on, take one. Greta would never forgive me for letting a boy go hungry.
- then: You eat it on the step. It is crisp and sweet.
- gets: heal 3, xp 10

## pond

- look: pond
- thinks: Something big lives in that pond. Everyone says so.
- talk: orwyn
- says: You've been staring at the pond. Old Pike, is it? | He was old when I was your age. Took a duck clean off the water the summer you were born. | Leave him be, lad. Some things here are older than the rest of us.
- gets: xp 10

## waystation

- look: waystation-ruin
- thinks: A house that fed travellers. Old Hollis would know whose.
- talk: old-hollis
- says: The old stone house? That was the waystation, when the road was busy. | Every cart from Thornreach to the sea stopped there for bread and a bed. | My grandmother poured the soup there, after the Night of Ash. For the ones who came walking out of the smoke.
- gets: xp 15

## honey

- look: honey-jars
- thinks: I could eat a whole jar of that.
- talk: pella-thrushcombe
- says: You smell of the beekeeper's yard. Been at the honey jars? | Here. A spoonful on bread, on the house. Don't tell Mabel.
- then: It is the best thing you have eaten all week.
- gets: heal 1, xp 5

---

**Open points for you:** these four, or others (the well rope and Mabel, the mill wheel and the miller, the scythe and its owner)?
The rewards are small on purpose: 5 to 15 XP (the first level is 300), a little healing.
