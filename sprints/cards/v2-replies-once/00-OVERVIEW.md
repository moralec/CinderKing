# Engine v2, card RA (replies once): a reply Rowan has asked goes, or gives way to a follow-up (steps 820-824)

The author, 27 Nov: "for the flags, once you ask a quesiton once (tell mea botu my father) you should not be able to ask it again.
Insted either it dissapear or a follow-up appears (e.g. Cmon, tell me something I do not know already)".

**The rule.** In a talk with replies (APPENDIX-A A4.2; the talk loop is in `systems/walk.js`, the replies shown come from
`core/story.js` `repliesFor`), a reply Rowan has picked once is, from then on (straight away when the replies come back, and in every
talk after, saved with the game):

- **gone**, when the reply has `"once": true`; or
- **replaced by its follow-up**, when it has `"then": {"say", "mood"?, "pages", "do"?}`: a reply of the same shape in Rowan's new words
  with its own answer, which he may pick as often as he likes.

A reply with `once` or `then` has an `"id"` (letters, digits, `-` and `.`): the same id may stand in several talks of one person (Pella's
noise downstairs in the morning and after the key is one question). The state remembers the ids asked in a new list **`asked`** (like
`used`; saved; a save from before has none and loads with `[]`, no new save version). **An exit is never hidden**: a reply with
`"leave": true` ("See you, Pella", "I'm going") is shown as it is whatever it carries. A reply with neither key is asked again and again,
as today. Things' choices (`choice` in a script: the hearth, the bookshelf, the bed) are actions, not questions, and do not change.

**The words** (the follow-ups and which replies go) are drafted in CinderKing `story/drafts/FOLLOW-UPS.md` in the voice of
`story/PROLOGUE-SCRIPT.md`. **Wired at once**: the author, 27 Nov, "wire everything now": step 824 uses the drafted words now and the
author reviews them after (the drafts file is marked "wired 28 Nov, to review"). To change a word: edit FOLLOW-UPS.md, rerun the story
compiler, and install the new `P.json`. Each reply of the Prologue that does not end a talk:

| person | reply | asked once |
|---|---|---|
| Pella | What's that noise downstairs? (both talks) | then "Still those rats?" |
| Pella | Anything to eat? (both talks) | then "Any more of that cheese?" |
| Pella | Seen anything of Orwyn's? (stage 1-3) | then "Where was that glint again?" (the same hint, shorter) |
| Pella | Seen anything of Orwyn's? (stage 4) | once |
| Orwyn | Any idea where they went? | then "Nothing else to go on?" |
| Orwyn | Tell me about my father (search on) | then "C'mon, tell me something new." (the author's example) |
| Orwyn | Hollis told me about the dragon | once |
| Orwyn | Tell me about my father (after the key; the chest line) | then "Anything more about him?" (its own id: the chest line is new) |

**How the data is made** (so a recompile gives the same pack): the story compiler's STAGING (CinderKing `tools/story/emit_engine.py`,
STAGING "follow-ups") reads FOLLOW-UPS.md and gives each matching reply its `id` and `once` or `then`; the follow-ups' words are new text
listed for the author in the emit report (the quote check passes them as declared new), their pages are measured for the box, a follow-up
reply is at most 29 letters, and the pack check refuses `once`/`then` on a leave reply or without an id. That is outside the build folder
and already done (with the suite's `tests/play.mjs`, `tests/v2.mjs` and `tests/lib/v2play.mjs`, which now model `asked`); this card
changes only the build:

- step 820: `core/state.js`: `asked: []` in a new state, `markAsked(state, id)`, `wasAsked(state, id)`;
- step 821: `core/store.js`: `asked` is saved and read back (an old save: `[]`);
- step 822: `core/story.js`: `repliesFor` hides an asked `once` reply and shows an asked reply's `then` in its place;
- step 823: `systems/walk.js`: picking a reply with an id and `once` or `then` marks it asked;
- step 824: `data/story/P.json`: Pella's and Orwyn's talks with the ids, `once` and follow-ups (exactly the compiler's output,
  `assets/talks-824.json`).

All steps are tested in Node (the real files with stand-ins; the build folder's own map and pack; `test/data-check.mjs`).

**Spec changes to fold into the design** (after the card; the amendment of 28 Nov in `docs/design-records/engine-v2.md` says them): A4.2
a reply's `id`, `once`, `then`; A7 the save's `asked`; D2 `markAsked`, `wasAsked`; D5 `repliesFor`; D17 the talk loop marks the picked
reply; D14 (store) `asked`.
