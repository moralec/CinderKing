---
design: split-from-localai
status: approved
review: docs/designs/split-from-localai/DESIGN.md
approved-by: operator
approved-on: 2026-11-25
approval-quote: Approved
opened-on: 2026-11-25
needs-design-because: 4. crosses projects (the game's cards, queue and board move out of localAI; localAI's runner reads them)
---

# The game's pipeline in the game's project

Draft: docs/designs/split-from-localai/DESIGN.md (draft 1): cards, queue, READY markers and the board move to ~/Work/CinderKing;
localAI keeps the GPU runner, runs and gallery as a service and makes the runner read a configurable queue and card folder.

## Review findings

| # | Finding | Outcome | Note |
|---|---|---|---|
| 1 | No separate review: a small cross-project move approved by the author as drafted | none | the runner change itself is localAI's design |
