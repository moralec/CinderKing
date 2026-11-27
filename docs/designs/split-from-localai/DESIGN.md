# The game's pipeline in the game's project (separate from localAI)

Draft 1, 25 Nov 2026. Author, 25 Nov: "game cards can go into your project now. Let's separate fully from localAI."

## Why

Today the game's cards (plans/<card>/), the queue (bench/coding-semi/sprints.json), the READY markers, the board
(docs/designs/cinder-king-board/) and the map/interior design pictures live in localAI's repo, and the game agent writes there.
localAI's own design gate (an open record, local-coding-line) now refuses those writes, and two projects editing one tree is
fragile. The art library, the map machine, the verifier, the story and the game itself are already in ~/Work/CinderKing.

## What moves to ~/Work/CinderKing (the game agent owns and writes it)

- `sprints/cards/<folder>/` - every new card (00-OVERVIEW.md, chunk-NNN.md, chunks.json, sprint.json, tests/, assets/).
- `sprints/queue.json` - the queue (same entries as sprints.json today), written atomically; `sprints/ready/<ROUND>` markers.
- `board/` - board.json, build.py and its pictures; served by its own small unit (or published into the judging site's board/
  folder by build.py, as today, if localAI agrees: that is one file copy, not edits in their tree).
- Design pictures for the game (docs/designs/menus, map-redesign, outfits, party-sheet) copied over; new ones made here only.

## What stays localAI's (a service the game uses)

- The GPU runner (coding-sprints.sh, feed_chunks.py, gpu-lease, the model server) and the run folders (runs/<ROUND>/...,
  chain.log, landed.jsonl), the gallery (publish_gallery.py, the judging page on :9987).
- The ask to localAI: let the runner read the queue and card folders from a configurable place (e.g. SPRINTS_QUEUE=
  ~/Work/CinderKing/sprints/queue.json, CARDS_DIR=~/Work/CinderKing/sprints/cards, READY_DIR=~/Work/CinderKing/sprints/ready),
  keeping today's paths as the default for their other rounds. Cards are run by path; tests keep their CINDER_TESTS env.
- Finished cards in localAI's plans/ stay where they are (history; never edited).

## Order

1. This design approved by the author.
2. Ask localAI for the runner change (configurable queue, cards, ready dirs) and the board publish arrangement; they design and
   build it on their side, between cards.
3. Until it is live, new cards wait in ~/Work/CinderKing/sprints/cards (none written into localAI any more); the running queue
   finishes what it has.
4. Cut-over: the game agent copies the board and design pictures, points the board's paths at the new places, and queues from
   ~/Work/CinderKing/sprints/queue.json.
