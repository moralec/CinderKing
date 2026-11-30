# Card V2GR: the Gear page on the shared parts (one step: pages/gear.js, new)

Round V2GR, step 898.

The author, 29 Nov: "We are also missing the nice gear screen that we had drawn with his picture in the middle and the slots around";
"We should update this to left hand and right hand"; "Let's copy the reference from Exiled Kingdoms"; "right reads like the character
info. Better to show other things available so you can swap"; "12 same grid as exiled kingdoms" (board/designs/gear-v2/NOTES.md). Then
"Let's draw all inline" and the drawing approved ("Yes expect for he menu"; board/designs/inline-all "Gear"). And 30 Nov, playing: "Gear
page still not done". Today's Gear page is the old text list (pages/items.js openGear).

**How it plays** (`shots/ref-slot.png`, `ref-box.png`, `ref-swap.png`, `ref-ring.png`; the drawing: `shots/approved-inline-all.png`):

| | | | |
|---|---|---|---|
| Head | Armour | Gloves | Neck |
| Left hand | Rowan | Rowan | Right hand |
| Ring | Rowan | Rowan | Ring |
| Cloak | Bracers | Boots | Belt |

- The inline frame: GEAR, the twelve places around Rowan at 2x (in the sheet his clothes give), the right side "Fits the right hand" with a
  4 x 2 grid of what in the bag fits the place under the cursor, and "AC 15  Hit +5" / "Dmg 1d8+3" under it.
- The strip: "RIGHT HAND  Rapier" / its damage line; an empty place: "LEFT HAND" / "1 thing in the bag fits it."; a thing in the grid:
  "Dagger (for the Rapier)" / "Dmg 1d4+3, was 1d8+3." No keys line.
- A on a place opens the box of choices (same spot and look as the item screen's): Look, Change, Take off (each only when it applies;
  one choice: A does it). Change moves the cursor into the grid; A there: Look, Wear (Wield for a weapon). B in the grid goes back to the
  place; B on the places closes the page.

**Saves:** the places use the items' own slot names inside `hero.worn` (weapon = Right hand, shield = Left hand, hands = Gloves, wrists =
Bracers, waist = Belt, feet = Boots, plus head, neck, cloak, armor, ring); the second ring is `ring2`. Old saves load unchanged and
core/bag.js / core/hero.js need nothing (derive already sums every worn thing's bonuses).

**Data (install BEFORE queuing, from game-v2/):** `python3 ../sprints/cards/v2-gear/data-proposal/install.py .` adds layouts.gear and
texts.gear (only those keys; each file keeps its indent; idempotent).

**After landing (main session, not Qwen):** main.js imports `openGear` from `./pages/gear.js` instead of `./pages/items.js`
(`main.diff`). pages/items.js keeps its openGear for now (nothing else opens it; a tidy can remove it).

Reference: `gear.js.ref` (the whole new file; built and run on a scratch copy, nothing in game-v2/ was changed).

## Tests checked 30 Nov on scratch copies

- **Step 898:** fails on a clean copy (no pages/gear.js), passes on the reference.
- **Breaks by design** once main.js is wired: `r45-item-card-real` (its "Gear lists the gear only" part walks the old list: the worn
  rapier's card, Space takes it off). Rewrite that part for the new page after landing.
- **Main suite** on the reference: 46 pass, 1 fail. The fail is `story.play.P`: its step "wearing the gear" walks the old list. With
  `play-step.after-landing.js` swapped into tests/play.mjs (a scratch copy of the suite), `--only story.play` passes on the reference:
  the whole Prologue, 49 steps. Swap that step in when main.js is wired, not before (today's game still has the old list).
- Already failing on the clean copy too, not touched by this card: steps 656, 775, 776, 803, 851 (old landed tests of the old pages).
- Still pass on the reference: steps 644, 646; r27-items, r30-pages-browser.
