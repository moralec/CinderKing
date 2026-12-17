# Building a chapter (version 2, draft for the author, 10 Dec)

> **11 Dec:** the checklists below are merged into one ordered list of 109 steps in `story/checklist/steps.json`, with each
> chapter's status beside it (`chapter-1.json`). `python3 tools/checklist/build.py` builds the board page
> (`board/checklist/index.html`, published as the "Chapter checklist board" artifact) and `story/CHAPTER-CHECKLIST.md`.
> This file keeps the reasons and the rule on stand-ins.

Version 1 (agreed in shape 30 Nov) gave the layers. Chapter 1, the pilot, showed where they leak. The author, 10 Dec: "For Chapter 2
we need a stronger process because this time for example we had placeholder things all the way to the end. We should do a
checklist."

## What went wrong in Chapter 1

| What happened | Why it slipped | The fix below |
|---|---|---|
| Stand-in art until the last day: Old Hollis, the Gravecaller, the heather, Hale's charm and the badges borrowing the corn dolly and the penny | a stand-in was allowed to "carry on", and nothing counted them | the stand-in register, gate C |
| Doors that led nowhere (Hollis's hut, the beekeeper's, the barn, the mill), found in play | nobody listed every door on the map | the map checklist: every door has a room or a locked line |
| A look that blocked a walkable square (the wheat at 44,9) | looks were solid by default and no check walked every square | reach check + "every look: solid or not, on purpose" |
| Orwyn's shield on the wall before the quest that brings it home | art that should change with the story was painted into the map | "what changes in the world" in the beat sheet becomes a list of state pictures |
| New words installed as "to review" and never read | no gate for words before play | gate B |
| The backlog said things were open that were done (the help lines) | the backlog was rewritten by hand, not ticked | the chapter's own checklist file, ticked as things land |
| A third of the engine changes made by Claude sessions, not cards | quicker in the moment | engine gaps go to cards in layer 2; a direct change needs the author's OK and a PROVENANCE row |

## The rule

**No placeholder lives without a row.** Anything a chapter ships that is not final (a picture, a room, a line, a sound, a fight
number) gets a row in the chapter's stand-in register the moment it goes in: what, where, why, and which layer replaces it. The
chapter cannot close, and cannot go to the author for its final play, while the register has an open row. Rows close when the
real thing is installed and approved, never by deletion.

## Files per chapter

- `story/CHAPTER-N-PLAN.md`: the beat sheet (layer 1).
- `story/CHAPTER-N-CHECKLIST.md`: this file's checklists copied, one box per item, ticked with the commit that did it. It is the
  chapter's status; the backlog only points to it.
- `story/CHAPTER-N-STANDINS.md`: the stand-in register.

## The layers and their checklists

Gates (the author signs off): **A** after layer 1, **B** after layers 3-6, **C** before the final play, **D** to close.

### 1. Beat sheet (author + Claude) → gate A

- [ ] Missions, scenes and their order; who is in each; the order is locked.
- [ ] **Every place** the chapter uses, with every door in it, and what is behind each door (a room, or "locked: <line>").
- [ ] **Every person**: new or returning, faces (which moods), walk sheet, where they stand, which scenes.
- [ ] **Every foe and fight**: which foe, where, alone or a group, the boss.
- [ ] **Every item and keepsake**: what it looks like in words, so the picture can be checked against them.
- [ ] **What changes in the world** as the story moves (a shield back on its hook, a door opened, people moved, the light): each
      becomes a state picture or a placement with a condition, listed here.
- [ ] Music and voice per place and per cover.
- [ ] Open story questions this chapter depends on: answered, or not blocking.

### 2. Engine gaps (Claude → cards for the local model)

- [ ] Every beat checked against what the engine does today; each gap written as a card with its test.
- [ ] Cards queued at once (they take longest), landed, the suite run.
- [ ] Any change made directly instead of by card: the author's OK first, and a PROVENANCE row.

### 3. World: maps and rooms

For **every** map and room in the beat sheet:
- [ ] painted and approved (world painting cell read, neighbours' edges matched, lore ledger; memory: map recipe);
- [ ] walk grid marked; `tools/maps/reach_check.py N` clean (no walkable square unreachable, everything placed reachable);
- [ ] every door leads to a room or says its locked line (no silent doors);
- [ ] every spot named in the words exists; every look's square is solid or open **on purpose**;
- [ ] state pictures from the beat sheet painted (the "before" and "after" of what changes);
- [ ] walk map rebuilt and looked at (http://100.118.247.99:9988/walk-map/).

### 4. Cast and things

For **every** person, foe and item in the beat sheet:
- [ ] people: faces in every mood the words use, walk sheet, any pose the words ask for (sit, kneel);
- [ ] foes: icon, battle portrait, arena strip at Rowan's proportions;
- [ ] items: their own picture (no borrowing another item's), checked against the beat sheet's words;
- [ ] shown to the author together on one page (an artifact), approved;
- [ ] paid generation only with the author's OK; PROVENANCE row per picture.

### 5. Words → gate B (with 3, 4 and 6)

- [ ] Script, talks, looks, signs, books, containers in story/drafts.
- [ ] The house rules: two paragraphs a page, no line twice, thoughts never instruct, replies once, game messages never say "I".
- [ ] Every mood a line asks for exists in cast.json.
- [ ] The author has read every new line (the story-tree page), not "to review".

### 6. Balance

- [ ] XP table: every fight and reward; Rowan's level at each door.
- [ ] Loot and prices; the boss fight played once by keys at the expected level.

### 7. Assemble → gate C

- [ ] Compile (0 errors, gaps listed and each one either fixed or a register row).
- [ ] **Stand-in register: zero open rows.**
- [ ] Keys-only play-through test of the whole chapter passes.
- [ ] Full test suite run; failures fixed or written down as known.
- [ ] Deployed to the test site and the handheld (on the author's go).

### 8. Play and polish (author)

- [ ] The author plays; the play report lists what was never seen.
- [ ] Each note goes back through its layer and its checklist box, not patched around it.

### 9. Close → gate D

- [ ] Cover and chronicle; the opening joined to the end of the chapter before.
- [ ] PROVENANCE rows complete; CREDITS for anything third-party.
- [ ] Checklist all ticked; backlog updated from it; pushed on the author's go.

## Open for the author

1. Are four gates (A, B, C, D) the right number, or do you want to see each map and each cast page on its own as well?
2. Should the stand-in register block the test site too (nothing with a stand-in goes to testers), or only the chapter's close?
3. Engine changes: cards only, or Claude sessions allowed for small fixes with a PROVENANCE row?
