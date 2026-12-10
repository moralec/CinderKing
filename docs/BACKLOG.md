# CinderKing backlog (rewritten 10 Dec, end of the 9 Dec session)

What comes next, in order. Each line says who does it and what it waits on. Standing rules are in CLAUDE.md and memory; the
author's approvals are quoted in the card overviews, PROVENANCE.md and the play notes. The 30 Nov backlog is in git history.

## Where things stand (10 Dec)

- Branch `prologue-polish` pushed to GitHub 10 Dec at 8611095 (the author: "push the commit"). Ask before each push.
- Test site https://aoa.ag-insights.co.uk deployed 9 Dec late at a2a8835. cacbd57 (unreachable squares closed) is not on it yet;
  nothing visible changes, so it can wait for the next deploy. Ask before each deploy.
- Handheld: cacbd57 installed (backup game.bak-9dec-f); the Ports list shows the box cover (the author's pick).
- Runner: **stopped** (`localai-coding-sprints`). localAI holds all three GPUs for its big-MoE night, with no end time.

## Done 10 Dec

- **The web version on phones** (logs/2026-12-10.md): touch controls, upright Game Boy layout in Delta GBC colours, fill scaling,
  loading screen with "Tap to start" (title tune from its start), sounds after the title; the cover starts the place's tune. Deployed
  at af1ce9d; not pushed. The author: "this is great. We can mark it as done".

## 1. Next session, first

1. **Restart the runner for the narrator card V2CV** (play notes 9 Dec #1), once the GPUs are free (read :9980/gpu-queue/status).
   V2DC was done by hand (690ad30) and has no DONE marker in localAI's runner. Make sure the runner won't pick V2DC again: the
   queue entry says `done_by_hand`, but feed_chunks only skips a card with a DONE/SKIPPED marker (bench/q1/runs/CODING-V2DC-*).
   That folder is localAI's: ask localAI through its inbox, or ask the author. Then start the runner, land V2CV
   (sprints/v2pipe.sh V2CV v2-cover-voice) and check the suite.
2. **After V2CV lands:** wire covers.json `voice`/`music` (the clips are already in the game data), listen in the browser, then
   send the author a clip of the Chapter 1 opening ("At first light...") and of the new damage bar.
3. Push new work on the author's go (last push 10 Dec, 8611095).

## 2. Waiting on the author

- **7 Dec #5: quest-giver voices** ("Rowan, help me"): help lines were made 9 Dec, two takes each. They wait on his words and
  picks; wiring them is small once picked.
- **The four Brindlemere buildings with a door but no inside:** Old Hollis's hut (7,31), the beekeeper's cottage (13,14), the
  barn (7,8) and the watermill (19,40). Proposal: real rooms for Hollis's hut and the beekeeper's (people already point at them,
  ~$0.15 each, the Hale's-hut recipe), and a locked line for the barn and mill. The doors do nothing today, which reads as a bug.
- **The ruined chapel's doorway** (Thornwood 58,20): open the inside, or keep it shut? Squares from 58,19 up are solid.
- **Brindlemere 43-46,9:** he marked them open, but they already were. If Rowan still can't walk there, the wheat look on 44,9
  is the likely cause: move it one square.

## 3. Art still standing in (PROVENANCE.md, STAND-IN rows)

Use the 9 Dec people recipe (memory: art pipeline): Nano Banana through OpenRouter, the face with Rowan, Orwyn and Pella as style
references, and the walk sheet with Orwyn's sheet as the layout plus the new face, cut by cut48.py. Show prices and picks first.

- **Old Hollis:** walk sheet and face (one mood only). He's in the Prologue, so this is the most visible one.
- **The Gravecaller:** face, map sprite and foe picture (a recoloured cultist today).
- **Heather** (Elin's grave) and the two keepsake pictures that Chapter 1's side missions reuse.

## 4. Chapter 1 (the pilot; memory: chapter process)

- The 9 Dec round of Chapter 1 notes is done (1-9 to 1-14: cover line, Hale's hut, replies once, Rowan's looks box, Tobin and
  Hale art). The author plays it next on the test site or the handheld: expect a new notes round.
- Thornwood: 225 squares opened from his walk-map marks; Rowan walks behind the lodge roof, tower and chapel wall. Recheck the
  walk map after his next play (http://100.118.247.99:9988/walk-map/, rebuilt by tools/maps/walkmap_build.py).
- `tools/maps/reach_check.py <chapter>` is the check that everything a chapter places can be reached; run it after any map or
  placement change. Every map now has no unreachable walkable squares.
- Open story questions S2 (where the star-iron comes from) and S3 (where the other two blade pieces are) block Chapters 4-5 only.

## 5. Set aside by the author (don't start without him)

- 7 Dec #8: the arena's red "!" warning design ("8 we can ignore for now").
- 7 Dec #9: simpler arena backgrounds ("and 9 also").

## 6. Known gaps to keep in mind

- The kie.ai key refuses this machine (its IP list). Image work goes through OpenRouter (art/machine/paint_room.py `call`).
- The Prologue compiles with 6 gaps: pose "sit" has no picture in cast.json. These are old and harmless, but worth a picture
  some day.
- The shop test `ui.shop.buy` showed as "waiting" in the last run; story.play.P (which talks across both counters) passed.
  Run the shop tests once after the closed counter rows.
