# Engine v2, card PP (Prologue pass; queue round V2PP2, after V2RA2): Old Hollis on his bench, his tale left with B, the morning light (steps 830-832)

Block 2 item 7 of sprints/PLAN-next-8h.md: "Prologue text pass: play every page against story/PROLOGUE-SCRIPT.md; the morning light;
Old Hollis (his words are in the approved script: he belongs to the Prologue, not to 'new')". The author, 28 Nov: "We are also missing
the guy that tells the story, no?"

**What the script has that the game lacked** (the text pass, 28 Nov; the compiler's quote and coverage checks pass on the result):

- **Old Hollis** (Scenes 0, 1, 3, 7): deferred to "CK-68" by the sheet, so not in the game at all. Now on the bench under his hut's
  window (`brindlemere#hollis-bench`, 5,31; Rowan talks to him from the lane below), with his greeting, *Sit and listen?*, **Sit down**
  (his tale, story/TALES.md piece 5 word for word, 12 pages, then "Is it true? ..." and "Orwyn's been hollering for you, lad. Go on.")
  and **Another time**; during the search his hint after the tale or instead of it, the hint alone once the tale is heard; after the
  key his Scene 0 words; in the morning "Bells don't ring themselves, lad. Not that one." The tale sets `hollis-tale`, so Orwyn's
  "Hollis told me about the dragon" (in the pack since CK-148, never reachable) can now be asked.
- **The morning light** (Scene 6: "Rowan's room in the morning light"; Scene 7: "Outside: morning light"): a warm tint over the map,
  the overlay `morning` of `data/overlays.json`, on Brindlemere and in Rowan's house from the morning until Maren's hand-over ends the
  Prologue. The engine already draws lights by condition (`lights`, `lightFor`, the walk's refresh): pure data, no code.
- Mabel kept only her hint during the search; the script: "The others keep their Scene 0 lines and ... add one hint each".
- Orwyn's morning words had a choice ("I'm going") the script does not give.

**Engine work** (this card): "B leaves at any page" of the tale. Today `talk.say` turns pages only with A.

- step 830: `systems/talk.js`: `say(pages, who, mood, {skip: true})`: B on any page closes the box and `say` resolves `false`
  (`true` when read to the end with A; without `skip`, B does nothing, as today);
- step 831: `systems/walk.js`: a reply with `"skip": true` is said with `{skip: true}`; left with B, its `do` is not run and the talk
  ends (the tale counts as heard only to its last page);
- step 832: `data/story/P.json`: the compiler's pack with Old Hollis, the morning light and the text pass, on top of V2RA's (its ids,
  `once` and follow-ups kept), `assets/P-832.json` exactly.

**Done outside the card** (pure data, already in place; the card's tests read them): `data/cast.json` `old-hollis` ("Old Hollis",
mood calm only) with `assets/people/old-hollis.png` and `assets/portraits/old-hollis-calm.png` (stand-ins cut from the sprite pilot's
Hollis, 24 Nov: see PROVENANCE.md, marked STAND-IN); `data/overlays.json` `morning`; the spot `hollis-bench` in
`tools/maps/places/brindlemere.json` and `art/machine/areas/brindlemere-painted.json`, exported into `data/maps/brindlemere.tmj` by
`tools/maps/export_tmj.py`. The story side: story/sheets/P.json (Hollis, TALES.md quotable, the text pass), tools/story (`compile.py`,
`sheet.py`, `conds.py`: a reply's `effect` and `skip`, a list of conditions, a new person with a face; `emit_engine.py`: new people in
the cast check, `skip`, the overlay `morning`, Hollis's place, the lights) and their unit tests; tests/play.mjs plays Hollis's tale when
the pack has him.

**After the card lands**: V2RA's step 824 checks the pack's persons and Orwyn's talks exactly as V2RA left them; 832 adds Old Hollis and
drops Orwyn's morning reply, so `step-824` goes into sprints/v2-superseded.txt (superseded by 832).

All steps are tested in Node (the real files with stand-ins; the build folder's own map and pack; `test/data-check.mjs`). Each step test
fails on today's engine and passes once its step is done (checked 28 Nov in a scratch copy of game-v2 with the implementation, which
was then thrown away).

**Spec changes to fold into the design** (after the card): A4.2 a reply's `skip` (B leaves at any page; only on a leave reply with
pages); A8 the overlay `morning`; D19 `say(pages, who, mood, opts)` and its result; D17 the talk loop and `skip`.
