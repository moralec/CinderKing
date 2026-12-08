# Chapter 1: the extras (sound, books, side missions)

Draft 5 Dec, after the author's picks ("Let's fix whatever is broken please. Also we need to do sound design for that chapter, books,
side missions etc", then the picks: all four side missions; the books *The Thornwood Register* and *Rites of the Night of Ash*).
Written unsupervised: every line here is for the author's review. House rules kept: no line said twice anywhere, Rowan's thoughts
never instruct, two paragraphs a page at most, every answer asked once. The secrets stay shut: no champion, no tomb's blade, no
priests of Mourn, no traitor, no dragon's name.

## 1. Sound

The author, 5 Dec: "the waves sound and wind is something we should get rid of. We did not have additional sounds in the prologue and
we should not have it here." So no place in Chapter 1 has a sound loop under its music (the five loops made earlier that day,
graveyard, crypt, crypt-quiet, bell-loop and hearth, are deleted, and birdsong no longer comes back to Thornwood). What stays is a
few one-off sounds at story moments, as in the Prologue (thunder, the bell, the door):

- **gate** when the crypt key turns (a grinding creak and a clang): tools/sfx/make_sfx_ch1.py.
- **stone** when Rowan opens the Captain's tomb (a lid dragged aside; the cellar's finds learnt `- sound:`): the same script.
- **bell-back** as Rowan enters the Bell Chamber: the Prologue's bell.ogg played backwards.

Music per place (the author, 5 Dec: "Use your suggestions", from the picks page board/designs/music-ch1/): Thornwood plays
Heavy Heart while the dead walk and Morning after; Tobin's lodge Midnight Tale; the crypt halls (the Knight's Hall and the
Catacombs) Ghost Processional while the dead walk and Virtutes Instrumenti after; the Bell Chamber nothing. All Kevin MacLeod,
CC BY 4.0 (cinderking/assets/music/CREDITS.md), looped to about a minute and raised to the Prologue's loudness. Battle hits have no sound and fights have no tune: docs/BACKLOG.md section 7.

## 2. Books (Brother Tobin's shelf, the lodge)

Two drafts, story/drafts/BOOK-9-thornwood-register.md and BOOK-10-rites-of-the-night-of-ash.md, four short chapters each. A book
that is not approved does not build (tools/story/bookdraft.py), so they wait for the author's "approved". Then, in one change: each
draft's status to `approved <date>`; the sheet's `books.list` (both drafts) and `quotable` (+ both drafts); `lodge-shelf` out of
`looks.at` (its look line stays in CH1-LOOKS.md, unused, or goes); `staging.library` = {file: a small drafts file, at: {}, shelves:
{lodge-shelf: [tobin-lodge#shelf, [book-thornwood-register, book-rites-of-the-night-of-ash]]}}. Tried on 5 Dec with the drafts
approved for the trial only: it compiles, the shelf opens both books, and they land in the pack's texts. New facts in them for
the author: Elin died of a winter fever "the winter the pond froze through" and Daveth cut her stone; the rite is forty strokes,
one per day of the carts, the clapper bound in wool; never rung from the last stroke back to the first.

## 3. Side missions

| Mission | How it goes | Where its words live |
|---|---|---|
| **Hale's Charm** (quest `hales-charm`) | After he hands over his lamp, Hale asks for his charm, a little Hesk sheaf of plaited straw: it fell when he ran from the crypt. It lies in the Knight's Hall. Back to Hale: two healing draughts, 25 XP | the sheet (scene 5), quests.json |
| **Heather for Elin** (no quest) | Wild heather grows by Thornwood's old wall. With it in the bag, the mother's grave lets Rowan lay it on her stone. No fight, no reward; Brother Tobin remarks on it, once, the next time Rowan talks to him | CH1-THORNWOOD.md (the heather), the sheet (the grave), CH1-TALKS.md (Tobin) |
| **The Night Watch Badges** (quest `watch-badges`) | In the Catacombs lie three bronze badges of Thornreach's Night Watch, a tower and a bell. The first one found starts the mission (Orwyn kept a gate for the Highmarrow watch). Back to Orwyn: 15 gold, 40 XP and a short memory | the sheet (scenes 7, 10), quests.json |
| **Mabel's new stock** (no quest) | Once the crypt is open, Mabel's store has two more things: a hooded lantern and a Hesk charm (a sheaf on a cord, worn at the neck: +1 AC; the engine has no saving throws to bonus). Her line after the chapter keeps the store's answers (it had lost them: a bug, fixed here) | CH1-TALKS.md, data/shops.json `fenn-store-1` |

Pictures: stand-ins (PROVENANCE): Hale's charm is the cut keepsake *corn dolly*, the badges the *Thornreach penny*, the heather a
16 x 16 sprig drawn by hand in code.

Mabel's crypt talk stands ahead of her Prologue talks while the crypt is open and the chapter not done (a later pack's talk wins
while its condition holds): her Prologue answers (her sister, Rowan's mother) are not offered in that time. Most are asked by
then; the author may prefer the new stock in her old talk instead (that would need conditional wares: an engine card).
