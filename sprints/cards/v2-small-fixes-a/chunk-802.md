# Step 802: systems/talk.js: the speaker's name in layouts.talk.name_ink

Feature: **engine v2** (code). The game's own engine (design: CinderKing docs/designs/engine-v2/). A file is an ES module with
**named exports only** (no default export). Files of `core/` are pure (no imports of drawing, no `Phaser`, `window`, `document`); files
of `systems/` and `pages/` draw **only through the engine object** they are given (`engine.draw`, `engine.text`, `engine.screen`), so
their tests run them in Node with stand-ins. No story word or colour in code: colours come from `engine.content.layouts`. Errors are
thrown as `Error` with a message naming the value. Comments say why, briefly. Every file of the game exists and is reviewed (cards
V2CA to V2JF): change only the file this step names, and keep everything else in it as it is.

**What the author approved** (`plans/v2-small-fixes-a/assets/talk-name-mockups.png`, option B, 27 Nov: "brown is approved"): the
speaker's name, the first row of a page that has a speaker ("Orwyn" over "How are you getting on, lad?"), is drawn in the frame's
brown `layouts.talk.name_ink` (`'#8a4a1c'`, step 800). Nothing else changes: the words, the replies, the cursor and the hint keep their
inks; the name stays where it is (the first row, beside the face at `text_x`, or at `wide_x` without the face).

**The file today** (`systems/talk.js`, D19): `createTalk(engine)` returns `{say, choose, hint, open}`. Its inner `drawPage(page, who,
mood, replies)` works out `name` (`speaker.short || speaker.name`, or `null` for narration: a `{text}` page or no `who`), calls
`fitPage({name, text, replies, face}, measure)` (whose `rows` start with the name row when `name` is not null), and writes each row
with `engine.text.write('box', x, y, row.text, { ink })`, where `ink = hex(layout.ink)` (`hex` turns `'#rrggbb'` into a number).

**File.** `systems/talk.js` only.

**Do.**

1. In `drawPage`, when the page has a name (`name` not null), write row 0 (the name row) with `{ ink: hex(layout.name_ink) }`; every
   other row keeps `{ ink }`. When `layout.name_ink` is missing, the name row uses `ink` (old data still draws).
2. Narration (no name) is unchanged: every row in `ink`. `choose` draws through `drawPage`, so a choice with a speaker gets the brown
   name too; its replies and cursor stay in `ink`.

No colour in the code: read it from `layout.name_ink`.

**Acceptance test.** `node plans/v2-small-fixes-a/tests/step-802.mjs` (seconds: the real `createTalk` with stand-ins on the build
folder's own data). Syntax first: `node --check systems/talk.js`.
