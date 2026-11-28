# Step 824: data: Pella's and Orwyn's talks with the replies asked once (ids, once, follow-ups)

Feature: **engine v2** (data). The game's own engine (design: CinderKing docs/designs/engine-v2/). This step changes **only JSON
data** of the build folder; no code. The story pack `data/story/P.json` (APPENDIX-A A4) holds `talks`: for each person a list of talks,
each `{when?, mood?, greet, replies?}`; each reply `{say, when?, mood?, pages?, leave?}`. Steps 820-823 taught the engine three more keys
of a reply: `id`, `once: true` (gone once asked) and `then: {say, mood?, pages}` (its follow-up, shown in its place once asked).

The words, from CinderKing `story/drafts/FOLLOW-UPS.md` (the author: "once you ask a quesiton once ... either it dissapear or a
follow-up appears"; wired 28 Nov at his "wire everything now", to review), as the story compiler emits them, are in
`plans/v2-replies-once/assets/talks-824.json`: `talks` with the whole lists of `"pella-thrushcombe"` and `"orwyn"` (the same talks as
now, in the same order, with the same words; only the replies that do not end the talk gain `id` and `once` or `then`).

**File.** `data/story/P.json` only. Keep every other key, every other person's talks and every thing exactly as they are; keep it valid
JSON in the same format (one space indent, the text as it is, a newline at the end: what `JSON.stringify(pack, null, 1) + "\n"` writes).

**Do.** Replace the list `talks["pella-thrushcombe"]` and the list `talks["orwyn"]` with the asset's two lists, **exactly** as they are
(the order of the persons in `talks` stays as it is).

**Acceptance test.** `node plans/v2-replies-once/tests/step-824.mjs` (seconds: the pack checked against the asset and the reply rules,
then the real walk on the real map with a stand-in talk box: Pella's noise downstairs is asked once, then "Still those rats?" stands in
its place, also in the next talk; "See you, Pella" is always there; it also runs `node test/data-check.mjs`).
