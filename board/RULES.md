# How the board works (v3)

The board (http://100.118.247.99:9987/board/) is never moved by hand. `build.py` works out every card's column and every
piece's label from two things: the **runs** (facts that localAI writes, read only) and the **events** (append-only lists
written with `card.py`). The author approved derived columns on 27 Nov ("clear rules or some kind of running system that
keeps it up to date") and the v3 layout the same day, on the mock ("Yes let's do it").

## Sections, pieces, cards

- **Sections** are the big buttons on the first page: Game systems, Look & world, Story bible, Tools, Ship it (the game),
  and Prologue, Chapter 1 ... Chapter 8 (the story).
- Each section has a fixed set of **pieces**. Every chapter has the same 15: Plan · Script · Cover & chronicle · Gates ·
  Maps (one per area) · Interiors · Characters · Animals & props · Encounters · Main quest · Side quests · Scene builds ·
  Items & balance · Music & sound · Playtest. A piece id is `<section>/<slug>`: `prologue/maps`, `story-bible/books`,
  `game-systems/title`. Ids are stable: links and events use them.
- **Cards** (`board.json` → `items`) are the work. Every card sits in **exactly one** piece.
- `board/structure.json` holds the sections, their pieces (title, description, the chapter template slot, an optional
  `note`, the `files` a piece shows, the piece's own `events`) and `cards`: each card's piece (plus `area` for a map card,
  shown as a heading in a Maps checklist, and `note`, why it sits there). Edit it with `card.py`, not by hand, except to add
  a piece or change a title.
- Where things go: the engine is part of Game systems > Screen & HUD; the shop is part of Menus. Game systems > World rules
  holds only the general gate mechanism (plus rest, defeat, danger); each chapter's own roadblocks go in that chapter's Gates.

## A card's column

The rules are checked in this order. The first one that matches decides the column.

| Column | A card is here when |
|---|---|
| **Built** | a run of this card landed (`landed: true` in `landed.jsonl`), or a `done` event records the evidence (for work that is not a GPU run: tools, docs, story, art). An `ask`, `back` or `doing` recorded *after* that build takes the card out of Built again. |
| **On the GPU** | a run of this card is running, or it is in the queue (`sprints/queue.json` or localAI's `sprints.json`) **with** its READY marker (`sprints/ready/<ROUND>`) and has not finished. A newer run beats an older landing. |
| **Your turn** | the card has an open `ask` (a question for the author), with no `answer`, `approve` or `back` after it. |
| **My work** | a run is in `queue.json` **without** its READY marker ("queued, waiting for checks"), or there is a `doing` event, or the latest decision is an approval or a send-back and nothing has landed or is on the GPU. |
| **Backlog** | none of the above. |

**Later** and **Closed** are not columns. A card is parked there when its latest event (notes don't count) is `later` or
`close`. Any newer event brings it back.

A run belongs to a card by its name: CK148B belongs to CK-148. When a run is named after another card, map it in
`board.json` → `sprints.card_of` (for example `"CK143": "CK-142"`).

## A piece's label

Each piece shows ONE label, worked out from the columns of its cards plus the piece's own state. Later and Closed cards
don't count.

| Label | When |
|---|---|
| **On the GPU** | any card is on the GPU |
| **Your turn** | otherwise, any open question (a card in Your turn, or an open `ask` on the piece) |
| **In progress** | otherwise, anything in My work, or some cards done and some not |
| **Done** | everything done (Built), and at least one thing |
| **Not started** | nothing at all |

A piece's own events are derived exactly like a card's (with no runs): `done` makes the piece itself Built, `ask` makes it
Your turn, `doing`, `approve`, `back` or `answer` make it My work; notes count for nothing. The piece's own state joins its
cards' columns, so a `done` with evidence makes a piece Done when no card in it is still open. This is how pieces whose
work lives in files (Books, Tales, Lore, Compendium, Chapter plan, the Prologue's Script) show their state.

A section's button shows how many of its pieces are Done, and how many are Your turn, On the GPU and In progress. The
"Waiting for you" strip on the first page lists every piece labelled Your turn.

## The badge

Approval is a decision, not a column. The latest `approve` or `back` event shows on the card (**✓ Approved 26 Nov** or
**↩ Sent back 27 Nov**), and a piece shows the latest one among its cards and its own events. The author's exact words
appear when you hover over the badge, under the piece's title, and in "Where it is" when the card is open.

## Events and the CLI

Cards and pieces have `events: [{date, kind, text, by, about?}]`. Never edit or delete an event. To correct one, add a
newer event. Every writing command takes a card id or a piece id.

```
python3 board/card.py ask     CK-161 "Which HUD do you prefer, A or B?"
python3 board/card.py answer  CK-161 "B, but bigger"            # the author's words, verbatim
python3 board/card.py approve CK-161 "Approved"                 # the author's words, verbatim
python3 board/card.py back    CK-161 "needs a lot more work"    # the author's words, verbatim
python3 board/card.py doing   CK-161 "writing the steps for the HUD run"
python3 board/card.py done    CK-161 "tools/story/ built, 76 unit tests pass"
python3 board/card.py done    story-bible/books "story/BOOKS.md approved 26 Nov"   # a piece's own event
python3 board/card.py later   CK-161 "parked by the author"
python3 board/card.py close   CK-161 "merged into CK-140"
python3 board/card.py note    CK-161 "anything worth keeping"
python3 board/card.py move    CK-106 chapter-3/side-quests "its giver's area opens in Chapter 3"   [--area "Saltmere"]
python3 board/card.py show    CK-161            # or a piece: card.py show prologue/maps
python3 board/card.py lint
```

- `approve`, `back` and `answer` need a quote, and the quote is always the author's words, never a paraphrase.
  Use `--about "what was asked"` for context and `--date "2026-11-27 09:55"` when he said it earlier.
- `move` puts a card in another piece (structure.json) and records a note on the card saying where it came from.
- Each write is atomic (a temp file, then a rename, under `board/.board.lock`) and rebuilds the site (`--no-build` skips it).
- Card texts (issue, proposal points, pictures) are still edited in `board.json`. Never add `status`, `approved` or `stage`
  to a card, and never type a label: lint reports hand-set fields, and labels are always derived.
- GPU work needs no event. Put the run in `queue.json` and the card shows in My work. Write the READY marker and it moves
  to On the GPU. When the run lands it moves to Built.

## The page

| Address | Shows |
|---|---|
| `#/` | the big buttons with their progress, and Waiting for you |
| `#/prologue` | a section: its piece tiles, each with a picture, its label, its count and its badge |
| `#/prologue/maps` | a piece: its checklist of cards and their columns (grouped by area for Maps), its files with the date each last changed, its pictures, its badge and its history (the piece's and its cards' events, newest first) |
| `#CK-148` | a card, in the drawer (a bottom sheet on the phone), over whatever view is open |
| `#kanban`, `#plan` | the old kanban and the chapters x slots plan, kept for now (one small link in the footer) |

The page shows "refreshed HH:MM (N min ago)", reloads itself when a newer build is published (unless a card is open), and
warns if it has not been refreshed for over 10 minutes. It is laid out for a 390 px phone as well as the desktop.

## Lint

`card.py lint` and every build print `PROBLEM` lines. The goal is zero. Lint reports:

- a card in no piece, a card placed in a piece that does not exist, structure.json placing a card that does not exist
- a piece id that is not `<section>/<slug>`, or a piece listed twice; a piece's file that does not exist
- a run in the queue with no card
- a card whose latest run did not land, with nothing newer
- an `ask` older than 3 days (on a card or a piece)
- a `doing` with no event for 2 days
- an approval with nothing since for 3 days
- a picture that does not exist
- a hand-set field
- an event with no date, an unknown kind or no text
- a Later or Closed card with a run in the queue
- a Built card with an open question

## The refresh timer

A transient systemd user timer rebuilds the board every 3 minutes. The rebuild takes well under a second when no
picture has changed.

By design, the timer stops at a reboot. Restart it with:

```
systemd-run --user --unit=cinderking-board-refresh --description="CinderKing board: rebuild every 3 minutes (board/RULES.md)" --on-calendar='*:0/3' python3 /home/moralec/Work/CinderKing/board/build.py
```

Check it with `systemctl --user list-timers | grep cinderking`. If the service shows "failed", the last build printed
PROBLEM lines (exit 1) or crashed. `journalctl --user -u cinderking-board-refresh -n 20` shows which. The timer
keeps firing either way. Stop it with
`systemctl --user stop cinderking-board-refresh.timer`. If the unit name is still taken after a failed run, run
`systemctl --user reset-failed cinderking-board-refresh` first.

## Files

`board.json` (the cards), `structure.json` (sections, pieces, piece events, each card's piece), `build.py` (derives and
writes `site/index.html`), `card.py` (the only writer of events), `designs/board-v3/` (the approved mock, its mapping, the
one-off `make_structure.py` that wrote the first structure.json, and the screenshots). Backups: `*.bak-<date>-<what>`.
