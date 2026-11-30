# Engine v2, card GS (queue round V2GS): the Gear screen (steps 878, 879)

The author, 29 Nov: "We are also missing the nice gear screen that we had drawn with his picture in the middle and the slots around",
then "left hand and right hand", "head above his head", "copy the reference from Exiled Kingdoms", "right ... better to show other
things available so you can swap", "12, same grid as Exiled Kingdoms", and on the drawing (board/designs/gear-v2/mock-swap.png):
"Perfect".

- **878** (core/bag.js): `fits(item)` names the places an item can go (a ring fits ring1 and ring2; the SRD's hands, wrists, waist,
  feet are gloves, bracers, belt, boots); `wear` takes an optional place. Without one, the first free place it fits: a ring now goes
  to `ring1`, not `ring` (two review tests, r1 and r27, say `ring1` with this card: `data-proposal/tests-ring1.diff`).
- **879** (pages/gear.js, new): the screen. Rowan in a 4 x 4 frame of twelve places, the bag's things that fit the place under the
  cursor on the right with AC, Hit and Dmg, a strip naming the place and comparing a swap.

**Data and wiring (Claude, after landing; not Qwen's):** `data-proposal/layouts.gear.json` into `data/layouts.json`,
`data-proposal/texts.gear.json` into `data/texts.json`, and in `main.js` line 29 `openGear` comes from `./pages/gear.js` instead of
`./pages/items.js` (`import { openItems } from './pages/items.js'; import { openGear } from './pages/gear.js';`). items.js keeps its
own openGear for now (r27 and r30 still open it). Then r45 (the real menu's Gear page) needs its expectations moved to the new screen.

**Checked 29 Nov** in a scratch copy: steps 878 and 879 fail today and pass with the references; 864, 865, 874, r52, r45, r30 and the
card tests that wear things (v2-core-*, v2-items-card, v2-keepsakes, v2-pages-a, v2-m4-a, v2-small-fixes-a) still pass; r1 and r27
pass with tests-ring1.diff.
