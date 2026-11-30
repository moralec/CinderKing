# Step 366: Pella's conversation (the data)

Feature: **talk** (a data edit)

**The change.** The approved Prologue script (story/PROLOGUE-SCRIPT.md, Scene 0) gives Pella a greeting and three replies for Rowan. In
`data/world.json` a person may now have `"short"` (the name shown over their words) and `"talk"`: a `greet` (pages), `replies` (each:
what Rowan says, `say`; the `pages` of the answer, a string is the person's line, `{"text": ...}` is narration; the portrait's `mood`;
`"leave": true` for the reply that ends the talk). Nothing reads it yet (step 372 does).

**Files.** `data/world.json` only.

**Do.** On the line of the person `{"id": "pella-thrushcombe", ...` (about line 112), **just after** `"title": "innkeeper of the Brass Kettle"`
insert a comma and this text, so it reads `"title": "innkeeper of the Brass Kettle", "short": "Pella", "talk": {...}, "sprite": ...`:

```
"short": "Pella", "talk": {"greet": ["Morning, Rowan. Up early, for once."], "replies": [{"say": "What's that noise downstairs?", "mood": "worried", "pages": ["Rats. Big ones, by the sound of it. Don't you go down there; I'll deal with it."]}, {"say": "Anything to eat?", "mood": "happy", "pages": ["Bread and a heel of cheese. On the house... this once.", {"text": "You eat at the bar. It's good."}]}, {"say": "See you, Pella", "leave": true, "pages": ["Orwyn was in early, grumbling about the wind. He'll want you."]}]}
```

Word for word (the test compares every line); keep the layout (one person per line). Check: `python3 -c "import json; json.load(open('data/world.json'))"`.

**Contract.** Pella has `short` "Pella" and the `talk` above; everything else in the file is as before.

**Acceptance test.** `node plans/ck96a-talk-box/tests/chunk-366.mjs` (about 3 min).
